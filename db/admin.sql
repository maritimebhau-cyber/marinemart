-- Run as one transaction. The lock serializes first use by concurrent functions.
SELECT pg_advisory_xact_lock(782413, 1);

CREATE TABLE IF NOT EXISTS mm_admin_workspace (
  id smallint PRIMARY KEY CHECK (id = 1),
  data jsonb NOT NULL CHECK (data ? 'revision')
);

-- A scope is either the live workspace or a backup UUID.
CREATE TABLE IF NOT EXISTS mm_admin_files (
  scope text NOT NULL,
  name text NOT NULL,
  content bytea NOT NULL,
  PRIMARY KEY (scope, name)
);
