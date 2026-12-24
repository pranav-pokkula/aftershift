import capture from "../../public/evaluation/ticket-http.json";
import {
  brief,
  initial,
  synthesize,
  sourceFacts,
  verify,
  paths,
  payload,
  contract,
  type Config,
  type Call,
} from "./tickets";
import { digest } from "../rehearsal";
import { authorize, reversible } from "./gate";
import { z } from "zod";
export const replay: Call = async (input, legacy) => {
  const record = capture.wire.find(
    (w) => w.legacy === legacy && w.input === input,
  );
  if (!record || digest(record.request) !== digest(payload(input, legacy)))
    throw Error("Missing bound exchange");
  return record;
};
const interrupted: Call = (text, old) =>
  old
    ? Promise.resolve({
        status: 410,
        body: { reason: "Controlled retirement" },
      })
    : replay(text, false);
export async function prepare(version: number, scope = "local") {
  const working = await verify(initial, replay);
  const outage = await verify(initial, interrupted);
  const plan = await synthesize(interrupted);
  if (
    !working.every((r) => r.pass) ||
    !outage.every((r) => r.status === 410) ||
    !plan.accepted
  )
    throw Error("Unverified scenario");
  const independent = await verify(plan.accepted, interrupted, [2, 3]);
  if (!independent.every((r) => r.pass))
    throw Error("Independent verification failed");
  const evidence = {
    format: "continuity/1",
    scope,
    repository: "aftershift/ticket-fixture-v1",
    engine: "compiler.v1",
    version,
    contract,
    paths,
    source: sourceFacts,
    sourceHash: digest(sourceFacts),
    inputHash: digest(brief),
    captureHash: digest(capture),
    model: capture.evidence.advice,
    tool: "Qwen HTTP recording · deterministic replay",
    working,
    outage,
    plan,
    independent,
    policy:
      "Only an exact mapping with all four routes verified. Approval is limited to the isolated ticket configuration.",
    limits: [
      "Historical simulation",
      "Fixed ticket inputs",
      "No external account or production traffic",
      "Rollback restores configuration. Legacy service must also be available.",
    ],
  };
  return {
    evidence,
    seal: digest(evidence),
    active: initial as Config,
    applied: null as Config | null,
    post: null as typeof working | null,
    restoration: null as null | {
      configHash: string;
      whileRetired: typeof working;
      afterServiceReset: typeof working;
    },
  };
}
export type Certificate = Awaited<ReturnType<typeof prepare>>;
export async function applyChange(
  input: Certificate,
  version: number,
  seal: string,
) {
  const c = structuredClone(input);
  authorize(c.evidence, c.evidence.version, version, seal);
  if (
    c.seal !== seal ||
    c.applied ||
    digest(c) !== digest(await prepare(version, c.evidence.scope)) ||
    !c.evidence.plan.accepted
  )
    throw Error("Invalid approval");
  await reversible<Config>(
    initial,
    c.evidence.plan.accepted,
    async (v) => {
      c.active = v;
    },
    async () => {
      c.post = await verify(c.active, interrupted);
      return c.post.every((r) => r.pass);
    },
  );
  c.applied = c.active;
  return c;
}
export async function restore(input: Certificate) {
  if (!input.applied || input.restoration || !input.post?.every((r) => r.pass))
    throw Error("No active change");
  const c = structuredClone(input);
  c.active = initial;
  c.restoration = {
    configHash: digest(c.active),
    whileRetired: await verify(c.active, interrupted),
    afterServiceReset: await verify(c.active, replay),
  };
  if (!c.restoration.afterServiceReset.every((r) => r.pass))
    throw Error("Restoration failed");
  return c;
}
export async function verifyCertificate(raw: unknown) {
  const {
    evidence: { version, scope },
    applied,
    restoration,
  } = z
    .object({
      evidence: z.object({
        scope: z.string().max(64),
        version: z.number().int().min(1).max(500),
      }),
      applied: z.unknown(),
      restoration: z.unknown(),
    })
    .parse(raw);
  let expected = await prepare(version, scope);
  if (applied) expected = await applyChange(expected, version, expected.seal);
  if (restoration) expected = await restore(expected);
  if (digest(raw) !== digest(expected))
    throw Error("Certificate differs from evidence");
  return restoration ? "restored" : applied ? "applied" : "awaiting approval";
}
