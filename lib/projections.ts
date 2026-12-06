import type { PoolClient } from "pg";
import type { State } from "./workflow";
import { billKey } from "./billing";
import { digest } from "./rehearsal";
export async function project(
  c: PoolClient,
  id: string,
  before: State | null,
  s: State,
  event: string,
  version: number,
) {
  if (!before || digest(before.graph) !== digest(s.graph)) {
    await c.query("DELETE FROM aftershift_nodes WHERE workspace_id=$1", [id]);
    await c.query(
      `INSERT INTO aftershift_nodes SELECT $1,n.id,n.kind,n.name,n.version,n.contract,n."monthlyRequests" FROM jsonb_to_recordset($2) n(id text,kind text,name text,version text,contract text,"monthlyRequests" bigint)`,
      [id, JSON.stringify(s.graph.nodes)],
    );
    await c.query(
      `INSERT INTO aftershift_edges SELECT $1,e."from",e."to",e.status,e.source FROM jsonb_to_recordset($2) e("from" text,"to" text,status text,source text)`,
      [id, JSON.stringify(s.graph.edges)],
    );
  }
  if (!before || digest(before.bills) !== digest(s.bills)) {
    await c.query("DELETE FROM aftershift_bills WHERE workspace_id=$1", [id]);
    await c.query(
      `INSERT INTO aftershift_bills SELECT $1,b->>'id',b->>'provider',b->>'service',b->>'currency',b->>'interval',(b->>'recurringCents')::bigint,(b->>'usageCents')::bigint,(b->>'creditCents')::bigint,b FROM jsonb_array_elements($2) b`,
      [id, JSON.stringify(s.bills.map((b) => ({ ...b, id: billKey(b) })))],
    );
  }
  const decision =
    event === "notice"
      ? { source: s.source }
      : event === "plan"
        ? { assumptions: s.assumptions }
        : event === "approve"
          ? {
              seal: s.receipt,
              plan: s.plans,
              prior: s.prior,
              verification: s.postcheck,
              run: s.runs.at(-1),
            }
          : event === "evaluation"
            ? s.evaluation
            : ["github", "manifest", "csv"].includes(event)
              ? { import: s.imports.at(-1), preview: !!s.csvPreview }
              : null;
  if (decision) {
    await c.query(
      "INSERT INTO aftershift_decisions(workspace_id,version,action,source_hash,facts,budget_usd_cents,telemetry,details) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",
      [
        id,
        version,
        event,
        s.source ? digest(s.source) : null,
        s.facts,
        s.budget,
        JSON.stringify(s.telemetry),
        decision,
      ],
    );
    if (event === "plan")
      await c.query(
        `INSERT INTO aftershift_alternatives SELECT $1,$2,p.id,p.cents,p.volume,p.reasons FROM jsonb_to_recordset($3) p(id text,cents bigint,volume bigint,reasons jsonb)`,
        [id, version, JSON.stringify(s.plans)],
      );
  }
  if (event === "run") {
    const r = s.runs.at(-1)!;
    await c.query(
      "INSERT INTO aftershift_runs VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [
        id,
        version,
        r.providerId,
        r.contract,
        r.adapter,
        r.mode,
        r.observedAt,
        r.passed,
        r.durationMs,
      ],
    );
    await c.query(
      `INSERT INTO aftershift_assertions SELECT $1,$2,a.assertion,a."inputHash",a.observed,a.passed FROM jsonb_to_recordset($3) a(assertion text,"inputHash" text,observed jsonb,passed boolean)`,
      [id, version, JSON.stringify(r.results)],
    );
  }
  if (event === "approve" && s.receipt)
    await c.query(
      "INSERT INTO aftershift_approvals(workspace_id,seal,version) VALUES($1,$2,$3)",
      [id, s.receipt, version],
    );
}
