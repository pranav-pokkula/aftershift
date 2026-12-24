import { Pool, type PoolClient } from "pg";
const singleton = globalThis as typeof globalThis & { aftershiftPool?: Pool };
export function storageCode(error: unknown) {
  const code = (error as { code?: unknown })?.code;
  if (
    typeof code === "string" &&
    /^(?:[0-9A-Z]{5}|ECONNRESET|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|EPIPE|EAI_AGAIN)$/.test(
      code,
    )
  )
    return code;
  if (
    error instanceof Error &&
    /timeout exceeded when trying to connect|connection terminated|connection timeout/i.test(
      error.message,
    )
  )
    return "CONNECTION";
  return "UNKNOWN";
}
export async function retryStorage<T>(action: () => Promise<T>) {
  for (let i = 0; ; i++) {
    try {
      return await action();
    } catch (error) {
      const code = storageCode(error);
      if (
        i >= 1 ||
        !/^(08...|57P0[123]|53300|40P01|40001|CONNECTION|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|EAI_AGAIN)$/.test(
          code,
        )
      )
        throw error;
      console.warn("workspace_retry", { code });
      await new Promise((r) => setTimeout(r, 175 + Math.random() * 125));
    }
  }
}
export function db() {
  if (!process.env.DATABASE_URL)
    throw Error("Workspace storage needs an isolated PostgreSQL connection.");
  if (!singleton.aftershiftPool) {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL.replace(
        /([?&]sslmode=)(require|prefer|verify-ca)(&|$)/,
        "$1verify-full$3",
      ),
      max: 4,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 10000,
      statement_timeout: 8000,
      lock_timeout: 4000,
      keepAlive: true,
    });
    pool.on("error", (e) =>
      console.error("idle_connection", { code: storageCode(e) }),
    );
    singleton.aftershiftPool = pool;
  }
  return singleton.aftershiftPool;
}
export async function transaction<T>(work: (db: PoolClient) => Promise<T>) {
  const c = await db().connect();
  let discard = false;
  try {
    await c.query("BEGIN");
    const v = await work(c);
    await c.query("COMMIT");
    return v;
  } catch (e) {
    try {
      await c.query("ROLLBACK");
    } catch {
      discard = true;
    }
    throw e;
  } finally {
    c.release(discard);
  }
}
