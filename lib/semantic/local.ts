import { execute, task, rehearse, witness, type Plan } from "./adapter";
// Local exports require one observable operation per target as well as one source.
export function inspect(raw: unknown, prior: Plan | null = null) {
  const input = task.parse(raw);
  const result = rehearse(input, prior);
  const choices = result.survivors;
  const unique = result.accepted && choices.every((list) => list.length === 1);
  const rows = input.examples.map(({ body, expected }) => ({
    expected,
    actual: result.plan ? execute(input, result.plan, body) : null,
  }));
  return {
    input,
    rows,
    choices,
    failures: result.attempts,
    witness: witness(input),
    plan: unique ? result.accepted : null,
  };
}
