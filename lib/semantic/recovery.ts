import { digest } from "../rehearsal";
import { modelFailure } from "../intelligence";
import { compile, rehearse, witness, testPlan, type Plan } from "./adapter";
import { charge, consumers, sample, original } from "./charge";
import { propose, context, instruction } from "./planner";

// Independent expected outputs at the two consumer boundaries, outside synthesis.
const unseen = [
  { body: charge(7100, 5999), receipt: "59.99", perk: false },
  { body: charge(7300, 6000), receipt: "60.00", perk: true },
  { body: charge(8500, 25), receipt: "0.25", perk: false },
];
function verifyApps(p: Plan) {
  return unseen.map(({ body, receipt, perk }) => {
    const actual = consumers(p, body);
    return {
      body,
      expected: { receipt, perk },
      actual,
      passed: actual.receipt === receipt && actual.perk === perk,
    };
  });
}
export type Proposal = Awaited<ReturnType<typeof propose>>;
export function reusablePayment(a?: Proposal | null) {
  return !!(
    a?.plan &&
    !a.invalid &&
    a.requestHash === digest([instruction, context(sample)])
  );
}
function proof(
  version: number,
  scope: string,
  limited: boolean,
  claim: Proposal | null,
  reason: string,
) {
  const task = limited
    ? { ...sample, examples: sample.examples.slice(0, 2) }
    : sample;
  const prior = claim?.plan ? compile(task, claim.plan) : null;
  if (
    claim &&
    (claim.requestHash !== digest([instruction, context(task)]) ||
      claim.telemetry.mode !== "live" ||
      (prior && claim.invalid))
  )
    throw Error("Invalid proposal");
  const search = rehearse(task, prior);
  const candidate = search.accepted;
  const checks = candidate ? verifyApps(candidate) : [];
  const safe =
    candidate &&
    search.survivors.every((x) => x.length === 1) &&
    checks.every((x) => x.passed)
      ? candidate
      : null;
  const evidence = {
    version,
    scope,
    limited,
    claim,
    reason,
    task,
    original,
    baseline: testPlan(task, original),
    search,
    witness: witness(task),
    checks,
    safe,
  };
  return { evidence, seal: digest(evidence) };
}
type Proof = ReturnType<typeof proof>;
function installed(p: Proof) {
  const active = p.evidence.safe;
  if (!active) throw Error("No verified adapter");
  const postcheck = verifyApps(active);
  if (!postcheck.every((x) => x.passed)) throw Error("Postcheck failed");
  return { ...p, status: "applied" as const, active, postcheck };
}
function restored(p: Proof) {
  const before = installed(p);
  return {
    ...before,
    status: "restored" as const,
    active: original,
    afterRollback: verifyApps(original),
  };
}
function prepared(p: Proof) {
  return { ...p, status: "prepared" as const, active: original };
}
export type Repair =
  | ReturnType<typeof prepared>
  | ReturnType<typeof installed>
  | ReturnType<typeof restored>;
export async function prepareRepair(
  version: number,
  scope: string,
  limited: boolean,
  live: boolean,
  limit?: string,
  ask = propose,
  cached = false,
) {
  let claim: Proposal | null = null;
  let reason = limit ?? (cached ? "Reused an earlier matching proposal." : "");
  if (live && !limit) {
    try {
      claim = await ask(sample);
      if (claim.invalid) reason = "Invalid mapping.";
      else if (!claim.plan) reason = "Model declined.";
    } catch (e) {
      reason = modelFailure(e);
    }
  }
  return prepared(proof(version, scope, limited, claim, reason));
}
export function verifyRepair(input: Repair) {
  const { version, scope, limited, claim, reason } = input.evidence;
  const p = proof(version, scope, limited, claim, reason);
  const expected =
    input.status === "prepared"
      ? prepared(p)
      : input.status === "applied"
        ? installed(p)
        : restored(p);
  if (digest(input) !== digest(expected))
    throw Error("Inconsistent repair evidence");
  return expected;
}
export function transition(
  input: Repair,
  scope: string,
  version: number,
  action: { type: "installRepair"; seal: string } | { type: "undoRepair" },
) {
  const p = verifyRepair(input);
  if (p.evidence.scope !== scope) throw Error("Wrong workspace");
  const base = { evidence: p.evidence, seal: p.seal };
  if (action.type === "undoRepair") {
    if (p.status !== "applied") throw Error("Nothing to restore");
    return restored(base);
  }
  if (
    p.status !== "prepared" ||
    version !== p.evidence.version ||
    action.seal !== p.seal
  )
    throw Error("Stale approval");
  return installed(base);
}
