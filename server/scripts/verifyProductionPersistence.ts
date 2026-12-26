import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import type http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import {
  createPool,
  EXPECTED_RUNTIME_DB_USER,
  PRODUCTION_DATABASE_NAME,
  resolveTargetDatabase,
} from '../../src/db/index.ts';
import { createServer } from '../../server.ts';
import {
  createStorageAdapter,
  getStorage,
  PostgresStorageAdapter,
  resetCachedStorageForTests,
  resolveStorageDriver,
} from '../storage/index.ts';
import { assertSqlIsStrictlyAdditive } from './applyAdditiveMigration.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function withTempEnv<T>(
  overrides: Record<string, string | undefined>,
  fn: () => Promise<T> | T
): Promise<T> {
  const prev: Record<string, string | undefined> = {};
  for (const key of Object.keys(overrides)) {
    prev[key] = process.env[key];
    const nextVal = overrides[key];
    if (nextVal === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = nextVal;
    }
  }
  try {
    return await fn();
  } finally {
    resetCachedStorageForTests();
    for (const key of Object.keys(overrides)) {
      if (prev[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = prev[key];
      }
    }
  }
}

async function startHttpServer(): Promise<{ server: http.Server; baseUrl: string }> {
  const { app } = await createServer({
    skipFrontendMiddleware: true,
  });

  return await new Promise((resolve, reject) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Failed to bind ephemeral port.'));
        return;
      }
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
    server.on('error', reject);
  });
}

