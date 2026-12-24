import { z } from "zod";
import {
  compile,
  dependencies,
  executePatch,
  interpret,
  project,
  repair,
  rules,
  search,
  type Brief,
  type Patch,
  type Reply,
  type Failure,
} from "./engine";
import { digest } from "../rehearsal";
export const model = "qwen2.5-1.5b-instruct-q4_k_m";
export const guide =
  "https://help.openai.com/en/articles/7042661-moving-from-completions-to-chat-completions-in-the-openai-api";
export const brief: Brief = {
  id: "text-davinci-003",
  provider: "OpenAI",
  source: "https://openai.com/index/gpt-4-api-general-availability/",
  notice:
    "OpenAI retired text-davinci-003 on 2024-01-04. The documented replacement was gpt-3.5-turbo-instruct.",
  requirement:
    "Keep both applications returning a billing or access route. This lab permits only Chat Completions after retirement.",
  auth: "none",
  write: ["messages"],
  read: ["choices.0.text", "choices.0.message.content"],
  critical: "desk",
  edges: [
    ["desk", "router"],
    ["inbox", "router"],
    ["router", "text-davinci-003"],
    ["notes", "storage"],
    ["calendar", "storage"],
    ["expenses", "ledger"],
  ],
};
export const sourceFacts = {
  ...interpret(brief),
  history:
    "Controlled replay of the model retirement. Chat is a project choice.",
  migration: {
    source: guide,
    claim: "Replace a string prompt with role and content messages.",
  },
  compatibility: "Inspect the actual response before accepting a reader.",
  unknowns: [
    "Current hosted API availability and behavior on other inputs are untested.",
  ],
};
export const examples = [
  { app: "desk", input: "I need a refund", expected: "billing" },
  { app: "inbox", input: "I forgot my password", expected: "access" },
  { app: "desk", input: "Please cancel this charge", expected: "billing" },
  { app: "inbox", input: "I cannot sign in", expected: "access" },
];
export const initial = {
  api: "completions",
  version: "legacy",
  read: "choices.0.text",
} as const;
export type Config = typeof initial | Patch;
export const isLegacy = (c: Config): c is typeof initial => "api" in c;
export const schema = z.strictObject({ route: z.enum(["access", "billing"]) });
export function payload(input: string, legacy: boolean) {
  const settings = { model, temperature: 0 };
  if (legacy)
    return {
      ...settings,
      max_tokens: 6,
      stop: ["\n"],
      prompt:
        "Classify each ticket with one word, billing or access.\nInvoice missing: billing\nLogin failed: access\n" +
        input +
        ":",
    };
  return {
    ...settings,
    max_tokens: 30,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "route",
        strict: true,
        schema: {
          type: "object",
          properties: {
            route: { type: "string", enum: ["access", "billing"] },
          },
          required: ["route"],
          additionalProperties: false,
        },
      },
    },
    messages: [
      {
        role: "system",
        content:
          "Classify the support ticket. Use billing for payments, refunds, charges. Use access for login, sign-in or password issues. Output JSON.",
      },
      { role: "user", content: input },
    ],
  };
}
export type Call = (input: string, legacy: boolean) => Promise<Reply>;
export async function ticket(c: Config, input: string, call: Call) {
  let raw: unknown, status: number, body: unknown;
  if (isLegacy(c)) {
    const reply = await call(input, true);
    status = reply.status;
    body = reply.body;
    raw = project(body, c.read);
  } else {
    const result = await executePatch(brief, c, input, async (wire) => {
      const text = project(wire, "messages.0.content");
      if (typeof text !== "string") throw Error("Missing ticket");
      return call(text, false);
    });
    status = result.status;
    body = result.observed;
    raw = result.output;
  }
  let route: string | null = null;
  if (status === 200 && typeof raw === "string") {
    try {
      route = schema.parse(
        isLegacy(c) ? { route: raw.trim() } : JSON.parse(raw),
      ).route;
    } catch {
      route = null;
    }
  }
  return {
    status: status !== 200 ? status : route ? 200 : 502,
    route,
    providerStatus: status,
    body,
  };
}
export type Check = {
  app: string;
  input: string;
  expected: string;
  actual: string | null;
  status: number;
  pass: boolean;
};
export async function verify(c: Config, call: Call, indices = [0, 1, 2, 3]) {
  const rows: Check[] = [];
  for (const i of indices) {
    const x = examples[i],
      r = await ticket(c, x.input, call);
    rows.push({
      ...x,
      actual: r.route,
      status: r.status,
      pass: r.status === 200 && r.route === x.expected,
    });
  }
  return rows;
}
export async function synthesize(
  call: Call,
  suggest?: (p: Patch, f: Failure) => Promise<Patch | null>,
) {
  const checks: Check[][] = [];
  let planner = "deterministic";
  const result = await search(
    brief,
    rules(brief).patch,
    async (p) => {
      const report = await verify(p, call, [0, 1]);
      checks.push(report);
      const bad = report.find((x) => !x.pass);
      if (!bad) return null;
      if (bad.status !== 502)
        return {
          slot: "stop",
          observed: "Application behavior did not match. No allowed repair.",
        };
      const observation = await call(bad.input, false);
      const content = project(observation.body, "choices.0.message.content");
      if (observation.status !== 200 || typeof content !== "string")
        return { slot: "stop", observed: "No corroborated alternative field" };
      return {
        slot: "read",
        observed:
          "HTTP 200. Missing choices.0.text. Observed choices.0.message.content as a string.",
      };
    },
    async (p, f) => {
      const grounded = repair(brief, p, f);
      const advice = await suggest?.(p, f);
      if (
        grounded &&
        advice &&
        digest(grounded) === digest(compile(brief, advice))
      ) {
        planner = "model + deterministic corroboration";
        return compile(brief, advice);
      }
      return grounded;
    },
  );
  return { ...result, checks, planner };
}
export const paths = dependencies(brief);
export const contract = {
  version: "ticket-route.v1",
  examples,
  output: "HTTP 200 with the exact expected route",
};
