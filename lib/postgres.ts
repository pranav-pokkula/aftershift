import { Pool, type PoolClient } from "pg";
const singleton = globalThis as typeof globalThis & { aftershiftPool?: Pool };
export function db() {
  if (!process.env.DATABASE_URL)
    throw Error("Workspace storage needs an isolated PostgreSQL connection.");
  return (singleton.aftershiftPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 4,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10000,
  }));
}
export async function transaction<T>(work: (db: PoolClient) => Promise<T>) {
  const c = await db().connect();
  try {
    await c.query("BEGIN");
    const v = await work(c);
    await c.query("COMMIT");
    return v;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
