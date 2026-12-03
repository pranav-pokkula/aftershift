CREATE TABLE IF NOT EXISTS aftershift_workspaces (
 id uuid PRIMARY KEY, session_hash char(64) UNIQUE NOT NULL, expires_at timestamptz NOT NULL,
 version integer NOT NULL CHECK(version>=0), state jsonb NOT NULL, model_calls integer NOT NULL DEFAULT 0,
 window_start timestamptz NOT NULL DEFAULT now(), request_count integer NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS aftershift_expiry ON aftershift_workspaces(expires_at);
CREATE TABLE IF NOT EXISTS aftershift_operations (
 workspace_id uuid REFERENCES aftershift_workspaces ON DELETE CASCADE, operation_id uuid NOT NULL,
 fingerprint char(64) NOT NULL, version integer NOT NULL, PRIMARY KEY(workspace_id,operation_id)
);
CREATE TABLE IF NOT EXISTS aftershift_audit (
 workspace_id uuid REFERENCES aftershift_workspaces ON DELETE CASCADE, version integer NOT NULL,
 event text NOT NULL, detail text NOT NULL, mode text NOT NULL, observed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(workspace_id,version)
);
CREATE TABLE IF NOT EXISTS aftershift_admissions (
 bucket char(64) PRIMARY KEY, expires_at timestamptz NOT NULL, admissions integer NOT NULL CHECK(admissions>0)
);
