import assert from 'node:assert/strict';
import type http from 'node:http';
import dotenv from 'dotenv';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { SQL } from 'drizzle-orm';
import { createPool, db } from '../../src/db/index.ts';
import {
  appConfig,
  authTokens,
  levels,
  quizQuestions,
  regions,
  userBadges,
  userCompletedLevels,
  userDailyChallenges,
  userUnlockedRegions,
  users,
} from '../../src/db/schema.ts';
import { createServer } from '../../server.ts';
import {
  createAuthTokenRecord,
  createDefaultUser,
  hashPassword,
  isAuthTokenExpired,
} from '../db.ts';
import { createInitialDatabase } from '../seedData.ts';
import { PostgresStorageAdapter } from '../storage/PostgresStorageAdapter.ts';

dotenv.config();

interface AuthTokenRow {
  token: string;
  userId: string;
  createdAt: Date;
  expiresAt: Date;
}

interface UserRow {
  userId: string;
  deviceId: string;
  email: string | null;
  passwordHash: string | null;
  displayName: string;
  xp: number;
  streakDays: number;
  bestStreakDays: number;
  lastActiveDateTehran: string | null;
  levelsCompletedSinceInterstitial: number;
  shareCount: number;
  adFree: boolean;
  premiumRegionsUnlocked: boolean;
  settings: ReturnType<typeof createDefaultUser>['settings'];
  learningState: ReturnType<typeof createDefaultUser>['learningState'] | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * In-process PostgreSQL transaction-semantics Drizzle test client for
 * PostgresStorageAdapter auth & concurrency verification without mutating
 * cloud_sql_production_database or cloud_sql_development_database.
 */
function createTransactionalAuthDbHarness() {
  const dialect = new PgDialect();
  const initial = createInitialDatabase();
  let committedTokens = new Map<string, AuthTokenRow>();
  const committedUsers = new Map<string, UserRow>();

  let failNextTokenInsert = false;
  let delayBeforeTokenInsertMs = 0;
  let holdLockDuringDelete: Promise<void> | null = null;
  let transactionQueue: Promise<unknown> = Promise.resolve();

  function cloneTokenMap(src: Map<string, AuthTokenRow>): Map<string, AuthTokenRow> {
    const out = new Map<string, AuthTokenRow>();
    for (const [k, v] of src.entries()) {
      out.set(k, {
        token: v.token,
        userId: v.userId,
        createdAt: new Date(v.createdAt.getTime()),
        expiresAt: new Date(v.expiresAt.getTime()),
      });
    }
    return out;
  }

  function evaluateAuthTokenWhere(
    row: AuthTokenRow,
    whereSql: SQL | undefined
  ): boolean {
    if (!whereSql) return true;
    const { sql: querySql, params } = dialect.sqlToQuery(whereSql);
    if (querySql === '"auth_tokens"."token" = $1') {
      return row.token === String(params[0]);
    }
    if (querySql === '"auth_tokens"."expires_at" <= $1') {
      const cutoff = new Date(String(params[0])).getTime();
      const rowExp = row.expiresAt instanceof Date ? row.expiresAt.getTime() : NaN;
      return Number.isFinite(rowExp) && rowExp <= cutoff;
    }
    if (
      querySql ===
      '("auth_tokens"."token" = $1 and "auth_tokens"."user_id" = $2 and "auth_tokens"."expires_at" > $3)'
    ) {
      const tok = String(params[0]);
      const uid = String(params[1]);
      const nowMs = new Date(String(params[2])).getTime();
      const rowExp = row.expiresAt instanceof Date ? row.expiresAt.getTime() : NaN;
      return row.token === tok && row.userId === uid && Number.isFinite(rowExp) && rowExp > nowMs;
    }
    throw new Error(`Unexpected SQL predicate in auth_tokens query: ${querySql}`);
  }

  function buildExecutor(tokenStore: Map<string, AuthTokenRow>, inTransaction: boolean) {
    return {
      select() {
        return {
          from(table: unknown) {
            if (table === appConfig) {
              return {
                where() {
                  return {
                    limit: async () => [{ id: 1, ...initial.config, updatedAt: new Date() }],
                  };
                },
              };
            }
            if (table === levels) {
              return {
                orderBy: async () => [],
              };
            }
            if (
              table === userCompletedLevels ||
              table === userUnlockedRegions ||
              table === userBadges ||
              table === userDailyChallenges ||
              table === quizQuestions
            ) {
              return {
                where() {
                  return {
                    orderBy: async () => [],
                  };
                },
              };
            }
            if (table === users) {
              return {
                where(whereSql?: SQL) {
                  const { sql: qSql, params } = whereSql
                    ? dialect.sqlToQuery(whereSql)
                    : { sql: '', params: [] };
                  const all = Array.from(committedUsers.values());
                  const matched = all.filter((u) => {
                    if (qSql.includes('"users"."user_id" = $1')) return u.userId === String(params[0]);
                    if (qSql.includes('"users"."device_id" = $1')) return u.deviceId === String(params[0]);
                    if (qSql.includes('lower(trim(')) {
                      return (u.email || '').trim().toLowerCase() === String(params[0]).toLowerCase();
                    }
                    return true;
                  });
                  return {
                    limit: async (n: number) => matched.slice(0, n),
                  };
                },
              };
            }
            if (table === authTokens) {
              return {
                where(whereSql?: SQL) {
                  return {
                    limit: async (n: number) =>
                      Array.from(tokenStore.values())
                        .filter((r) => evaluateAuthTokenWhere(r, whereSql))
                        .slice(0, n),
                  };
                },
              };
            }
            throw new Error('Unexpected select table in auth harness');
          },
        };
      },

      delete(table: unknown) {
        if (table !== authTokens) {
          throw new Error('Unexpected delete table in auth harness');
        }
        return {
          where(whereSql?: SQL) {
            const executeDelete = async () => {
              if (inTransaction && holdLockDuringDelete) {
                await holdLockDuringDelete;
              }
              const deleted: Array<{ token: string }> = [];
              for (const [k, r] of tokenStore.entries()) {
                if (evaluateAuthTokenWhere(r, whereSql)) {
                  tokenStore.delete(k);
                  deleted.push({ token: r.token });
                }
              }
              return deleted;
            };
            return {
              returning: async () => await executeDelete(),
              then: (
                onFulfilled?: ((value: Array<{ token: string }>) => unknown) | null,
                onRejected?: ((reason: unknown) => unknown) | null
              ) => executeDelete().then(onFulfilled, onRejected),
            };
          },
        };
      },

      insert(table: unknown) {
        if (table === users) {
          return {
            values(row: UserRow) {
              return {
                onConflictDoUpdate: async () => {
                  committedUsers.set(row.userId, row);
                },
              };
            },
          };
        }
        if (table === userUnlockedRegions || table === userCompletedLevels || table === userBadges || table === userDailyChallenges) {
          return {
            values() {
              return {
                onConflictDoNothing: async () => undefined,
              };
            },
          };
        }
        if (table === authTokens) {
          return {
            values(row: AuthTokenRow) {
              const executeInsert = async () => {
                if (delayBeforeTokenInsertMs > 0) {
                  await new Promise((r) => setTimeout(r, delayBeforeTokenInsertMs));
                }
                if (failNextTokenInsert) {
                  failNextTokenInsert = false;
                  throw new Error('Simulated PostgreSQL INSERT failure (23505 / connection drop)');
                }
                tokenStore.set(row.token, {
                  token: row.token,
                  userId: row.userId,
                  createdAt: new Date(row.createdAt.getTime()),
                  expiresAt: new Date(row.expiresAt.getTime()),
                });
              };
              return {
                onConflictDoUpdate: async () => await executeInsert(),
                then: (
                  onFulfilled?: ((value: void) => unknown) | null,
                  onRejected?: ((reason: unknown) => unknown) | null
                ) => executeInsert().then(onFulfilled, onRejected),
              };
            },
          };
        }
        throw new Error('Unexpected insert table in auth harness');
      },

      async transaction<T>(fn: (tx: unknown) => Promise<T>): Promise<T> {
        // Serialize conflicting auth_tokens write transactions like PostgreSQL row locking
        const run = transactionQueue.then(async () => {
          const snapshot = cloneTokenMap(committedTokens);
          const tx = buildExecutor(snapshot, true);
          const result = await fn(tx);
          // Commit only if fn resolves without throwing
          committedTokens = snapshot;
          return result;
        });
        transactionQueue = run.catch(() => undefined);
        return await run;
      },
    };
  }

  const rootExecutor = {
    select: () => buildExecutor(committedTokens, false).select(),
    delete: (table: unknown) => buildExecutor(committedTokens, false).delete(table),
    insert: (table: unknown) => buildExecutor(committedTokens, false).insert(table),
    transaction: <T>(fn: (tx: unknown) => Promise<T>) =>
      buildExecutor(committedTokens, false).transaction(fn),
  };

  return {
    dbClient: rootExecutor as unknown as typeof db,
    seedUser(user: ReturnType<typeof createDefaultUser>) {
      committedUsers.set(user.userId, {
        userId: user.userId,
        deviceId: user.deviceId,
        email: user.email ?? null,
        passwordHash: user.passwordHash ?? null,
        displayName: user.displayName,
        xp: user.xp,
        streakDays: user.streakDays,
        bestStreakDays: user.bestStreakDays,
        lastActiveDateTehran: user.lastActiveDateTehran,
        levelsCompletedSinceInterstitial: user.levelsCompletedSinceInterstitial,
        shareCount: user.shareCount,
        adFree: user.entitlements.adFree,
        premiumRegionsUnlocked: user.entitlements.premiumRegionsUnlocked,
        settings: user.settings,
        learningState: user.learningState ?? null,
        createdAt: new Date(user.createdAt),
        updatedAt: new Date(user.updatedAt),
      });
    },
    seedRawToken(row: AuthTokenRow) {
      committedTokens.set(row.token, row);
    },
    getTokensSnapshot() {
      return cloneTokenMap(committedTokens);
    },
    setFailNextTokenInsert(flag: boolean) {
      failNextTokenInsert = flag;
    },
    setDelayBeforeTokenInsertMs(ms: number) {
      delayBeforeTokenInsertMs = ms;
    },
    setHoldLockDuringDelete(p: Promise<void> | null) {
      holdLockDuringDelete = p;
    },
  };
}

class TestablePostgresAdapter extends PostgresStorageAdapter {
  constructor(dbClient: typeof db) {
    super(dbClient);
  }
  override async verifyConnection() {
    return {
      driver: 'postgres' as const,
      databaseName: 'cloud_sql_production_database',
      currentUser: 'ai_studio_app_user',
      host: 'transactional-test-harness',
      schemaVerified: true,
      schemaVersion: 5,
    };
  }
}

async function startTestHttpServer(adapter: PostgresStorageAdapter): Promise<{
  server: http.Server;
  baseUrl: string;
}> {
  const { app } = await createServer({
    skipFrontendMiddleware: true,
    postgresAdapter: adapter,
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

async function closeServer(server: http.Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
}

async function testExpirationValidationUnit() {
  console.log('[auth-test] 1/6 Checking expiration validation & 30-day session policy...');
  const fixedNow = Date.UTC(2026, 11, 4, 12, 0, 0);

  // Valid future timestamp
  assert.equal(isAuthTokenExpired(new Date(fixedNow + 1000).toISOString(), fixedNow), false);

  // Exact boundary (expiring AT current time) -> MUST be rejected
  assert.equal(isAuthTokenExpired(new Date(fixedNow).toISOString(), fixedNow), true);

  // Past timestamp (expiring BEFORE current time) -> MUST be rejected
  assert.equal(isAuthTokenExpired(new Date(fixedNow - 1).toISOString(), fixedNow), true);

  // Invalid/unparseable timestamps -> MUST be rejected
  for (const invalid of ['', '   ', 'not-a-date', 'NaN', '2026-99-99', null, undefined, 12345]) {
    assert.equal(
      isAuthTokenExpired(invalid, fixedNow),
      true,
      `Expected invalid expiresAt=${String(invalid)} to be rejected as expired`
    );
  }

  // 30-day session policy preserved
  const rec = createAuthTokenRecord('usr_policy_check');
  const durationMs = Date.parse(rec.expiresAt) - Date.parse(rec.createdAt);
  assert.equal(durationMs, 30 * 24 * 60 * 60 * 1000);
  console.log('[auth-test]   PASS');
}

async function testSuccessfulRefreshAndLogout() {
  console.log('[auth-test] 2/6 Checking successful refresh, old token revocation & logout...');
  const harness = createTransactionalAuthDbHarness();
  const user = createDefaultUser('dev_refresh_1', 'تست رفرش', {
    email: 'refresh1@example.com',
    passwordHash: hashPassword('StrongPass#123'),
  });
  harness.seedUser(user);

  const adapter = new TestablePostgresAdapter(harness.dbClient);
  const { server, baseUrl } = await startTestHttpServer(adapter);

  try {
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'refresh1@example.com', password: 'StrongPass#123' }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = (await loginRes.json()) as {
      token: string;
      tokenType: string;
      expiresAt: string;
    };
    assert.ok(loginBody.token.startsWith('cl_'));
    assert.equal(loginBody.tokenType, 'Bearer');

    // Refresh via POST /api/v1/auth/refresh
    const refreshRes = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    assert.equal(refreshRes.status, 200);
    const refreshBody = (await refreshRes.json()) as {
      token: string;
      tokenType: string;
      expiresAt: string;
    };
    assert.ok(refreshBody.token.startsWith('cl_'));
    assert.notEqual(refreshBody.token, loginBody.token);
    assert.equal(refreshBody.tokenType, 'Bearer');

    // Old token must fail on /auth/me and /auth/refresh
    const oldMe = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    assert.equal(oldMe.status, 401);

    const oldRefresh = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    assert.equal(oldRefresh.status, 401);

    // New token works on /auth/me
    const newMe = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${refreshBody.token}` },
    });
    assert.equal(newMe.status, 200);

    // Logout revokes new token cleanly
    const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${refreshBody.token}` },
    });
    assert.equal(logoutRes.status, 200);

    const postLogoutMe = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${refreshBody.token}` },
    });
    assert.equal(postLogoutMe.status, 401);
  } finally {
    await closeServer(server);
  }
  console.log('[auth-test]   PASS');
}

async function testExpiredAndInvalidTokensAndWrongUser() {
  console.log('[auth-test] 3/6 Checking expired tokens, invalid timestamps & wrong-user guard...');
  const harness = createTransactionalAuthDbHarness();
  const userA = createDefaultUser('dev_a', 'کاربر الف', {
    email: 'usera@example.com',
    passwordHash: hashPassword('StrongPass#A'),
  });
  const userB = createDefaultUser('dev_b', 'کاربر ب', {
    email: 'userb@example.com',
    passwordHash: hashPassword('StrongPass#B'),
  });
  harness.seedUser(userA);
  harness.seedUser(userB);

  const expiredTok = 'cl_expired_0001';
  const invalidExpTok = 'cl_invalid_exp_0002';
  const validUserATok = 'cl_valid_user_a_0003';

  harness.seedRawToken({
    token: expiredTok,
    userId: userA.userId,
    createdAt: new Date(Date.now() - 40 * 86_400_000),
    expiresAt: new Date(Date.now() - 1000),
  });
  harness.seedRawToken({
    token: invalidExpTok,
    userId: userA.userId,
    createdAt: new Date(),
    expiresAt: new Date('invalid-date'),
  });
  harness.seedRawToken({
    token: validUserATok,
    userId: userA.userId,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 86_400_000),
  });

  const adapter = new TestablePostgresAdapter(harness.dbClient);

  // Direct rotateAuthToken rejects expired token, invalid-date token, and wrong userId
  const resExpired = await adapter.rotateAuthToken(
    expiredTok,
    userA.userId,
    createAuthTokenRecord(userA.userId)
  );
  assert.equal(resExpired, null);

  const resInvalid = await adapter.rotateAuthToken(
    invalidExpTok,
    userA.userId,
    createAuthTokenRecord(userA.userId)
  );
  assert.equal(resInvalid, null);

  const resWrongUser = await adapter.rotateAuthToken(
    validUserATok,
    userB.userId,
    createAuthTokenRecord(userB.userId)
  );
  assert.equal(resWrongUser, null);
  assert.ok(harness.getTokensSnapshot().has(validUserATok), 'User A token must remain intact');

  // HTTP /auth/refresh rejects expired and invalid-timestamp tokens with 401 and deletes them
  const { server, baseUrl } = await startTestHttpServer(adapter);
  try {
    const httpExpired = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${expiredTok}` },
    });
    assert.equal(httpExpired.status, 401);
    assert.equal(harness.getTokensSnapshot().has(expiredTok), false);

    const httpInvalid = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${invalidExpTok}` },
    });
    assert.equal(httpInvalid.status, 401);
    assert.equal(harness.getTokensSnapshot().has(invalidExpTok), false);
  } finally {
    await closeServer(server);
  }
  console.log('[auth-test]   PASS');
}

async function testConcurrentRefreshAttempts() {
  console.log('[auth-test] 4/6 Checking concurrent refresh attempts race protection...');
  const harness = createTransactionalAuthDbHarness();
  const user = createDefaultUser('dev_conc', 'کاربر همزمان', {
    email: 'conc@example.com',
    passwordHash: hashPassword('StrongPass#Conc'),
  });
  harness.seedUser(user);

  const initialToken = createAuthTokenRecord(user.userId);
  harness.seedRawToken({
    token: initialToken.token,
    userId: initialToken.userId,
    createdAt: new Date(initialToken.createdAt),
    expiresAt: new Date(initialToken.expiresAt),
  });

  const adapter = new TestablePostgresAdapter(harness.dbClient);
  const { server, baseUrl } = await startTestHttpServer(adapter);

  try {
    // Hold insert slightly inside tx so two concurrent HTTP /refresh calls both pass resolveUserFromBearer
    harness.setDelayBeforeTokenInsertMs(40);
    const [r1, r2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${initialToken.token}` },
      }),
      fetch(`${baseUrl}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${initialToken.token}` },
      }),
    ]);
    harness.setDelayBeforeTokenInsertMs(0);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [200, 401], 'Exactly one concurrent refresh may succeed');

    const winnerRes = r1.status === 200 ? r1 : r2;
    const winnerBody = (await winnerRes.json()) as { token: string };

    const stored = harness.getTokensSnapshot();
    assert.equal(stored.size, 1, 'Only one replacement token should exist in auth_tokens');
    assert.equal(stored.has(initialToken.token), false, 'Old token must be revoked');
    assert.equal(stored.has(winnerBody.token), true, 'Winner token must be stored');
  } finally {
    await closeServer(server);
  }
  console.log('[auth-test]   PASS');
}

