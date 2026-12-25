import { AsyncLocalStorage } from "node:async_hooks";
import { createHash, randomBytes } from "node:crypto";
import { db, transaction } from "./postgres";
export const geminiModels = {
  routine: "gemini-3.5-flash-lite",
  complex: "gemini-3.8-flash",
  review: "gemini-4-hydrogen",
} as const;
type Model = (typeof geminiModels)[keyof typeof geminiModels];
type Lane = "judge" | "customer" | "lab";
export const quotaContext = new AsyncLocalStorage<{
  lane: Lane;
  bulk?: boolean;
  workspace?: string;
  target?: Model;
}>();
export function chooseModel(
  difficulty: "routine" | "complex" | "review",
): Model {
  const context = quotaContext.getStore();
  if (!process.env.VERCEL && context?.target) return context.target;
  if (context?.bulk) return geminiModels.routine;
  return geminiModels[difficulty];
}
export const allocation = {
  routine: {
    judge: [4, 64000, 160],
    customer: [2, 32000, 70],
    lab: [7, 112000, 180],
  },
  stronger: {
    judge: [2, 32000, 6],
    customer: [1, 16000, 2],
    lab: [1, 16000, 3],
  },
} as const;
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
export class QuotaStop extends Error {
  constructor(
    readonly waitMs: number,
    message: string,
  ) {
    super(message);
  }
}
function lane() {
  return (
    quotaContext.getStore()?.lane ?? (process.env.VERCEL ? "customer" : "lab")
  );
}
function prefix(model: Model) {
  return digest("aftershift-model-ledger/v1/" + model + "/" + lane()).slice(
    0,
    24,
  );
}
// A workspace can use four actual attempts in a sliding minute, across tiers.
// The per-provider quotas below are global, independent and unchanged.
export async function workspaceAttempt(c: import("pg").PoolClient, id: string) {
  const prefix = digest("aftershift-workspace-window/v1/" + id).slice(0, 24);
  await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [prefix]);
  const result = await c.query(
    "SELECT count(*)::int AS used, ceil(extract(epoch from min(expires_at)-now()))::int AS seconds FROM aftershift_admissions WHERE bucket BETWEEN $1 AND $2 AND expires_at>now()",
    [prefix + "0".repeat(40), prefix + "f".repeat(40)],
  );
  const { used, seconds } = result.rows[0];
  if (used >= 4)
    throw new QuotaStop(
      seconds * 1000,
      "Workspace busy. Try fresh inference in " + seconds + "s.",
    );
  await c.query(
    "INSERT INTO aftershift_admissions VALUES($1,now()+interval '60 seconds',1)",
    [prefix + randomBytes(20).toString("hex")],
  );
}
export async function localAttempt() {
  const id = quotaContext.getStore()?.workspace;
  if (id) await transaction((c) => workspaceAttempt(c, id));
}
export const quotaGate = {
  async reserve(model: Model, estimatedTokens: number) {
    const budget =
      allocation[model === geminiModels.routine ? "routine" : "stronger"][
        lane()
      ];
    if (estimatedTokens > 16000)
      throw new QuotaStop(0, "Model input exceeds the budget for one request.");
    const key = prefix(model),
      cooldown = digest("aftershift-provider-cooldown/" + model);
    await transaction(async (c) => {
      const workspace = quotaContext.getStore()?.workspace;
      if (workspace) await workspaceAttempt(c, workspace);
      await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [key]);
      const pause = await c.query(
        "SELECT 1 FROM aftershift_admissions WHERE bucket=$1 AND expires_at>now()",
        [cooldown],
      );
      if (pause.rowCount)
        throw new QuotaStop(
          0,
          "Model is cooling down after a provider quota response.",
        );
      const used = await c.query(
        `SELECT count(*)::int AS daily,count(*) FILTER(WHERE expires_at>now()+interval '24 hours'-interval '60 seconds')::int AS minute,
  coalesce(sum(admissions) FILTER(WHERE expires_at>now()+interval '24 hours'-interval '60 seconds'),0)::int AS tokens,
  extract(epoch from min(expires_at) FILTER(WHERE expires_at>now()+interval '24 hours'-interval '60 seconds')-now()-interval '24 hours'+interval '60 seconds')*1000 AS wait
  FROM aftershift_admissions WHERE bucket >=$1 AND bucket <=$2 AND expires_at>now()`,
        [key + "0".repeat(40), key + "f".repeat(40)],
      );
      const row = used.rows[0];
      if (row.daily >= budget[2])
        throw new QuotaStop(0, "Model daily allocation reached.");
      if (row.minute >= budget[0] || row.tokens + estimatedTokens > budget[1])
        throw new QuotaStop(
          Math.max(100, Math.ceil(Number(row.wait)) + 100),
          "Model minute allocation reached. Try again in " +
            Math.max(1, Math.ceil(Number(row.wait) / 1000)) +
            "s.",
        );
      await c.query(
        "INSERT INTO aftershift_admissions VALUES($1,now()+interval '24 hours',$2)",
        [key + randomBytes(20).toString("hex"), estimatedTokens],
      );
    });
  },
  async cool(model: Model, seconds: number) {
    const key = digest("aftershift-provider-cooldown/" + model);
    await db().query(
      "INSERT INTO aftershift_admissions VALUES($1,now()+$2*interval '1 second',1) ON CONFLICT(bucket) DO UPDATE SET expires_at=greatest(aftershift_admissions.expires_at,excluded.expires_at)",
      [key, Math.max(60, Math.min(86400, seconds))],
    );
  },
};
export async function reserveRequest(model: Model, tokens: number) {
  try {
    await quotaGate.reserve(model, tokens);
  } catch (e) {
    if (
      !(e instanceof QuotaStop) ||
      !e.waitMs ||
      !quotaContext.getStore()?.bulk ||
      process.env.VERCEL
    )
      throw e;
    await new Promise((resolve) =>
      setTimeout(resolve, Math.min(61000, e.waitMs)),
    );
    await quotaGate.reserve(model, tokens);
  }
}
