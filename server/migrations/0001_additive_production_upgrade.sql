-- CodeLand (سرزمین کد) — Safe, Additive Production PostgreSQL Migration
-- Target database: cloud_sql_production_database
-- Idempotent: Safe to run multiple times without deleting, dropping, truncating,
-- or overwriting existing user accounts, tokens, progress, purchases, or shares.

-- 1. Core tables (created only if missing)
CREATE TABLE IF NOT EXISTS app_config (
  id integer PRIMARY KEY,
  schema_version integer NOT NULL,
  instagram_handle text NOT NULL,
  instagram_url text NOT NULL,
  package_name text NOT NULL,
  ads jsonb NOT NULL,
  iap jsonb NOT NULL,
  level_titles jsonb NOT NULL,
  badges jsonb NOT NULL,
  unit_guidebooks jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS regions (
  id text PRIMARY KEY,
  order_index integer NOT NULL,
  title_fa text NOT NULL,
  title_en text NOT NULL,
  subtitle_fa text NOT NULL,
  description_fa text NOT NULL,
  accent_hex text NOT NULL,
  map_node_key text NOT NULL,
  is_premium boolean NOT NULL DEFAULT false,
  required_sku text
);

CREATE TABLE IF NOT EXISTS levels (
  id text PRIMARY KEY,
  region_id text NOT NULL REFERENCES regions(id) ON DELETE CASCADE,
  order_index integer NOT NULL,
  title_fa text NOT NULL,
  title_en text NOT NULL,
  xp_reward integer NOT NULL,
  estimated_minutes integer NOT NULL,
  lesson jsonb NOT NULL,
  learning_meta jsonb
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id text PRIMARY KEY,
  level_id text NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
  order_index integer NOT NULL,
  question_fa text NOT NULL,
  question_en text,
  options_fa jsonb NOT NULL,
  options_en jsonb,
  correct_index integer NOT NULL,
  explanation_fa text NOT NULL,
  hint_fa text NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_tips (
  id text PRIMARY KEY,
  order_index integer NOT NULL DEFAULT 0,
  title_fa text NOT NULL,
  tip_fa text NOT NULL,
  code_language text NOT NULL,
  code_snippet text NOT NULL,
  share_caption_fa text NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_challenges (
  id text PRIMARY KEY,
  order_index integer NOT NULL DEFAULT 0,
  region_id text NOT NULL REFERENCES regions(id) ON DELETE CASCADE,
  xp_bonus integer NOT NULL,
  question_fa text NOT NULL,
  code_snippet text NOT NULL,
  code_language text NOT NULL,
  options_fa jsonb NOT NULL,
  correct_index integer NOT NULL,
  explanation_fa text NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  user_id text PRIMARY KEY,
  device_id text NOT NULL UNIQUE,
  email text UNIQUE,
  password_hash text,
  display_name text NOT NULL,
  xp integer NOT NULL DEFAULT 0,
  streak_days integer NOT NULL DEFAULT 0,
  best_streak_days integer NOT NULL DEFAULT 0,
  last_active_date_tehran text,
  levels_completed_since_interstitial integer NOT NULL DEFAULT 0,
  share_count integer NOT NULL DEFAULT 0,
  ad_free boolean NOT NULL DEFAULT false,
  premium_regions_unlocked boolean NOT NULL DEFAULT false,
  settings jsonb NOT NULL,
  learning_state jsonb,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_tokens (
  token text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS user_completed_levels (
  user_id text NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  level_id text NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
  order_index integer NOT NULL DEFAULT 0,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, level_id)
);

CREATE TABLE IF NOT EXISTS user_unlocked_regions (
  user_id text NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  region_id text NOT NULL REFERENCES regions(id) ON DELETE CASCADE,
  order_index integer NOT NULL DEFAULT 0,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, region_id)
);

CREATE TABLE IF NOT EXISTS user_badges (
  user_id text NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  badge_id text NOT NULL,
  order_index integer NOT NULL DEFAULT 0,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, badge_id)
);

CREATE TABLE IF NOT EXISTS user_daily_challenges (
  user_id text NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  tehran_date text NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, tehran_date)
);

CREATE TABLE IF NOT EXISTS purchases (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  store text NOT NULL,
  sku text NOT NULL,
  purchase_token text NOT NULL,
  verified boolean NOT NULL,
  sandbox boolean NOT NULL,
  verified_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS payment_orders (
  order_id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  sku_id text NOT NULL,
  amount_toman integer NOT NULL,
  currency text NOT NULL DEFAULT 'IRT',
  gateway text NOT NULL,
  authority text NOT NULL UNIQUE,
  checkout_url text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  sandbox boolean NOT NULL DEFAULT true,
  ref_id text,
  created_at timestamptz NOT NULL,
  verified_at timestamptz
);

CREATE TABLE IF NOT EXISTS shares (
  id text PRIMARY KEY,
  user_id text REFERENCES users(user_id) ON DELETE SET NULL,
  card_type text NOT NULL,
  reference_id text NOT NULL,
  instagram_handle text NOT NULL,
  created_at timestamptz NOT NULL
);

-- 2. Additive columns for upgrading v1.0.0 Cloud SQL schemas safely in-place
ALTER TABLE app_config ADD COLUMN IF NOT EXISTS unit_guidebooks jsonb;
ALTER TABLE levels ADD COLUMN IF NOT EXISTS learning_meta jsonb;
ALTER TABLE users ADD COLUMN IF NOT EXISTS learning_state jsonb;
ALTER TABLE daily_tips ADD COLUMN IF NOT EXISTS order_index integer NOT NULL DEFAULT 0;
ALTER TABLE daily_challenges ADD COLUMN IF NOT EXISTS order_index integer NOT NULL DEFAULT 0;

-- 3. Performance & case-insensitive auth lookup indexes
CREATE INDEX IF NOT EXISTS levels_region_id_idx ON levels (region_id);
CREATE INDEX IF NOT EXISTS quiz_questions_level_id_idx ON quiz_questions (level_id);
CREATE INDEX IF NOT EXISTS daily_challenges_region_id_idx ON daily_challenges (region_id);
CREATE INDEX IF NOT EXISTS auth_tokens_user_id_idx ON auth_tokens (user_id);
CREATE INDEX IF NOT EXISTS auth_tokens_expires_at_idx ON auth_tokens (expires_at);
CREATE INDEX IF NOT EXISTS purchases_user_id_idx ON purchases (user_id);
CREATE INDEX IF NOT EXISTS payment_orders_user_id_idx ON payment_orders (user_id);
CREATE INDEX IF NOT EXISTS payment_orders_status_idx ON payment_orders (status);
CREATE INDEX IF NOT EXISTS shares_user_id_idx ON shares (user_id);
CREATE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(trim(email))) WHERE email IS NOT NULL;
