import oracle from "../evaluation/ascension/oracle.json";
import {
  type Brief,
  type Patch,
  type Failure,
  executePatch,
} from "../lib/compiler/engine";
import { digest } from "../lib/rehearsal";
import { authorize, reversible } from "../lib/compiler/gate";
export function fixture(b: Brief) {
  const truth = oracle[b.id as keyof typeof oracle];
  async function check(p: Patch, value = "sample"): Promise<Failure | null> {
    const required = truth.expected;
    if (!required)
      return {
        slot: "stop",
        observed: "Requirement unavailable in a single exchange",
      };
    const [write, read] = required;
    const response = read
      .split(".")
      .reduceRight<unknown>(
        (acc, k) => (k === "0" ? [acc] : { [k]: acc }),
        value,
      );
    const result = await executePatch(b, p, value, async (req, auth, i) => {
      if (req[write] !== value || auth !== b.auth)
        return { status: 400, body: {} };
      if (truth.event === "retry" && !i) return { status: 429, body: {} };
      return { status: 200, body: response };
    });
    if (result.status === 400)
      return { slot: "write", observed: "400 request field rejected" };
    if (result.status === 429)
      return { slot: "retry", observed: "429 temporary refusal" };
    if (result.output !== value)
      return {
        slot: "read",
        observed:
          "Missing scalar. Returned " +
          Object.keys(response as object).join(", "),
      };
    if (p.retry !== (truth.event === "retry"))
      return { slot: "stop", observed: "Retry policy mismatch" };
    return null;
  }
  async function approve(p: Patch) {
    const state: { active: Patch | null } = { active: null },
      initial = digest(state);
    const proof = { p, version: 1, input: digest(b) };
    if (await check(p, "independent")) throw Error("Rejected by verifier");
    const approval = digest(proof);
    authorize(proof, 1, 1, approval);
    await reversible<null | Patch>(
      null,
      p,
      async (next) => {
        state.active = next;
      },
      async () => !!state.active && !(await check(state.active, "new request")),
    );
    const applied = digest(state);
    state.active = null;
    return { approval, applied, restored: digest(state) === initial };
  }
  return { truth, check, approve };
}
