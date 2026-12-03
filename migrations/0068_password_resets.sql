-- 0068_password_resets.sql
-- Single-use, expiring password-reset links. Only a SHA-256 hash of the token
-- is stored, so a read of this table cannot be used to reset an account.
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  email_lower TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  used_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_password_resets_uid ON password_resets(uid);