async function closeHttpServer(server: http.Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

async function requestJson<T>(url: string): Promise<{ status: number; data: T }> {
  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  const data = (await res.json()) as T;
  return { status: res.status, data };
}

async function verifyEnvironmentGuardsAndNoFallback(): Promise<void> {
  console.log('[verify] 1/3 Checking PostgreSQL-only enforcement & Starter Tier DB guards...');

  // Even when STORAGE_DRIVER is omitted and SQL_DB_NAME points to dev DB (Starter Tier runtime),
  // resolveTargetDatabase() targets cloud_sql_production_database and resolveStorageDriver() selects postgres.
  await withTempEnv(
    {
      NODE_ENV: 'production',
      STORAGE_DRIVER: undefined,
      CODELAND_TARGET_DB: undefined,
      SQL_DB_NAME: 'cloud_sql_development_database',
      SQL_HOST: '/app/cloudsql/test',
      SQL_USER: EXPECTED_RUNTIME_DB_USER,
      SQL_PASSWORD: 'placeholder-test-value',
    },
    () => {
      assert.equal(resolveTargetDatabase(), PRODUCTION_DATABASE_NAME);
      assert.equal(resolveStorageDriver(), 'postgres');
      const adapter = createStorageAdapter();
      assert.ok(adapter instanceof PostgresStorageAdapter);
      assert.equal(adapter.driverName, 'postgres');
    }
  );

  // Same in non-production environments — PostgresStorageAdapter is the only supported adapter.
  await withTempEnv(
    {
      NODE_ENV: 'development',
      STORAGE_DRIVER: undefined,
      CODELAND_TARGET_DB: undefined,
      SQL_DB_NAME: 'cloud_sql_development_database',
      SQL_HOST: '/app/cloudsql/test',
      SQL_USER: EXPECTED_RUNTIME_DB_USER,
      SQL_PASSWORD: 'placeholder-test-value',
    },
    () => {
      assert.equal(resolveTargetDatabase(), PRODUCTION_DATABASE_NAME);
      assert.equal(resolveStorageDriver(), 'postgres');
      assert.ok(getStorage() instanceof PostgresStorageAdapter);
    }
  );

  // Reject any non-postgres driver override in every environment
  for (const envMode of ['production', 'development', 'test']) {
    for (const driver of ['json', 'sqlite', 'memory', 'file']) {
      await withTempEnv({ NODE_ENV: envMode, STORAGE_DRIVER: driver }, () => {
        assert.throws(() => resolveStorageDriver(), /Only "postgres".*supported/);
      });
    }
  }

  // Reject CODELAND_TARGET_DB pointing to dev DB or any unverified DB
  await withTempEnv(
    {
      NODE_ENV: 'production',
      STORAGE_DRIVER: 'postgres',
      CODELAND_TARGET_DB: 'cloud_sql_development_database',
      SQL_HOST: '127.0.0.1',
      SQL_USER: EXPECTED_RUNTIME_DB_USER,
      SQL_PASSWORD: 'secret',
    },
    () => {
      assert.throws(() => createStorageAdapter(), /Production database mismatch/);
    }
  );

  await withTempEnv(
    {
      NODE_ENV: 'production',
      STORAGE_DRIVER: 'postgres',
      CODELAND_TARGET_DB: 'unrelated_temp_db',
      SQL_HOST: '127.0.0.1',
      SQL_USER: EXPECTED_RUNTIME_DB_USER,
      SQL_PASSWORD: 'secret',
    },
    () => {
      assert.throws(() => createStorageAdapter(), /Production database mismatch/);
    }
  );

  // Reject privileged/wrong runtime DB user
  await withTempEnv(
    {
      NODE_ENV: 'production',
      CODELAND_TARGET_DB: PRODUCTION_DATABASE_NAME,
      SQL_HOST: '127.0.0.1',
      SQL_USER: 'ai_studio_admin',
      SQL_PASSWORD: 'secret',
    },
    () => {
      assert.throws(() => createStorageAdapter(), /Runtime database user mismatch/);
    }
  );

  // Reject missing password
  await withTempEnv(
    {
      NODE_ENV: 'production',
      CODELAND_TARGET_DB: PRODUCTION_DATABASE_NAME,
      SQL_HOST: '127.0.0.1',
      SQL_USER: EXPECTED_RUNTIME_DB_USER,
      SQL_PASSWORD: '',
    },
    () => {
      assert.throws(() => createStorageAdapter(), /requires Cloud SQL environment variables: SQL_PASSWORD/);
    }
  );

  // Pool max connections must be <= 5 for Starter Tier capacity
  const pool = createPool();
  assert.equal(pool.options.max, 5);

  // Verify fail-fast startup when PostgreSQL is unreachable (zero fallback)
  const unreachableRun = spawnSync(process.execPath, ['--import', 'tsx', 'server.ts'], {
    cwd: path.resolve(__dirname, '..', '..'),
    env: {
      ...process.env,
      NODE_ENV: 'production',
      CODELAND_TARGET_DB: PRODUCTION_DATABASE_NAME,
      SQL_HOST: '127.0.0.1',
      SQL_PORT: '59999',
      SQL_USER: EXPECTED_RUNTIME_DB_USER,
      SQL_PASSWORD: 'secret',
      SQL_SSL: 'false',
    },
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.notEqual(unreachableRun.status, 0, 'Expected node server.ts to exit non-zero on DB failure');
  const combinedOutput = `${unreachableRun.stdout || ''}\n${unreachableRun.stderr || ''}`;
  assert.match(combinedOutput, /Database operation failed|ECONNREFUSED/);

  // Verify fail-fast startup when SQL_USER is wrong/privileged
  const wrongUserRun = spawnSync(process.execPath, ['--import', 'tsx', 'server.ts'], {
    cwd: path.resolve(__dirname, '..', '..'),
    env: {
      ...process.env,
      NODE_ENV: 'production',
      CODELAND_TARGET_DB: PRODUCTION_DATABASE_NAME,
      SQL_HOST: '127.0.0.1',
      SQL_USER: 'ai_studio_admin',
      SQL_PASSWORD: 'secret',
    },
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.notEqual(wrongUserRun.status, 0, 'Expected node server.ts to exit non-zero on wrong SQL_USER');
  const wrongUserOut = `${wrongUserRun.stdout || ''}\n${wrongUserRun.stderr || ''}`;
  assert.match(wrongUserOut, /Runtime database user mismatch/);

  console.log('[verify]   PASS: All PostgreSQL-only guards, pool cap (5), and fail-fast startup checks verified.');
}

async function verifyAdditiveMigrationSql(): Promise<void> {
  console.log('[verify] 2/3 Auditing additive PostgreSQL migration SQL...');
  const sqlPath = path.resolve(__dirname, '..', 'migrations', '0001_additive_production_upgrade.sql');
  const sqlText = fs.readFileSync(sqlPath, 'utf8');
  assertSqlIsStrictlyAdditive(sqlText);

  const adminSessionsMigrationPath = path.resolve(
    __dirname,
    '..',
    'migrations',
    '0002_admin_session_revocations.sql'
  );
  const adminSessionsSql = fs.readFileSync(adminSessionsMigrationPath, 'utf8');
  assertSqlIsStrictlyAdditive(adminSessionsSql);
  for (const token of [
    'CREATE TABLE IF NOT EXISTS admin_session_revocations',
    'jti text PRIMARY KEY',
    'expires_at timestamptz NOT NULL',
    'CREATE INDEX IF NOT EXISTS admin_session_revocations_expires_at_idx',
    'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE admin_session_revocations TO ai_studio_app_user',
  ]) {
    assert.ok(adminSessionsSql.includes(token), `Missing admin-session migration token: ${token}`);
  }

  const expectedTokens = [
    'CREATE TABLE IF NOT EXISTS app_config',
    'CREATE TABLE IF NOT EXISTS users',
    'CREATE TABLE IF NOT EXISTS auth_tokens',
    'CREATE TABLE IF NOT EXISTS payment_orders',
    'ALTER TABLE app_config ADD COLUMN IF NOT EXISTS unit_guidebooks jsonb',
    'ALTER TABLE levels ADD COLUMN IF NOT EXISTS learning_meta jsonb',
    'ALTER TABLE users ADD COLUMN IF NOT EXISTS learning_state jsonb',
    'CREATE INDEX IF NOT EXISTS users_email_lower_idx',
  ];
  for (const token of expectedTokens) {
    assert.ok(sqlText.includes(token), `Missing expected migration DDL token: ${token}`);
  }
  console.log('[verify]   PASS: Core schema migration and admin-session revocation migration are strictly additive.');
}

async function verifyReadOnlyLiveProductionConnection(): Promise<void> {
  console.log('[verify] 3/3 Verifying read-only connection & endpoints against cloud_sql_production_database...');

  const instance = await startHttpServer();
  try {
    const health = await requestJson<{
      ok: boolean;
      storageDriver: string;
      database: string;
      schemaVerified: boolean;
      schemaVersion: number;
      stats: {
        regionsCount: number;
        levelsCount: number;
        questionsCount: number;
        dailyTipsCount: number;
        usersCount: number;
      };
    }>(`${instance.baseUrl}/api/v1/health`);

    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);
    assert.equal(health.data.storageDriver, 'postgres');
    assert.equal(health.data.database, PRODUCTION_DATABASE_NAME);
    assert.equal(health.data.schemaVerified, true);
    assert.equal(health.data.schemaVersion, 5);
    assert.ok(health.data.stats.regionsCount >= 6);
    assert.ok(health.data.stats.levelsCount >= 24);
    assert.ok(health.data.stats.questionsCount >= 120);
    assert.ok(health.data.stats.dailyTipsCount >= 8);
    assert.ok(health.data.stats.usersCount >= 1, 'Expected existing migrated user in production DB');

    const configRes = await requestJson<{ schemaVersion: number }>(`${instance.baseUrl}/api/v1/config`);
    assert.equal(configRes.status, 200);
    assert.equal(configRes.data.schemaVersion, 5);

    const curriculumRes = await requestJson<{ schemaVersion: number; regions: unknown[] }>(
      `${instance.baseUrl}/api/v1/curriculum`
    );
    assert.equal(curriculumRes.status, 200);
    assert.equal(curriculumRes.data.schemaVersion, 5);
    assert.ok(curriculumRes.data.regions.length >= 6);

    console.log(
      '[verify]   PASS: Live production health & Schema v5 verified (read-only):',
      JSON.stringify({
        database: health.data.database,
        storageDriver: health.data.storageDriver,
        schemaVerified: health.data.schemaVerified,
        schemaVersion: health.data.schemaVersion,
        stats: health.data.stats,
      })
    );
  } finally {
    await closeHttpServer(instance.server);
    const pool = createPool();
    await pool.end().catch(() => undefined);
  }
}

async function main() {
  const skipLive = process.argv.includes('--guards-only');

  await verifyEnvironmentGuardsAndNoFallback();
  await verifyAdditiveMigrationSql();

  if (!skipLive) {
    await verifyReadOnlyLiveProductionConnection();
  }

  console.log('[verify] ALL PRODUCTION PERSISTENCE CHECKS PASSED.');
}

const isDirectExecution =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  main().catch((err) => {
    console.error('[verify] FAILED:', err);
    process.exit(1);
  });
}
