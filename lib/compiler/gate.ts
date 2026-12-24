import { digest } from "../rehearsal";
export function authorize<T>(
  evidence: T,
  expectedVersion: number,
  version: number,
  seal: string,
) {
  if (version !== expectedVersion || seal !== digest(evidence))
    throw Error("Stale or mismatched approval");
}
export async function reversible<T>(
  before: T,
  after: T,
  put: (value: T) => Promise<void>,
  check: () => Promise<boolean>,
) {
  try {
    await put(after);
    if (!(await check())) throw Error("Post-change verification failed");
  } catch (e) {
    await put(before);
    throw e;
  }
}