async function testDatabaseFailureRollbackAndExpiredCleanup() {
  console.log('[auth-test] 5/6 Checking DB insert failure rollback & expired token cleanup on create...');
  const harness = createTransactionalAuthDbHarness();
  const user = createDefaultUser('dev_rb', 'کاربر رول‌بک', {
    email: 'rb@example.com',
    passwordHash: hashPassword('StrongPass#Rb'),
  });
  harness.seedUser(user);

  const oldToken = createAuthTokenRecord(user.userId);
  harness.seedRawToken({
    token: oldToken.token,
    userId: oldToken.userId,
    createdAt: new Date(oldToken.createdAt),
    expiresAt: new Date(oldToken.expiresAt),
  });

  const adapter = new TestablePostgresAdapter(harness.dbClient);

  // Force INSERT failure inside rotateAuthToken transaction after DELETE
  harness.setFailNextTokenInsert(true);
  const replacement = createAuthTokenRecord(user.userId);
  await assert.rejects(
    () => adapter.rotateAuthToken(oldToken.token, user.userId, replacement),
    /Database operation failed/
  );

  // Transaction rolled back: old token is preserved, replacement was not inserted
  const afterFailure = harness.getTokensSnapshot();
  assert.equal(afterFailure.has(oldToken.token), true, 'Old token must be preserved on rollback');
  assert.equal(afterFailure.has(replacement.token), false, 'Failed replacement must not exist');
  assert.equal(afterFailure.size, 1);

  // Now verify subsequent refresh works cleanly
  const rotated = await adapter.rotateAuthToken(oldToken.token, user.userId, replacement);
  assert.ok(rotated);
  assert.equal(rotated.token, replacement.token);

  // Verify createAuthToken cleans up expired tokens while keeping active tokens intact
  harness.seedRawToken({
    token: 'cl_stale_1',
    userId: user.userId,
    createdAt: new Date(Date.now() - 40 * 86_400_000),
    expiresAt: new Date(Date.now() - 5000),
  });
  harness.seedRawToken({
    token: 'cl_stale_exact_now',
    userId: user.userId,
    createdAt: new Date(Date.now() - 30 * 86_400_000),
    expiresAt: new Date(Date.now()),
  });

  const fresh = createAuthTokenRecord(user.userId);
  await adapter.createAuthToken(fresh);

  const afterCreate = harness.getTokensSnapshot();
  assert.equal(afterCreate.has('cl_stale_1'), false, 'Expired token should be pruned');
  assert.equal(afterCreate.has('cl_stale_exact_now'), false, 'Exact-now expired token should be pruned');
  assert.equal(afterCreate.has(replacement.token), true, 'Active token must be preserved');
  assert.equal(afterCreate.has(fresh.token), true, 'New token must be stored');
  console.log('[auth-test]   PASS');
}

