import {
  EXPECTED_RUNTIME_DB_USER,
  PRODUCTION_DATABASE_NAME,
  resolveTargetDatabase,
} from '../../src/db/index.ts';
import { PostgresStorageAdapter } from './PostgresStorageAdapter.ts';
import type { StorageAdapter, StorageDriverName } from './StorageAdapter.ts';

let cachedAdapter: StorageAdapter | null = null;

/**
 * Resolves the configured storage driver.
 *
 * PostgreSQL (PostgresStorageAdapter) is the ONLY supported storage adapter
 * in every environment. JSON, local-file, in-memory, and temporary storage
 * fallbacks are completely removed.
 */
export function resolveStorageDriver(): StorageDriverName {
  const raw = (process.env.STORAGE_DRIVER || '').trim().toLowerCase();
  if (!raw || raw === 'postgres' || raw === 'postgresql') {
    return 'postgres';
  }
  throw new Error(
    `Unsupported STORAGE_DRIVER="${raw}". Only "postgres" (Google Cloud SQL PostgreSQL) is supported; JSON, local-file, in-memory, and temporary storage fallbacks are disabled.`
  );
}

export function validatePostgresEnvironment(): void {
  const requiredVars = ['SQL_HOST', 'SQL_USER', 'SQL_PASSWORD'];
  const missing = requiredVars.filter((key) => !(process.env[key] || '').trim());
  if (missing.length > 0) {
    throw new Error(
      `PostgresStorageAdapter requires Cloud SQL environment variables: ${missing.join(', ')}.`
    );
  }

  const targetDb = resolveTargetDatabase();
  if (targetDb === 'cloud_sql_development_database' || targetDb !== PRODUCTION_DATABASE_NAME) {
    throw new Error(
      `Production database mismatch: CODELAND_TARGET_DB resolved to "${targetDb}", expected "${PRODUCTION_DATABASE_NAME}". Refusing to run against development or unverified database.`
    );
  }

  const sqlUser = (process.env.SQL_USER || '').trim();
  if (sqlUser !== EXPECTED_RUNTIME_DB_USER) {
    throw new Error(
      `Runtime database user mismatch: SQL_USER is "${sqlUser}", expected "${EXPECTED_RUNTIME_DB_USER}". Refusing to start with an unverified or privileged role.`
    );
  }
}

export function createStorageAdapter(driver: StorageDriverName = resolveStorageDriver()): StorageAdapter {
  if (driver !== 'postgres') {
    throw new Error(
      `Unsupported storage driver "${String(driver)}". PostgresStorageAdapter is the only supported storage adapter.`
    );
  }
  validatePostgresEnvironment();
  return new PostgresStorageAdapter();
}

export function getStorage(): StorageAdapter {
  if (!cachedAdapter) {
    cachedAdapter = createStorageAdapter();
  }
  return cachedAdapter;
}

export function resetCachedStorageForTests(): void {
  cachedAdapter = null;
}

export { PostgresStorageAdapter } from './PostgresStorageAdapter.ts';
export type {
  SnapshotImportStats,
  StorageAdapter,
  StorageConnectionInfo,
  StorageDriverName,
  StorageHealthStats,
  VerifyConnectionOptions,
} from './StorageAdapter.ts';
