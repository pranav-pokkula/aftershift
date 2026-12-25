import { digest } from "../rehearsal";
import { modelFailure } from "../intelligence";
import {
  split,
  decode,
  encode,
  investigate,
  masks,
  seed,
  survivors,
  type Rule,
} from "./search";
import { legacy, rewards } from "./demo";
import { translate, prompt } from "./model";

// Separate executable reference implementation. Never sent to the proposer.
export function reference(mask: number) {
  const dollars = mask & 1 ? 80 : 40,
    returned = !!(mask & 2),
    enrolled = !!(mask & 4);
  if (mask & 32) return true;
  if (returned || !enrolled) return false;
  return dollars >= 60;
}
export type Suggestion = Awaited<ReturnType<typeof translate>>;
export const policyHash = digest([prompt, rewards]);
export function reusable(s?: Suggestion | null) {
  return !!(s?.plan && !s.invalid && s.hash === policyHash);
}
function check(rule: Rule) {
  const reader = encode(rewards, rule);
  return masks.filter((mask) => reader.answers[mask] !== reference(mask));
}
function evidence(
  scope: string,
  version: number,
  budget: number,
  source: "live" | "cached" | "rules",
  reason: string,
  suggestion: Suggestion | null,
) {
  if (
    (source === "rules") !== !suggestion ||
    (suggestion &&
      (!reusable(suggestion) || suggestion.telemetry.mode !== "live"))
  )
    throw Error("Invalid policy source");
  const initial = seed.map((mask) => ({ mask, allow: reference(mask) }));
  const baseline = investigate(rewards, initial, reference, "balanced", null);
  // The simulator can report the full baseline, but the candidate sees only budgeted answers.
  let pool = survivors(initial);
  const prior = suggestion?.plan ? encode(rewards, suggestion.plan) : null;
  const steps = [];
  while (pool.length > 1 && steps.length < budget) {
    const preferred = prior && pool.includes(prior) ? prior : undefined;
    const mask = split(pool, preferred),
      allow = reference(mask),
      before = pool.length;
    pool = pool.filter((c) => c.answers[mask] === allow);
    steps.push({ mask, allow, before, after: pool.length });
  }
  const rule = pool.length === 1 ? decode(rewards, pool[0]) : null;
  const failures = rule ? check(rule) : null;
  const safe = failures?.length === 0 ? rule : null;
  const before = check(legacy);
  const tests = [
    ...initial,
    ...steps.map(({ mask, allow }) => ({ mask, allow })),
  ];
  const found = tests.find((x) => before.includes(x.mask));
  const data = {
    scope,
    version,
    budget,
    source,
    reason,
    suggestion,
    brief: rewards,
    initial,
    start: baseline.start,
    baseline: baseline.steps,
    steps,
    remaining: pool.length,
    safe,
    failures,
    before,
    found: found ?? null,
    tests,
  };
  return { data, seal: digest(data) };
}
type Evidence = ReturnType<typeof evidence>;
type Phase = "review" | "active" | "restored";
function receipt(e: Evidence, phase: Phase) {
  if (phase !== "review" && !e.data.safe) throw Error("Not verified");
  const active = phase === "active" ? e.data.safe! : legacy;
  const mismatches = check(active);
  if (phase === "active" && mismatches.length) throw Error("Postcheck failed");
  return { ...e, phase, active, mismatches };
}
export type Audit = ReturnType<typeof receipt>;
export async function discover(
  scope: string,
  version: number,
  budget: number,
  live: boolean,
  cache?: Suggestion,
  limit?: string,
  ask = translate,
) {
  let reason = limit ?? "",
    proposal: Suggestion | null = null;
  const hit = live && cache && reusable(cache);
  if (live && !limit)
    try {
      const result = hit ? cache : await ask(rewards);
      if (reusable(result)) proposal = result;
      else
        reason = result.invalid
          ? "Invalid policy response."
          : "Gemini declined.";
    } catch (e) {
      reason = modelFailure(e);
    }
  return receipt(
    evidence(
      scope,
      version,
      budget,
      proposal ? (hit ? "cached" : "live") : "rules",
      reason,
      proposal,
    ),
    "review",
  );
}
export function verifyAudit(a: Audit) {
  const { scope, version, budget, source, reason, suggestion } = a.data;
  if (
    !Number.isInteger(budget) ||
    budget < 1 ||
    budget > 64 ||
    !["review", "active", "restored"].includes(a.phase) ||
    !["live", "cached", "rules"].includes(source)
  )
    throw Error("Invalid audit");
  const expected = receipt(
    evidence(scope, version, budget, source, reason, suggestion),
    a.phase,
  );
  if (digest(expected) !== digest(a)) throw Error("Evidence mismatch");
  return expected;
}
export function switchPolicy(
  a: Audit,
  scope: string,
  version: number,
  cmd: { type: "activatePolicy"; seal: string } | { type: "restorePolicy" },
) {
  const v = verifyAudit(a);
  if (v.data.scope !== scope) throw Error("Scope mismatch");
  if (cmd.type === "activatePolicy") {
    if (
      v.phase !== "review" ||
      v.data.version !== version ||
      v.seal !== cmd.seal
    )
      throw Error("Approval expired");
    return receipt({ data: v.data, seal: v.seal }, "active");
  }
  if (v.phase !== "active") throw Error("No active rule");
  return receipt({ data: v.data, seal: v.seal }, "restored");
}
