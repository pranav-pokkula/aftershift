import { z } from "zod";
import { digest } from "../rehearsal";
import { manifest, trace } from "../manifest";

export type Brief = {
  id: string;
  provider: string;
  source: string;
  notice: string;
  requirement: string;
  write: string[];
  read: string[];
  auth: string;
  edges: string[][];
  critical: string;
};
export const event = z.enum([
  "request",
  "response",
  "retry",
  "retirement",
  "conflict",
  "unknown",
]);
const path = z
  .string()
  .max(80)
  .regex(/^[a-zA-Z][a-zA-Z0-9_]*(?:\.(?:[a-zA-Z][a-zA-Z0-9_]*|0)){0,4}$/)
  .refine(
    (s) =>
      !s
        .split(".")
        .some((p) => ["constructor", "prototype", "__proto__"].includes(p)),
  );
const option = z.strictObject({
  target: z.literal("next"),
  write: path,
  read: path,
  auth: z.enum(["key", "bearer", "none"]),
  retry: z.boolean(),
});
export type Patch = z.infer<typeof option>;
export type Decision = { event: z.infer<typeof event>; patch: Patch | null };
export function compile(b: Brief, input: unknown) {
  const p = option.parse(input);
  if (
    !b.write.includes(p.write) ||
    !b.read.includes(p.read) ||
    p.auth !== b.auth
  )
    throw Error("Unsupported capability");
  return p;
}
export function dependencies(b: Brief, applications?: string[]) {
  const graph = manifest.parse({
    schemaVersion: 1,
    organization: "Student portfolio",
    nodes: [...new Set(b.edges.flat())].map((id) => ({
      id,
      name: id,
      kind:
        id === b.id
          ? "provider"
          : (
                applications
                  ? !applications.includes(id)
                  : b.edges.some(([, to]) => to === id)
              )
            ? "capability"
            : "application",
    })),
    edges: b.edges.map(([from, to]) => ({
      from,
      to,
      status: "confirmed",
      source: "Project-owned dependency inventory",
    })),
  });
  return trace(graph, b.id).filter((x) =>
    graph.nodes.some((n) => n.id === x.node && n.kind === "application"),
  );
}
export function interpret(b: Brief) {
  const text = b.notice;
  const condition = /conflict|forbids/i.test(text);
  const unsupported = /several calls|depends on privacy/i.test(text);
  const kind = event.parse(
    condition
      ? "conflict"
      : /retir|sunset|withdraw/i.test(text)
        ? "retirement"
        : /429|backpressure/i.test(text)
          ? "retry"
          : /send|request|input|ranking/i.test(text)
            ? "request"
            : /exposes|spells|replaces|removes|response/i.test(text)
              ? "response"
              : "unknown",
  );
  const matches = text.match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? [];
  return {
    source: b.source,
    sourceHash: digest([b.source, text]),
    provider: b.provider,
    affected: b.id,
    event: kind,
    evidence: text,
    requirement: b.requirement,
    effective:
      matches.length === 1 && kind === "retirement" ? matches[0] : null,
    unknowns: [
      ...(matches.length !== 1 || kind !== "retirement"
        ? ["No confirmed retirement date"]
        : []),
      ...(condition ? ["Conflicting policy"] : []),
      ...(unsupported
        ? ["Requirement cannot be guaranteed by a single mapping"]
        : []),
    ],
    blocked: condition || unsupported || kind === "unknown",
  };
}
export function rules(b: Brief): Decision {
  const facts = interpret(b);
  const rank = (names: string[]) => {
    // Exact documented field mentions, with preference for the destination of a rename.
    const score = (n: string) =>
      b.notice.includes(n)
        ? new RegExp(
            "(?:to|as|send|becomes|with|only|is) " +
              n.replaceAll(".", "\\.") +
              "\\b",
            "i",
          ).test(b.notice)
          ? 2
          : 1
        : 0;
    return [...names].sort((a, c) => score(c) - score(a))[0];
  };
  return {
    event: facts.event,
    patch: facts.blocked
      ? null
      : compile(b, {
          target: "next",
          write: rank(b.write),
          read: rank(b.read),
          auth: b.auth,
          retry: facts.event === "retry",
        }),
  };
}
export function request(p: Patch, value: string) {
  return p.write === "messages"
    ? { messages: [{ role: "user", content: value }] }
    : { [p.write]: value };
}
export function project(body: unknown, key: string): unknown {
  let at = body;
  for (const part of path.parse(key).split(".")) {
    if (!at || typeof at !== "object" || !Object.hasOwn(at, part)) return null;
    at = (at as Record<string, unknown>)[part];
  }
  return at;
}
export type Reply = { status: number; body: unknown };
export type Transport = (
  body: Record<string, unknown>,
  auth: Patch["auth"],
  attempt: number,
) => Promise<Reply>;
export async function executePatch(
  b: Brief,
  input: unknown,
  value: string,
  call: Transport,
) {
  const p = compile(b, input);
  const wire = request(p, value);
  let reply = await call(wire, p.auth, 0);
  if (reply.status === 429 && p.retry) reply = await call(wire, p.auth, 1);
  const output = reply.status === 200 ? project(reply.body, p.read) : null;
  return { status: reply.status, output, wire, observed: reply.body };
}
export type Failure = {
  slot: "read" | "write" | "retry" | "stop";
  observed: string;
};
export function repair(b: Brief, p: Patch, f: Failure): Patch | null {
  if (f.slot === "stop") return null;
  if (f.slot === "retry")
    return p.retry ? null : compile(b, { ...p, retry: true });
  const key = f.slot;
  const alternatives = b[key].filter((n) => n !== p[key]);
  const match = alternatives.find((n) => f.observed.includes(n));
  if (!match && alternatives.length !== 1) return null;
  return compile(b, { ...p, [key]: match ?? alternatives[0] });
}
export async function search(
  b: Brief,
  first: Patch | null,
  test: (p: Patch) => Promise<Failure | null>,
  revise: (p: Patch, f: Failure) => Promise<Patch | null>,
) {
  const trials: { patch: Patch; failure: Failure | null }[] = [];
  let next = first;
  while (next && trials.length < 2) {
    const patch = compile(b, next),
      failure = await test(patch);
    trials.push({ patch, failure });
    if (!failure) return { trials, accepted: patch };
    if (trials.length === 1) next = await revise(patch, failure);
  }
  return { trials, accepted: null };
}
