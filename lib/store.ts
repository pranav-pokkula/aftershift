import { project } from "./projections";
import { Pool, type PoolClient } from "pg";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { z } from "zod";
import {
  command,
  nextCommand,
  advance,
  fresh,
  UserError,
  type State,
} from "./workflow";
import { modelEnabled, modelLabel } from "./intelligence";
import { billKey, totals } from "./billing";
import { digest } from "./rehearsal";
export const envelope = z.strictObject({
  workspace: z.uuid(),
  version: z.number().int().nonnegative(),
  operation: z.uuid(),
  command,
});
const singleton = globalThis as typeof globalThis & { aftershiftPool?: Pool };
function db() {
  if (!process.env.DATABASE_URL)
    throw new UserError(
      "Workspace storage needs an isolated PostgreSQL connection.",
      503,
    );
  return (singleton.aftershiftPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 4,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10000,
  }));
}
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
type RecordRow = { id: string; state: State; version: number };
export type View = {
  billKeys: string[];
  totals: ReturnType<typeof totals>;
  id: string;
  state: State;
  version: number;
  audit: {
    event: string;
    detail: string;
    mode: string;
    version: number;
    observed_at: string;
    checkpoints: { phase: string; at: string }[];
  }[];
  live: boolean;
  modelLabel: string;
};
async function transaction<T>(work: (db: PoolClient) => Promise<T>) {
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
async function view(c: PoolClient, row: RecordRow): Promise<View> {
  const trail = await c.query(
    `SELECT a.version,a.event,a.detail,a.mode,a.observed_at,COALESCE((SELECT jsonb_agg(jsonb_build_object('phase',c.phase,'at',c.observed_at) ORDER BY c.step) FROM aftershift_checkpoints c WHERE c.workspace_id=a.workspace_id AND c.version=a.version),'[]'::jsonb) AS checkpoints FROM aftershift_audit a WHERE a.workspace_id=$1 ORDER BY a.version DESC LIMIT 60`,
    [row.id],
  );
  return {
    ...row,
    billKeys: row.state.bills.map(billKey),
    totals: totals(row.state.bills),
    audit: trail.rows,
    live: modelEnabled(),
    modelLabel: modelLabel(),
  };
}
async function owned(c: PoolClient, token: string, id?: string) {
  const result = await c.query<RecordRow>(
    "SELECT id,state,version FROM aftershift_workspaces WHERE session_hash=$1 AND expires_at>now() AND ($2::uuid IS NULL OR id=$2) FOR UPDATE",
    [hash(token), id ?? null],
  );
  if (!result.rowCount)
    throw new UserError(
      "Session expired or workspace unavailable. Open a new workspace.",
      401,
    );
  return result.rows[0];
}
export async function getView(token: string, id?: string) {
  return transaction(async (c) => view(c, await owned(c, token, id)));
}
export async function openSession(kind: State["kind"], network: string) {
  const token = randomBytes(32).toString("hex"),
    id = randomUUID(),
    state = fresh(kind);
  const result = await transaction(async (c) => {
    await c.query("DELETE FROM aftershift_workspaces WHERE expires_at<now()");
    await c.query("DELETE FROM aftershift_admissions WHERE expires_at<now()");
    const admitted = await c.query(
      "INSERT INTO aftershift_admissions VALUES ($1,now()+interval '1 hour',1) ON CONFLICT(bucket) DO UPDATE SET admissions=aftershift_admissions.admissions+1 WHERE aftershift_admissions.admissions<40 RETURNING admissions",
      [hash("admit:" + network)],
    );
    if (!admitted.rowCount)
      throw new UserError(
        "Session creation limit reached. Try again in one hour.",
        429,
      );
    await c.query(
      "INSERT INTO aftershift_workspaces(id,session_hash,expires_at,version,state) VALUES($1,$2,now()+interval '24 hours',0,$3)",
      [id, hash(token), state],
    );
    await project(c, id, null, state, "open", 0);
    await c.query(
      "INSERT INTO aftershift_audit(workspace_id,version,event,detail,mode) VALUES($1,0,$2,$3,$4)",
      [id, "open", "Created isolated " + kind + " workspace.", "deterministic"],
    );
    return view(c, { id, state, version: 0 });
  });
  return { token, result };
}
export async function removeSession(token: string, id: string) {
  await transaction(async (c) => {
    await owned(c, token, id);
    await c.query("DELETE FROM aftershift_workspaces WHERE id=$1", [id]);
  });
}
export async function mutate(token: string, input: z.infer<typeof envelope>) {
  const fingerprint = digest([input.version, input.command]);
  const replay = async (c: PoolClient) => {
    const old = await c.query(
      "SELECT fingerprint FROM aftershift_operations WHERE workspace_id=$1 AND operation_id=$2",
      [input.workspace, input.operation],
    );
    if (old.rowCount && old.rows[0].fingerprint !== fingerprint)
      throw new UserError(
        "Operation key already used for different input.",
        409,
      );
    return !!old.rowCount;
  };
  const snapshot = await transaction(async (c) => {
    const row = await owned(c, token, input.workspace);
    if (await replay(c)) return { cached: await view(c, row) } as const;
    if (row.version !== input.version)
      throw new UserError("Stale workspace version. Refresh and retry.", 409);
    const step = nextCommand(row.state, input.command);
    const live = "live" in step && step.live === true;
    if (live && !modelEnabled())
      throw new UserError(
        "Live inference is unavailable. Choose deterministic execution.",
      );
    const quota = await c.query(
      "UPDATE aftershift_workspaces SET model_calls=model_calls+$2,request_count=CASE WHEN window_start<now()-interval '1 minute' THEN 1 ELSE request_count+1 END,window_start=CASE WHEN window_start<now()-interval '1 minute' THEN now() ELSE window_start END WHERE id=$1 AND (window_start<now()-interval '1 minute' OR request_count<60) AND (NOT $3 OR model_calls<4) AND version<500 RETURNING id",
      [row.id, live ? 1 : 0, live],
    );
    if (!quota.rowCount)
      throw new UserError(
        "Workspace request or inference quota reached. Try later or choose deterministic mode.",
        429,
      );
    return { row } as const;
  });
  if (snapshot.cached) return snapshot.cached;
  const out = await advance(snapshot.row.state, input.command, input.version);
  return transaction(async (c) => {
    const row = await owned(c, token, input.workspace);
    if (await replay(c)) return view(c, row);
    if (row.version !== input.version)
      throw new UserError(
        "Another operation changed this workspace. Refresh and retry.",
        409,
      );
    const version = row.version + 1;
    await c.query(
      "UPDATE aftershift_workspaces SET version=$2,state=$3 WHERE id=$1",
      [row.id, version, out.state],
    );
    await project(c, row.id, row.state, out.state, out.event, version);
    await c.query(
      `INSERT INTO aftershift_checkpoints SELECT $1,$2,x.ordinality-1,x.step->>'phase',(x.step->>'observedAt')::timestamptz FROM jsonb_array_elements($3) WITH ORDINALITY AS x(step,ordinality)`,
      [row.id, version, JSON.stringify(out.steps)],
    );
    await c.query("INSERT INTO aftershift_operations VALUES($1,$2,$3,$4)", [
      row.id,
      input.operation,
      fingerprint,
      version,
    ]);
    await c.query(
      "INSERT INTO aftershift_audit(workspace_id,version,event,detail,mode) VALUES($1,$2,$3,$4,$5)",
      [row.id, version, out.event, out.detail, out.mode],
    );
    return view(c, { id: row.id, state: out.state, version });
  });
}
