import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { Pool } from 'pg';
const PRODUCTION_DATABASE_NAME = 'cloud_sql_production_database';
function resolveTargetDatabase(): string {
  const configured = (process.env.CODELAND_TARGET_DB || PRODUCTION_DATABASE_NAME).trim();
  return configured || PRODUCTION_DATABASE_NAME;
}

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationPath = path.resolve(__dirname, '..', 'migrations', '0002_admin_session_revocations.sql');

function requiredEnv(name: string): string {
  const value = (process.env[name] || '').trim();
  if (!value) throw new Error(`Missing ${name}; this migration requires an explicitly configured privileged database account.`);
  return value;
}

function assertAdditiveSql(sqlText: string): void {
  const forbidden = [/\bDROP\s+TABLE\b/i, /\bDROP\s+COLUMN\b/i, /\bTRUNCATE\b/i, /\bDELETE\s+FROM\b/i];
  if (forbidden.some((pattern) => pattern.test(sqlText))) {
    throw new Error('Migration refused: SQL contains a destructive statement.');
  }
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const targetDatabase = resolveTargetDatabase();
  if (targetDatabase !== PRODUCTION_DATABASE_NAME) {
    throw new Error(`Refusing admin-session migration: target is ${targetDatabase}; expected ${PRODUCTION_DATABASE_NAME}.`);
  }
  if (!fs.existsSync(migrationPath)) throw new Error(`Migration SQL not found: ${migrationPath}`);
  const sqlText = fs.readFileSync(migrationPath, 'utf8');
  assertAdditiveSql(sqlText);

  if (!apply) {
    console.log(`[dry-run] Target database: ${targetDatabase}`);
    console.log(`[dry-run] SQL file: ${migrationPath}`);
    console.log('[dry-run] No database connection or writes were performed. To apply, run: npm run db:migrate:admin-sessions -- --apply');
    return;
  }

  const host = requiredEnv('SQL_HOST');
  const user = requiredEnv('SQL_ADMIN_USER');
  const password = requiredEnv('SQL_ADMIN_PASSWORD');
  const portRaw = (process.env.SQL_PORT || '').trim();
  const port = portRaw ? Number(portRaw) : undefined;
  if (port !== undefined && !Number.isInteger(port)) throw new Error('SQL_PORT must be an integer.');
  const ssl = (process.env.SQL_SSL || '').trim().toLowerCase() === 'true'
    ? { rejectUnauthorized: (process.env.SQL_SSL_REJECT_UNAUTHORIZED || 'true').trim().toLowerCase() !== 'false' }
    : undefined;

  const pool = new Pool({ host, user, password, database: targetDatabase, port, ssl, max: 1, connectionTimeoutMillis: 15000 });
  const client = await pool.connect();
  try {
    const identity = await client.query<{ database_name: string; current_user: string; can_create: boolean }>(
      `SELECT current_database() AS database_name, current_user AS current_user,
       has_schema_privilege(current_user, 'public', 'CREATE') AS can_create`
    );
    const row = identity.rows[0];
    if (row?.database_name !== PRODUCTION_DATABASE_NAME) {
      throw new Error(`Database identity check failed: connected to ${row?.database_name ?? 'unknown'}.`);
    }
    if (row?.current_user !== user || !row.can_create) {
      throw new Error('Migration account identity/CREATE privilege check failed. No SQL was applied.');
    }

    await client.query('BEGIN');
    await client.query(sqlText);
    await client.query('COMMIT');
    console.log(`Applied additive admin-session revocation migration to ${row.database_name} as ${row.current_user}.`);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('[admin-session-migration] Failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
