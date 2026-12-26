import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

export const PRODUCTION_DATABASE_NAME = 'cloud_sql_production_database';
export const EXPECTED_RUNTIME_DB_USER = 'ai_studio_app_user';

/**
 * Resolves the target PostgreSQL database exclusively via CODELAND_TARGET_DB,
 * defaulting to "cloud_sql_production_database".
 *
 * Intentionally ignores the platform-injected SQL_DB_NAME variable, which points
 * to "cloud_sql_development_database" on Starter Tier runtimes.
 */
export function resolveTargetDatabase(): string {
  const configured = (process.env.CODELAND_TARGET_DB || PRODUCTION_DATABASE_NAME).trim();
  return configured || PRODUCTION_DATABASE_NAME;
}

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const port = process.env.SQL_PORT ? Number(process.env.SQL_PORT) : undefined;
    const ssl =
      (process.env.SQL_SSL || '').trim().toLowerCase() === 'true'
        ? {
            rejectUnauthorized:
              (process.env.SQL_SSL_REJECT_UNAUTHORIZED || 'true').trim().toLowerCase() !== 'false',
          }
        : undefined;

    const database = resolveTargetDatabase();

    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      port: Number.isFinite(port) ? port : undefined,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database,
      ssl,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

export const db = drizzle(pool, { schema });
