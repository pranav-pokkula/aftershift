CREATE TABLE IF NOT EXISTS aftershift_nodes (
 workspace_id uuid REFERENCES aftershift_workspaces ON DELETE CASCADE, id text NOT NULL,
 kind text CHECK(kind IN ('application','capability','provider')) NOT NULL, name text NOT NULL, version text, contract text, monthly_requests bigint CHECK(monthly_requests>0),
 PRIMARY KEY(workspace_id,id)
);
CREATE TABLE IF NOT EXISTS aftershift_edges (
 workspace_id uuid NOT NULL, dependent text NOT NULL, dependency text NOT NULL, evidence_status text NOT NULL, source text NOT NULL,
 PRIMARY KEY(workspace_id,dependent,dependency),
 FOREIGN KEY(workspace_id,dependent) REFERENCES aftershift_nodes ON DELETE CASCADE,
 FOREIGN KEY(workspace_id,dependency) REFERENCES aftershift_nodes ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS aftershift_dependency_idx ON aftershift_edges(workspace_id,dependency);
CREATE TABLE IF NOT EXISTS aftershift_bills (
 workspace_id uuid REFERENCES aftershift_workspaces ON DELETE CASCADE, id char(64) NOT NULL,
 provider text NOT NULL, service text NOT NULL, currency char(3) NOT NULL, interval_name text NOT NULL,
 recurring_cents bigint CHECK(recurring_cents>=0), usage_cents bigint CHECK(usage_cents>=0), credit_cents bigint CHECK(credit_cents>=0),
 details jsonb NOT NULL, PRIMARY KEY(workspace_id,id)
);
CREATE TABLE IF NOT EXISTS aftershift_runs (
 workspace_id uuid REFERENCES aftershift_workspaces ON DELETE CASCADE, version integer NOT NULL, provider text NOT NULL, contract text NOT NULL,
 adapter text NOT NULL, mode text NOT NULL, observed_at timestamptz NOT NULL, passed boolean NOT NULL, duration_ms double precision NOT NULL,
 PRIMARY KEY(workspace_id,version)
);
CREATE TABLE IF NOT EXISTS aftershift_assertions (
 workspace_id uuid NOT NULL, version integer NOT NULL, assertion text NOT NULL, input_hash char(64) NOT NULL, observed jsonb NOT NULL, passed boolean NOT NULL,
 PRIMARY KEY(workspace_id,version,assertion),FOREIGN KEY(workspace_id,version) REFERENCES aftershift_runs ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS aftershift_approvals (
 workspace_id uuid REFERENCES aftershift_workspaces ON DELETE CASCADE, seal char(64) NOT NULL, version integer NOT NULL, approved_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(workspace_id,seal), UNIQUE(workspace_id,version)
);
