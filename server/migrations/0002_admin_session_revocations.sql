-- CodeLand security migration 0002: shared administrator session revocation.
-- Additive only. Run explicitly before deploying code that requires this table.
CREATE TABLE IF NOT EXISTS admin_session_revocations (
  jti text PRIMARY KEY,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_session_revocations_expires_at_idx
  ON admin_session_revocations (expires_at);

-- Runtime API role needs CRUD access for shared revocation checks and logout writes.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE admin_session_revocations TO ai_studio_app_user;
