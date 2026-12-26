-- CodeLand migration 0003: Google account linking.
-- Adds an optional unique Google identity without modifying existing users.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS google_subject text;

CREATE UNIQUE INDEX IF NOT EXISTS users_google_subject_unique_idx
  ON users (google_subject);
