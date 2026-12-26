import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

const PRODUCTION_DATABASE_NAME = 'cloud_sql_production_database';
const migrationPath = path.resolve(
  process.cwd(),
  'server/migrations/0003_google_account_linking.sql'
);

function requiredEnv(name: string): string {
  const value = (process.env[name] || '').trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const targetDatabase =
    (process.env.CODELAND_TARGET_DB || PRODUCTION_DATABASE_NAME).trim();

  if (targetDatabase !== PRODUCTION_DATABASE_NAME) {
    throw new Error(`Refusing migration against database: ${targetDatabase}`);
  }

  if (!fs.existsSync(migrationPath)) {
    throw new Error(`Migration SQL not found: ${migrationPath}`);
  }

  const sqlText = fs.readFileSync(migrationPath, 'utf8');

  if (/\b(DROP\s+TABLE|DROP\s+COLUMN|TRUNCATE|DELETE\s+FROM)\b/i.test(sqlText)) {
    throw new Error('Migration refused: destructive SQL detected.');
  }

  if (!apply) {
    console.log(`[dry-run] Target: ${targetDatabase}`);
    console.log(`[dry-run] SQL: ${migrationPath}`);
    console.log('[dry-run] No database connection or writes performed.');
    console.log('To apply later: npm run db:migrate:google-auth -- --apply');
    return;
  }

  const host = requiredEnv('SQL_HOST');
  const user = requiredEnv('SQL_ADMIN_USER');
  const password = requiredEnv('SQL_ADMIN_PASSWORD');
  const portRaw = (process.env.SQL_PORT || '').trim();
  const port = portRaw ? Number(portRaw) : undefined;

  if (port !== undefined && !Number.isInteger(port)) {
    throw new Error('SQL_PORT must be an integer.');
  }

  const ssl =
    (process.env.SQL_SSL || '').trim().toLowerCase() === 'true'
      ? {
          rejectUnauthorized:
            (process.env.SQL_SSL_REJECT_UNAUTHORIZED || 'true')
              .trim().toLowerCase() !== 'false',
        }
      : undefined;

  const pool = new Pool({
    host,
    user,
    password,
    database: targetDatabase,
    port,
    ssl,
    max: 1,
    connectionTimeoutMillis: 15000,
  });

  const client = await pool.connect();

  try {
    const identity = await client.query<{
      database_name: string;
      current_user: string;
      can_create: boolean;
      users_exists: boolean;
    }>(`
      SELECT
        current_database() AS database_name,
        current_user AS current_user,
        has_schema_privilege(current_user, 'public', 'CREATE') AS can_create,
        to_regclass('public.users') IS NOT NULL AS users_exists
    `);

    const row = identity.rows[0];

    if (
      row?.database_name !== PRODUCTION_DATABASE_NAME ||
      row.current_user !== user ||
      !row.can_create ||
      !row.users_exists
    ) {
      throw new Error('Production database identity or privilege verification failed.');
    }

    await client.query('BEGIN');
    await client.query(sqlText);

    const verification = await client.query<{
      column_exists: boolean;
      index_exists: boolean;
    }>(`
      SELECT
        EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'users'
            AND column_name = 'google_subject'
        ) AS column_exists,
        EXISTS (
          SELECT 1 FROM pg_indexes
          WHERE schemaname = 'public'
            AND tablename = 'users'
            AND indexname = 'users_google_subject_unique_idx'
        ) AS index_exists
    `);

    if (
      !verification.rows[0]?.column_exists ||
      !verification.rows[0]?.index_exists
    ) {
      throw new Error('Google identity schema verification failed.');
    }

    await client.query('COMMIT');
    console.log(`Google account migration applied to ${row.database_name}.`);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(
    '[google-auth-migration] Failed:',
    error instanceof Error ? error.message : error
  );
  process.exitCode = 1;
});
