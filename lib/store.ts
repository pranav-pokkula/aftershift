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
async function owned(c: PoolClient, ownerHash: string, id?: string) {
  const result = await c.query<RecordRow>(
    "SELECT id,state,version FROM aftershift_workspaces WHERE session_hash=$1 AND expires_at>now() AND ($2::uuid IS NULL OR id=$2) FOR UPDATE",
    [ownerHash, id ?? null],
  );
  if (!result.rowCount)
    throw new UserError(
      "Session expired or workspace unavailable. Open a new workspace.",
      401,
    );
  return result.rows[0];
}
export async function getView(token: string, id?: string) {
  return transaction(async (c) => view(c, await owned(c, hash(token), id)));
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
    await owned(c, hash(token), id);
    await c.query("DELETE FROM aftershift_workspaces WHERE id=$1", [id]);
  });
}
export async function mutate(token: string, input: z.infer<typeof envelope>) {
  return mutateOwned(hash(token), input);
}
class ModelLimit extends UserError {}
async function mutateOwned(
  ownerHash: string,
  input: z.infer<typeof envelope>,
  modelLimit?: string,
): Promise<View> {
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
  const reserve = () =>
    transaction(async (c) => {
      const row = await owned(c, ownerHash, input.workspace);
      if (await replay(c)) return { cached: await view(c, row) } as const;
      if (row.version !== input.version)
        throw new UserError("Stale workspace version. Refresh and retry.", 409);
      const step = nextCommand(row.state, input.command);
      const live = !modelLimit && "live" in step && step.live === true;
      if (live && !modelEnabled())
        throw new ModelLimit(
          "Live inference is unavailable. Choose deterministic execution.",
        );
      let modelLease: { key: string; owner: number } | null = null;
      const hosted = live && modelLabel() === "Gemini";
      const reserved = hosted ? 2 : live ? 1 : 0;
      if (hosted) {
        // Each slot outlives the route deadline. A terminated request cannot strand a slot.
        for (const slot of [0, 1]) {
          const key = hash("hosted-slot-" + slot);
          const owner = (randomBytes(4).readUInt32BE(0) % 2147483646) + 1;
          const lease = await c.query(
            `INSERT INTO aftershift_admissions(bucket,expires_at,admissions) VALUES($1,now()+interval '35 seconds',$2)
           ON CONFLICT(bucket) DO UPDATE SET expires_at=excluded.expires_at,admissions=excluded.admissions WHERE aftershift_admissions.expires_at<=now() RETURNING expires_at`,
            [key, owner],
          );
          if (lease.rowCount) {
            modelLease = { key, owner };
            break;
          }
        }
        if (!modelLease)
          throw new ModelLimit(
            "Hosted inference busy. Retry this checkpoint.",
            429,
          );
        // Admission happens before any outbound request. Windows are shared across instances.
        for (const [bucket, seconds, max] of [
          ["burst", 30, 4],
          ["daily", 86400, 12],
        ] as const) {
          const allowed = await c.query(
            `INSERT INTO aftershift_admissions(bucket,expires_at,admissions)
           VALUES($1,now()+$2*interval '1 second',$3)
           ON CONFLICT(bucket) DO UPDATE SET
             admissions=CASE WHEN aftershift_admissions.expires_at<=now() THEN $3 ELSE aftershift_admissions.admissions+$3 END,
             expires_at=CASE WHEN aftershift_admissions.expires_at<=now() THEN excluded.expires_at ELSE aftershift_admissions.expires_at END
           WHERE aftershift_admissions.expires_at<=now() OR aftershift_admissions.admissions+$3<=$4 RETURNING bucket`,
            [hash("model-window-" + bucket), seconds, reserved, max],
          );
          if (!allowed.rowCount)
            throw new ModelLimit(
              "Shared live inference limit reached. Use deterministic execution or retry later.",
              429,
            );
        }
      }
      const quota = await c.query(
        "UPDATE aftershift_workspaces SET model_calls=model_calls+$2,request_count=CASE WHEN window_start<now()-interval '1 minute' THEN 1 ELSE request_count+1 END,window_start=CASE WHEN window_start<now()-interval '1 minute' THEN now() ELSE window_start END WHERE id=$1 AND (window_start<now()-interval '1 minute' OR request_count<60) AND (NOT $3 OR model_calls+$2<=4) AND version<500 RETURNING id",
        [row.id, reserved, live],
      );
      if (!quota.rowCount && live) {
        const calls = await c.query(
          "SELECT model_calls FROM aftershift_workspaces WHERE id=$1",
          [row.id],
        );
        if (calls.rows[0].model_calls + reserved > 4)
          throw new ModelLimit("Workspace inference limit reached.", 429);
      }
      if (!quota.rowCount)
        throw new UserError(
          "Workspace request or inference quota reached. Try later or choose deterministic mode.",
          429,
        );
      return { row, modelLease } as const;
    });
  let snapshot: Awaited<ReturnType<typeof reserve>>;
  try {
    snapshot = await reserve();
  } catch (e) {
    if (
      e instanceof ModelLimit &&
      !modelLimit &&
      ["autopilot", "continue"].includes(input.command.type)
    )
      return mutateOwned(ownerHash, input, e.message);
    throw e;
  }
  if (snapshot.cached) return snapshot.cached;
  const out = await advance(
    snapshot.row.state,
    input.command,
    input.version,
    modelLimit,
  ).finally(async () => {
    if (snapshot.modelLease)
      await db().query(
        "DELETE FROM aftershift_admissions WHERE bucket=$1 AND admissions=$2",
        [snapshot.modelLease.key, snapshot.modelLease.owner],
      );
  });
  return transaction(async (c) => {
    const row = await owned(c, ownerHash, input.workspace);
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

// A claim spans multiple committed transitions but holds no database connection during inference.
export async function runInvestigation(
  id: string,
  ownerHash: string,
  started: number,
) {
  const key = hash("investigation:" + id + ":" + started);
  const owner = (randomBytes(4).readUInt32BE(0) % 2147483646) + 1;
  const acquired = await db().query(
    `INSERT INTO aftershift_admissions VALUES($1,now()+interval '55 seconds',$2)
    ON CONFLICT(bucket) DO UPDATE SET expires_at=excluded.expires_at,admissions=excluded.admissions
    WHERE aftershift_admissions.expires_at<=now() RETURNING bucket`,
    [key, owner],
  );
  if (!acquired.rowCount) return;
  try {
    let view = await transaction(async (c) => owned(c, ownerHash, id));
    for (
      let i = 0;
      i < 8 && view.state.pilot?.active && view.state.pilot.started === started;
      i++
    ) {
      view = await mutateOwned(ownerHash, {
        workspace: id,
        version: view.version,
        operation: randomUUID(),
        command: { type: "continue" },
      });
    }
  } catch (error) {
    if (!(error instanceof UserError && [401, 409, 429].includes(error.status)))
      throw error;
  } finally {
    await db().query(
      "DELETE FROM aftershift_admissions WHERE bucket=$1 AND admissions=$2",
      [key, owner],
    );
  }
}
export function runForSession(token: string, id: string, started: number) {
  return runInvestigation(id, hash(token), started);
}
export async function recoverInvestigations() {
  const rows = await db().query(
    "SELECT id,session_hash,state->'pilot'->>'started' AS started FROM aftershift_workspaces WHERE expires_at>now() AND state->'pilot'->>'active'='true' ORDER BY expires_at LIMIT 2",
  );
  await Promise.all(
    rows.rows.map((row) =>
      runInvestigation(row.id, row.session_hash, Number(row.started)),
    ),
  );
  return rows.rowCount;
}