async function testLiveProductionReadOnlyAuthGuards() {
  console.log('[auth-test] 6/6 Checking read-only auth endpoints against live cloud_sql_production_database...');
  const { app } = await createServer({ skipFrontendMiddleware: true });
  const server = await new Promise<http.Server>((resolve, reject) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
    srv.on('error', reject);
  });

  try {
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const healthRes = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as {
      database: string;
      schemaVersion: number;
      stats: { usersCount: number };
    };
    assert.equal(health.database, 'cloud_sql_production_database');
    assert.equal(health.schemaVersion, 5);
    assert.equal(health.stats.usersCount, 1);

    const noTokenRefresh = await fetch(`${baseUrl}/api/v1/auth/refresh`, { method: 'POST' });
    assert.equal(noTokenRefresh.status, 401);

    const bogusRefresh = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cl_nonexistent_token_check' },
    });
    assert.equal(bogusRefresh.status, 401);

    const bogusLogout = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cl_nonexistent_token_check' },
    });
    assert.equal(bogusLogout.status, 401);
  } finally {
    await closeServer(server);
    const pool = createPool();
    await pool.end().catch(() => undefined);
  }
  console.log('[auth-test]   PASS');
}

async function main() {
  await testExpirationValidationUnit();
  await testSuccessfulRefreshAndLogout();
  await testExpiredAndInvalidTokensAndWrongUser();
  await testConcurrentRefreshAttempts();
  await testDatabaseFailureRollbackAndExpiredCleanup();
  if (process.argv.includes('--skip-live')) {
    console.log('[auth-test] SKIP: live production DB checks disabled by --skip-live.');
    console.log('[auth-test] ALL ISOLATED BEARER TOKEN & ROTATION TESTS PASSED.');
  } else {
    await testLiveProductionReadOnlyAuthGuards();
    console.log('[auth-test] ALL BEARER TOKEN & ROTATION TESTS PASSED.');
  }
}

main().catch((err) => {
  console.error('[auth-test] FAILED:', err);
  process.exit(1);
});
