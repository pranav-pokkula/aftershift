CREATE TABLE IF NOT EXISTS aftershift_checkpoints (
 workspace_id uuid NOT NULL REFERENCES aftershift_workspaces ON DELETE CASCADE,
 version integer NOT NULL, step integer NOT NULL CHECK(step>=0), phase text NOT NULL,
 observed_at timestamptz NOT NULL, PRIMARY KEY(workspace_id,version,step)
);
CREATE TABLE IF NOT EXISTS aftershift_decisions (
 workspace_id uuid NOT NULL REFERENCES aftershift_workspaces ON DELETE CASCADE,
 version integer NOT NULL, action text NOT NULL, source_hash char(64), facts jsonb, budget_usd_cents bigint,
 telemetry jsonb, details jsonb NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(workspace_id,version)
);
CREATE TABLE IF NOT EXISTS aftershift_alternatives (
 workspace_id uuid NOT NULL, version integer NOT NULL, candidate text NOT NULL, monthly_usd_cents bigint,
 monthly_volume bigint, rejection_reasons jsonb NOT NULL,
 PRIMARY KEY(workspace_id,version,candidate),
 FOREIGN KEY(workspace_id,version) REFERENCES aftershift_decisions ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS aftershift_decision_lookup ON aftershift_decisions(workspace_id,action,version DESC);
