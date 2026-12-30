import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import type http from 'node:http';
import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { db } from '../../src/db/index.ts';
import {
  appConfig,
  adminSessionRevocations,
  authTokens,
  dailyChallenges,
  dailyTips,
  levels,
  paymentOrders,
  purchases,
  quizQuestions,
  regions,
  shares,
  userBadges,
  userCompletedLevels,
  userDailyChallenges,
  users,
  userUnlockedRegions,
} from '../../src/db/schema.ts';
import {
  createServer,
  type GoogleIdTokenVerifier,
  type ServerRateLimitOverrides,
} from '../../server.ts';
import { createDefaultUser, hashPassword } from '../db.ts';
import { createInitialDatabase } from '../seedData.ts';
import { PostgresStorageAdapter } from '../storage/PostgresStorageAdapter.ts';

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
  googleSubject: string | null;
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
 * Fully isolated in-memory Drizzle PostgreSQL harness for automated security tests.
 * Zero queries or mutations touch cloud_sql_production_database or cloud_sql_development_database.
 */
function createFullSecurityDbHarness() {
  const dialect = new PgDialect();
  const initial = createInitialDatabase();

  let configRow: typeof appConfig.$inferSelect = {
    id: 1,
    schemaVersion: initial.config.schemaVersion,
    instagramHandle: initial.config.instagramHandle,
    instagramUrl: initial.config.instagramUrl,
    packageName: initial.config.packageName,
    ads: structuredClone(initial.config.ads),
    iap: structuredClone(initial.config.iap),
    levelTitles: structuredClone(initial.config.levelTitles),
    badges: structuredClone(initial.config.badges),
    unitGuidebooks: structuredClone(initial.config.unitGuidebooks ?? null),
    updatedAt: new Date(),
  };

  const regionRows: Array<typeof regions.$inferSelect> = initial.regions.map((r) => ({
    ...r,
    requiredSku: r.requiredSku ?? null,
  }));

  const levelRows = new Map<string, typeof levels.$inferSelect>();
  const questionRows: Array<typeof quizQuestions.$inferSelect> = [];
  for (const lvl of initial.levels) {
    levelRows.set(lvl.id, {
      id: lvl.id,
      regionId: lvl.regionId,
      orderIndex: lvl.orderIndex,
      titleFa: lvl.titleFa,
      titleEn: lvl.titleEn,
      xpReward: lvl.xpReward,
      estimatedMinutes: lvl.estimatedMinutes,
      lesson: structuredClone(lvl.lesson),
      learningMeta: {
        contentVersion: lvl.contentVersion,
        isCapstone: lvl.isCapstone,
        difficulty: lvl.difficulty,
        unitNumber: lvl.unitNumber,
        unitTitleFa: lvl.unitTitleFa,
        nodeType: lvl.nodeType,
        prerequisiteLevelIds: lvl.prerequisiteLevelIds,
        whyLearnFa: lvl.whyLearnFa,
        unlocksNextFa: lvl.unlocksNextFa,
        interactiveExercises: lvl.interactiveExercises,
      },
    });
    lvl.questions.forEach((q, idx) => {
      questionRows.push({
        id: q.id,
        levelId: lvl.id,
        orderIndex: idx,
        questionFa: q.questionFa,
        questionEn: q.questionEn ?? null,
        optionsFa: [...q.optionsFa],
        optionsEn: q.optionsEn ? [...q.optionsEn] : null,
        correctIndex: q.correctIndex,
        explanationFa: q.explanationFa,
        hintFa: q.hintFa,
      });
    });
  }

  const tipRows: Array<typeof dailyTips.$inferSelect> = initial.dailyTips.map((t, idx) => ({
    ...t,
    orderIndex: idx,
  }));

  const challengeRows: Array<typeof dailyChallenges.$inferSelect> = initial.dailyChallenges.map(
    (c, idx) => ({
      ...c,
      orderIndex: idx,
    })
  );

  const userRows = new Map<string, UserRow>();
  const tokenRows = new Map<string, AuthTokenRow>();
  const adminRevocationRows = new Map<string, typeof adminSessionRevocations.$inferSelect>();
  let failNextUserUpsert = false;
  let failNextPaymentOrderUpdate = false;
  const completedLevelsRows: Array<{ userId: string; levelId: string; orderIndex: number; completedAt: Date }> = [];
  const unlockedRegionsRows: Array<{ userId: string; regionId: string; orderIndex: number; unlockedAt: Date }> = [];
  const badgeRows: Array<{ userId: string; badgeId: string; orderIndex: number; unlockedAt: Date }> = [];
  const dailyChallengeCompletionRows: Array<{ userId: string; tehranDate: string; completedAt: Date }> = [];
  const purchaseRows: Array<typeof purchases.$inferSelect> = [];
  const paymentOrderRows = new Map<string, typeof paymentOrders.$inferSelect>();
  const shareRows: Array<typeof shares.$inferSelect> = [];

  function evaluateAuthTokenWhere(row: AuthTokenRow, whereSql?: SQL): boolean {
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

  function makeQueryResult<T extends object>(rows: T[]) {
    return {
      where(whereSql?: SQL) {
        const { sql: qSql, params } = whereSql ? dialect.sqlToQuery(whereSql) : { sql: '', params: [] };
        const filtered = rows.filter((rawRow: T) => {
          const row = rawRow as Record<string, unknown>;
          if (qSql.includes('"regions"."id" = $1')) return row.id === params[0];
          if (qSql.includes('"levels"."region_id" = $1')) return row.regionId === params[0];
          if (qSql.includes('"levels"."id" = $1')) return row.id === params[0];
          if (qSql.includes('"quiz_questions"."level_id" in')) return params.includes(row.levelId);
          if (qSql.includes('"quiz_questions"."level_id" = $1')) return row.levelId === params[0];
          if (qSql.includes('"users"."user_id" = $1')) return row.userId === params[0];
          if (qSql.includes('"users"."device_id" = $1')) return row.deviceId === params[0];
          if (qSql.includes('"users"."google_subject" = $1')) return row.googleSubject === params[0];
          if (qSql.includes('lower(trim(')) {
            return String(row.email || '').trim().toLowerCase() === String(params[0]).toLowerCase();
          }
          if (qSql.includes('"user_id" in')) return params.includes(row.userId);
          if (qSql.includes('"purchases"."user_id" = $1')) return row.userId === params[0];
          if (qSql.includes('"payment_orders"."order_id" = $1')) return row.orderId === params[0];
          if (qSql.includes('"payment_orders"."authority" = $1')) return row.authority === params[0];
          if (qSql.includes('"payment_orders"."user_id" = $1')) return row.userId === params[0];
          if (qSql.includes('"admin_session_revocations".')) {
            const jtiMatch = qSql.match(/"admin_session_revocations"\."jti" = \$(\d+)/);
            if (jtiMatch && row.jti !== params[Number(jtiMatch[1]) - 1]) return false;
            const expiryMatch = qSql.match(/"admin_session_revocations"\."expires_at" > \$(\d+)/);
            if (expiryMatch) {
              const cutoff = new Date(String(params[Number(expiryMatch[1]) - 1])).getTime();
              const expiry = new Date(String(row.expiresAt)).getTime();
              if (!(Number.isFinite(expiry) && expiry > cutoff)) return false;
            }
          }
          if (qSql.includes('"shares"."user_id" = $1')) return row.userId === params[0];
          if (qSql.includes('"app_config"."id" = $1')) return row.id === params[0];
          return true;
        });
        return {
          limit: (n: number) => makeQueryResult(filtered.slice(0, n)),
          // The in-memory harness is sequential; this preserves Drizzle's query chain,
          // but does not simulate PostgreSQL row-lock concurrency.
          for: (_strength?: string) => makeQueryResult(filtered),
          orderBy: () => makeQueryResult(filtered),
          then: (
            onFulfilled?: ((v: T[]) => unknown) | null,
            onRejected?: ((r: unknown) => unknown) | null
          ) => Promise.resolve(filtered).then(onFulfilled, onRejected),
        };
      },
      orderBy: () => makeQueryResult(rows),
      limit: (n: number) => makeQueryResult(rows.slice(0, n)),
      // No-op row-lock compatibility for the isolated, sequential test harness.
      for: (_strength?: string) => makeQueryResult(rows),
      then: (
        onFulfilled?: ((v: T[]) => unknown) | null,
        onRejected?: ((r: unknown) => unknown) | null
      ) => Promise.resolve(rows).then(onFulfilled, onRejected),
    };
  }

  function buildExecutor() {
    return {
      select(projection?: Record<string, unknown>) {
        return {
          from(table: unknown) {
            if (table === appConfig) {
              const row: Array<Record<string, unknown>> =
                projection && 'schemaVersion' in projection
                  ? [{ schemaVersion: configRow.schemaVersion }]
                  : [{ ...configRow }];
              return makeQueryResult(row);
            }
            if (table === regions) {
              const rows: Array<Record<string, unknown>> = projection?.value
                ? [{ value: regionRows.length }]
                : [...regionRows].sort((a, b) => a.orderIndex - b.orderIndex);
              return makeQueryResult(rows);
            }
            if (table === levels) {
              const rows: Array<Record<string, unknown>> = projection?.value
                ? [{ value: levelRows.size }]
                : Array.from(levelRows.values()).sort((a, b) => a.orderIndex - b.orderIndex);
              return makeQueryResult(rows);
            }
            if (table === quizQuestions) {
              const rows: Array<Record<string, unknown>> = projection?.value
                ? [{ value: questionRows.length }]
                : [...questionRows];
              return makeQueryResult(rows);
            }
            if (table === dailyTips) {
              const rows: Array<Record<string, unknown>> = projection?.value
                ? [{ value: tipRows.length }]
                : [...tipRows].sort((a, b) => a.orderIndex - b.orderIndex);
              return makeQueryResult(rows);
            }
            if (table === dailyChallenges) {
              return makeQueryResult([...challengeRows].sort((a, b) => a.orderIndex - b.orderIndex));
            }
            if (table === users) {
              if (projection?.value) {
                return makeQueryResult([{ value: userRows.size }]);
              }
              return makeQueryResult(Array.from(userRows.values()));
            }
            if (table === userCompletedLevels) return makeQueryResult([...completedLevelsRows]);
            if (table === userUnlockedRegions) return makeQueryResult([...unlockedRegionsRows]);
            if (table === userBadges) return makeQueryResult([...badgeRows]);
            if (table === userDailyChallenges) return makeQueryResult([...dailyChallengeCompletionRows]);
            if (table === purchases) return makeQueryResult([...purchaseRows].reverse());
            if (table === paymentOrders) {
              return makeQueryResult(Array.from(paymentOrderRows.values()).reverse());
            }
            if (table === shares) return makeQueryResult([...shareRows].reverse());
            if (table === adminSessionRevocations) {
              return makeQueryResult(Array.from(adminRevocationRows.values()));
            }
            if (table === authTokens) {
              return {
                where(whereSql?: SQL) {
                  return {
                    limit: async (n: number) =>
                      Array.from(tokenRows.values())
                        .filter((r) => evaluateAuthTokenWhere(r, whereSql))
                        .slice(0, n),
                  };
                },
                then: (
                  onFulfilled?: ((v: AuthTokenRow[]) => unknown) | null,
                  onRejected?: ((r: unknown) => unknown) | null
                ) => Promise.resolve(Array.from(tokenRows.values())).then(onFulfilled, onRejected),
              };
            }
            throw new Error('Unexpected select table in security harness');
          },
        };
      },

      insert(table: unknown) {
        return {
          values(rawVal: Record<string, unknown> | Array<Record<string, unknown>>) {
            const list = Array.isArray(rawVal) ? rawVal : [rawVal];
            const execInsert = async () => {
              if (table === appConfig) {
                const row = list[0] as unknown as typeof appConfig.$inferSelect;
                configRow = { ...row };
                return;
              }
              if (table === levels) {
                for (const row of list) {
                  const lvl = row as unknown as typeof levels.$inferSelect;
                  levelRows.set(lvl.id, structuredClone(lvl));
                }
                return;
              }
              if (table === quizQuestions) {
                for (const row of list) {
                  questionRows.push(structuredClone(row as unknown as typeof quizQuestions.$inferSelect));
                }
                return;
              }
              if (table === dailyTips) {
                for (const row of list) {
                  tipRows.push(structuredClone(row as unknown as typeof dailyTips.$inferSelect));
                }
                return;
              }
              if (table === adminSessionRevocations) {
                for (const row of list) {
                  const revocation = row as unknown as typeof adminSessionRevocations.$inferSelect;
                  adminRevocationRows.set(revocation.jti, structuredClone(revocation));
                }
                return;
              }
              if (table === users) {
                if (failNextUserUpsert) {
                  failNextUserUpsert = false;
                  throw new Error('Simulated isolated harness user-upsert failure.');
                }
                for (const row of list) {
                  const u = row as unknown as UserRow;
                  userRows.set(u.userId, structuredClone(u));
                }
                return;
              }
              if (table === userCompletedLevels) {
                for (const row of list) {
                  const r = row as { userId: string; levelId: string; orderIndex: number };
                  if (!completedLevelsRows.some((x) => x.userId === r.userId && x.levelId === r.levelId)) {
                    completedLevelsRows.push({ ...r, completedAt: new Date() });
                  }
                }
                return;
              }
              if (table === userUnlockedRegions) {
                for (const row of list) {
                  const r = row as { userId: string; regionId: string; orderIndex: number };
                  if (!unlockedRegionsRows.some((x) => x.userId === r.userId && x.regionId === r.regionId)) {
                    unlockedRegionsRows.push({ ...r, unlockedAt: new Date() });
                  }
                }
                return;
              }
              if (table === userBadges) {
                for (const row of list) {
                  const r = row as { userId: string; badgeId: string; orderIndex: number };
                  if (!badgeRows.some((x) => x.userId === r.userId && x.badgeId === r.badgeId)) {
                    badgeRows.push({ ...r, unlockedAt: new Date() });
                  }
                }
                return;
              }
              if (table === userDailyChallenges) {
                for (const row of list) {
                  const r = row as { userId: string; tehranDate: string };
                  if (
                    !dailyChallengeCompletionRows.some(
                      (x) => x.userId === r.userId && x.tehranDate === r.tehranDate
                    )
                  ) {
                    dailyChallengeCompletionRows.push({ ...r, completedAt: new Date() });
                  }
                }
                return;
              }
              if (table === authTokens) {
                for (const row of list) {
                  const tok = row as unknown as AuthTokenRow;
                  tokenRows.set(tok.token, {
                    token: tok.token,
                    userId: tok.userId,
                    createdAt: new Date(tok.createdAt),
                    expiresAt: new Date(tok.expiresAt),
                  });
                }
                return;
              }
              if (table === purchases) {
                for (const row of list) {
                  const p = row as unknown as typeof purchases.$inferSelect;
                  if (!purchaseRows.some((x) => x.id === p.id)) {
                    purchaseRows.push(structuredClone(p));
                  }
                }
                return;
              }
              if (table === paymentOrders) {
                for (const row of list) {
                  const o = row as unknown as typeof paymentOrders.$inferSelect;
                  paymentOrderRows.set(o.orderId, structuredClone(o));
                }
                return;
              }
              if (table === shares) {
                for (const row of list) {
                  const s = row as unknown as typeof shares.$inferSelect;
                  if (!shareRows.some((x) => x.id === s.id)) {
                    shareRows.push(structuredClone(s));
                  }
                }
                return;
              }
            };
            return {
              onConflictDoUpdate: async () => await execInsert(),
              onConflictDoNothing: async () => await execInsert(),
              then: (
                onFulfilled?: ((v: void) => unknown) | null,
                onRejected?: ((r: unknown) => unknown) | null
              ) => execInsert().then(onFulfilled, onRejected),
            };
          },
        };
      },

      update(table: unknown) {
        return {
          set(fields: Record<string, unknown>) {
            return {
              where(whereSql?: SQL) {
                const execUpdate = async (): Promise<Array<Record<string, unknown>>> => {
                  const { sql: qSql, params } = whereSql ? dialect.sqlToQuery(whereSql) : { sql: '', params: [] };
                  if (table === levels && qSql.includes('"levels"."id" = $1')) {
                    const existing = levelRows.get(String(params[0]));
                    if (existing) {
                      const updated = { ...existing, ...fields };
                      levelRows.set(String(params[0]), updated);
                      return [updated];
                    }
                    return [];
                  }
                  if (table === users && qSql.includes('"users"."user_id" = $1')) {
                    const userId = String(params[0]);
                    const existing = userRows.get(userId);
                    if (!existing) return [];
                    const updated = { ...existing, ...fields };
                    userRows.set(userId, updated);
                    return [updated];
                  }
                  if (table === paymentOrders && qSql.includes('"payment_orders"."order_id" = $1')) {
                    if (failNextPaymentOrderUpdate) {
                      failNextPaymentOrderUpdate = false;
                      throw new Error('Simulated isolated harness payment-order update failure.');
                    }
                    const orderId = String(params[0]);
                    const existing = paymentOrderRows.get(orderId);
                    if (!existing) return [];
                    const checks: Array<[string, keyof typeof existing]> = [
                      ['order_id', 'orderId'],
                      ['user_id', 'userId'],
                      ['authority', 'authority'],
                      ['status', 'status'],
                    ];
                    for (const [column, property] of checks) {
                      if (column === 'status') {
                        const inMatch = qSql.match(/"payment_orders"\."status"\s+in\s*\(([^)]*)\)/i);
                        if (inMatch) {
                          const allowedStatuses = Array.from(inMatch[1].matchAll(/\$(\d+)/g))
                            .map((match) => String(params[Number(match[1]) - 1]));
                          if (!allowedStatuses.includes(String(existing[property]))) return [];
                          continue;
                        }
                      }
                      const match = qSql.match(new RegExp('"payment_orders"\."' + column + '" = \\$(\\d+)'));
                      if (match && String(existing[property]) !== String(params[Number(match[1]) - 1])) {
                        return [];
                      }
                    }
                    const updated = { ...existing, ...fields };
                    paymentOrderRows.set(orderId, updated);
                    return [updated];
                  }
                  return [];
                };
                return {
                  returning: async () => await execUpdate(),
                  then: (
                    onFulfilled?: ((v: Array<Record<string, unknown>>) => unknown) | null,
                    onRejected?: ((r: unknown) => unknown) | null
                  ) => execUpdate().then(onFulfilled, onRejected),
                };
              },
            };
          },
        };
      },

      delete(table: unknown) {
        return {
          where(whereSql?: SQL) {
            const execDelete = async () => {
              if (table === adminSessionRevocations) {
                const { sql: qSql, params } = whereSql ? dialect.sqlToQuery(whereSql) : { sql: '', params: [] };
                const match = qSql.match(/"admin_session_revocations"\."expires_at" <= \$(\d+)/);
                if (!match) throw new Error(`Unexpected admin-session delete predicate: ${qSql}`);
                const cutoff = new Date(String(params[Number(match[1]) - 1])).getTime();
                for (const [jti, row] of adminRevocationRows.entries()) {
                  if (new Date(row.expiresAt).getTime() <= cutoff) adminRevocationRows.delete(jti);
                }
                return [];
              }
              if (table === authTokens) {
                const deleted: Array<{ token: string }> = [];
                for (const [k, r] of tokenRows.entries()) {
                  if (evaluateAuthTokenWhere(r, whereSql)) {
                    tokenRows.delete(k);
                    deleted.push({ token: r.token });
                  }
                }
                return deleted;
              }
              if (table === levels) {
                const { params } = whereSql ? dialect.sqlToQuery(whereSql) : { params: [] };
                const id = String(params[0]);
                if (levelRows.has(id)) {
                  levelRows.delete(id);
                  return [{ id }];
                }
                return [];
              }
              if (table === quizQuestions) {
                const { params } = whereSql ? dialect.sqlToQuery(whereSql) : { params: [] };
                const lvlId = String(params[0]);
                for (let i = questionRows.length - 1; i >= 0; i -= 1) {
                  if (questionRows[i].levelId === lvlId) {
                    questionRows.splice(i, 1);
                  }
                }
                return [];
              }
              return [];
            };
            return {
              returning: async () => await execDelete(),
              then: (
                onFulfilled?: ((v: unknown) => unknown) | null,
                onRejected?: ((r: unknown) => unknown) | null
              ) => execDelete().then(onFulfilled, onRejected),
            };
          },
        };
      },

      async transaction<T>(fn: (tx: unknown) => Promise<T>): Promise<T> {
        const snapshot = {
          configRow: structuredClone(configRow),
          levelRows: new Map(Array.from(levelRows.entries()).map(([k, v]) => [k, structuredClone(v)])),
          questionRows: structuredClone(questionRows),
          tipRows: structuredClone(tipRows),
          userRows: new Map(Array.from(userRows.entries()).map(([k, v]) => [k, structuredClone(v)])),
          completedLevelsRows: structuredClone(completedLevelsRows),
          unlockedRegionsRows: structuredClone(unlockedRegionsRows),
          badgeRows: structuredClone(badgeRows),
          dailyChallengeCompletionRows: structuredClone(dailyChallengeCompletionRows),
          paymentOrderRows: new Map(Array.from(paymentOrderRows.entries()).map(([k, v]) => [k, structuredClone(v)])),
          adminRevocationRows: new Map(Array.from(adminRevocationRows.entries()).map(([k, v]) => [k, structuredClone(v)])),
        };
        try {
          return await fn(buildExecutor());
        } catch (error) {
          configRow = snapshot.configRow;
          for (const map of [levelRows, userRows, paymentOrderRows, adminRevocationRows]) map.clear();
          snapshot.levelRows.forEach((v, k) => levelRows.set(k, v));
          snapshot.userRows.forEach((v, k) => userRows.set(k, v));
          snapshot.paymentOrderRows.forEach((v, k) => paymentOrderRows.set(k, v));
          snapshot.adminRevocationRows.forEach((v, k) => adminRevocationRows.set(k, v));
          for (const arr of [questionRows, tipRows, completedLevelsRows, unlockedRegionsRows, badgeRows, dailyChallengeCompletionRows]) arr.splice(0, arr.length);
          questionRows.push(...snapshot.questionRows);
          tipRows.push(...snapshot.tipRows);
          completedLevelsRows.push(...snapshot.completedLevelsRows);
          unlockedRegionsRows.push(...snapshot.unlockedRegionsRows);
          badgeRows.push(...snapshot.badgeRows);
          dailyChallengeCompletionRows.push(...snapshot.dailyChallengeCompletionRows);
          throw error;
        }
      },
    };
  }

  return {
    dbClient: buildExecutor() as unknown as typeof db,
    seedUser(user: ReturnType<typeof createDefaultUser>) {
      userRows.set(user.userId, {
        userId: user.userId,
        deviceId: user.deviceId,
        email: user.email ?? null,
        googleSubject: user.googleSubject ?? null,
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
        settings: structuredClone(user.settings),
        learningState: user.learningState ? structuredClone(user.learningState) : null,
        createdAt: new Date(user.createdAt),
        updatedAt: new Date(user.updatedAt),
      });
      user.unlockedRegionIds.forEach((regionId, idx) => {
        unlockedRegionsRows.push({ userId: user.userId, regionId, orderIndex: idx, unlockedAt: new Date() });
      });
    },
    seedRawToken(row: AuthTokenRow) {
      tokenRows.set(row.token, row);
    },
    failNextUserWrite() {
      failNextUserUpsert = true;
    },
    failNextPaymentOrderUpdate() {
      failNextPaymentOrderUpdate = true;
    },
    isAdminSessionRevoked(jti: string) {
      const row = adminRevocationRows.get(jti);
      return Boolean(row && new Date(row.expiresAt).getTime() > Date.now());
    },
    snapshotAllState() {
      return JSON.stringify({
        configRow,
        levelsCount: levelRows.size,
        tipsCount: tipRows.length,
        users: Array.from(userRows.entries()),
        completedLevelsRows,
        unlockedRegionsRows,
        badgeRows,
        dailyChallengeCompletionRows,
        purchaseRows,
        paymentOrders: Array.from(paymentOrderRows.entries()),
        adminRevocations: Array.from(adminRevocationRows.entries()),
        shareRows,
      });
    },
    snapshotUsersOnly() {
      return JSON.stringify({
        users: Array.from(userRows.entries()),
        completedLevelsRows,
        unlockedRegionsRows,
        badgeRows,
        dailyChallengeCompletionRows,
        purchaseRows,
      });
    },
    getShares() {
      return [...shareRows];
    },
    setPaymentOrderCreatedAt(orderId: string, createdAt: Date) {
      const existing = paymentOrderRows.get(orderId);
      if (existing) {
        paymentOrderRows.set(orderId, { ...existing, createdAt });
      }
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
      host: 'isolated-security-harness',
      schemaVerified: true,
      schemaVersion: 5,
    };
  }
}

async function startServerWithEnv(
  adapter: PostgresStorageAdapter,
  envOverrides: Record<string, string | undefined>,
  serverOptions?: {
    gatewayFetch?: typeof fetch;
    googleIdTokenVerifier?: GoogleIdTokenVerifier;
    rateLimitOverrides?: ServerRateLimitOverrides;
  }
): Promise<{ server: http.Server; baseUrl: string; restoreEnv: () => void }> {
  const prevEnv: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(envOverrides)) {
    prevEnv[k] = process.env[k];
    if (v === undefined) {
      delete process.env[k];
    } else {
      process.env[k] = v;
    }
  }

  const { app } = await createServer({
    skipFrontendMiddleware: true,
    postgresAdapter: adapter,
    ...(serverOptions?.gatewayFetch ? { gatewayFetch: serverOptions.gatewayFetch } : {}),
    ...(serverOptions?.googleIdTokenVerifier
      ? { googleIdTokenVerifier: serverOptions.googleIdTokenVerifier }
      : {}),
    ...(serverOptions?.rateLimitOverrides
      ? { rateLimitOverrides: serverOptions.rateLimitOverrides }
      : {}),
  });

  const server = await new Promise<http.Server>((resolve, reject) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
    srv.on('error', reject);
  });
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');

  return {
    server,
    baseUrl: `http://127.0.0.1:${addr.port}`,
    restoreEnv: () => {
      for (const [k, v] of Object.entries(prevEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    },
  };
}

async function closeServer(server: http.Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
}

async function runSecuritySuite() {
  const harness = createFullSecurityDbHarness();

  const userA = createDefaultUser('sec_dev_a', 'کاربر تست الف', {
    email: 'seca@example.com',
    passwordHash: hashPassword('StrongPassA#123'),
  });
  const userB = createDefaultUser('sec_dev_b', 'کاربر تست ب', {
    email: 'secb@example.com',
    passwordHash: hashPassword('StrongPassB#123'),
  });
  harness.seedUser(userA);
  harness.seedUser(userB);

  const expiredToken = 'cl_sec_expired_token_1';
  const revokedToken = 'cl_sec_revoked_token_2';
  harness.seedRawToken({
    token: expiredToken,
    userId: userA.userId,
    createdAt: new Date(Date.now() - 40 * 86_400_000),
    expiresAt: new Date(Date.now() - 5000),
  });
  harness.seedRawToken({
    token: revokedToken,
    userId: userA.userId,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 86_400_000),
  });

  const adapter = new TestablePostgresAdapter(harness.dbClient);

  // Dedicated password account for isolated Google linking regression tests.
  const googleUser = createDefaultUser('sec_google_user', 'Google Owner', {
    email: 'google.owner@example.com',
    passwordHash: hashPassword('GoogleOwnerPass#123'),
  });

  googleUser.xp = 875;
  googleUser.streakDays = 14;
  googleUser.bestStreakDays = 21;
  googleUser.completedLevelIds = ['html_lvl_1', 'html_lvl_2'];
  googleUser.unlockedRegionIds = ['html_island', 'css_plains'];
  googleUser.settings = {
    ...googleUser.settings,
    dailyReminderEnabled: true,
    reminderHour: 20,
    reminderMinute: 30,
  };

  if (!googleUser.learningState) {
    throw new Error('Expected default learningState for Google test account.');
  }

  googleUser.learningState.hearts = 4;
  googleUser.learningState.dailyXpGoal = 100;
  googleUser.learningState.streakFreezes = 3;
  googleUser.learningState.completedExerciseIds = ['ex_google_1', 'ex_google_2'];
  googleUser.learningState.securityMeta = {
    ...googleUser.learningState.securityMeta,
    guestRecoveryBoundByClient: true,
    guestRecoveryHash: 'google_test_recovery_hash_keep',
    recoveryIssuedAt: '2026-06-01T10:00:00.000Z',
  };

  await adapter.saveUser(googleUser);

  // Mock only Google token verification. No external Google requests are made.
  const googleTokenClaims = new Map<
    string,
    {
      subject: string;
      email: string;
      emailVerified: boolean;
      displayName?: string;
    }
  >();

  const googleIdTokenVerifier: GoogleIdTokenVerifier = async (idToken, audience) => {
    if (audience !== 'test-google-web-client-id') {
      throw new Error('Unexpected Google test audience.');
    }

    const claims = googleTokenClaims.get(idToken);
    if (
      !claims ||
      !claims.subject ||
      !claims.email ||
      claims.emailVerified !== true
    ) {
      throw new Error('Invalid or unverified test Google identity.');
    }

    return {
      subject: claims.subject,
      email: claims.email.trim().toLowerCase(),
      ...(claims.displayName ? { displayName: claims.displayName } : {}),
    };
  };

  googleTokenClaims.set('test_google_owner', {
    subject: 'google-subject-password-owner',
    email: 'google.owner@example.com',
    emailVerified: true,
    displayName: 'Google Owner',
  });

  googleTokenClaims.set('test_google_email_match_unlinked', {
    subject: 'google-subject-unlinked-email',
    email: 'seca@example.com',
    emailVerified: true,
  });

  googleTokenClaims.set('test_google_unverified', {
    subject: 'google-subject-unverified',
    email: 'google.owner@example.com',
    emailVerified: false,
  });

  googleTokenClaims.set('test_google_subject_collision', {
    subject: 'google-subject-password-owner',
    email: 'secb@example.com',
    emailVerified: true,
  });

  googleTokenClaims.set('test_google_different_subject', {
    subject: 'google-subject-different-owner',
    email: 'google.owner@example.com',
    emailVerified: true,
  });

  googleTokenClaims.set('test_google_owner_changed_email', {
    subject: 'google-subject-password-owner',
    email: 'google.owner.new@example.com',
    emailVerified: true,
  });

  const ADMIN_SECRET = 'codeland_test_admin_secret_998877';

  // Phase 1: Fail-closed admin behavior when CODELAND_ADMIN_API_KEY is unset
  {
    console.log('[sec-test] 1/13 Checking fail-closed admin protection & CORS without CODELAND_ADMIN_API_KEY...');
    const srv = await startServerWithEnv(adapter, {
      CODELAND_ADMIN_API_KEY: undefined,
      CODELAND_ADMIN_SESSION_SECRET: undefined,
      IAP_SANDBOX: 'true',
    });
    try {
      const before = harness.snapshotAllState();
      const resUsers = await fetch(`${srv.baseUrl}/api/v1/users`);
      assert.equal(resUsers.status, 401);

      const resPatch = await fetch(`${srv.baseUrl}/api/v1/config`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Key': 'any_key' },
        body: JSON.stringify({ instagramHandle: '@hacked' }),
      });
      assert.equal(resPatch.status, 401);

      const resLogin = await fetch(`${srv.baseUrl}/api/v1/admin/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminKey: 'any_key' }),
      });
      assert.equal(resLogin.status, 401);

      const resCorsEvil = await fetch(`${srv.baseUrl}/api/v1/config`, {
        headers: { Origin: 'https://evil.attacker.example' },
      });
      assert.equal(resCorsEvil.status, 200);
      assert.notEqual(resCorsEvil.headers.get('access-control-allow-origin'), '*');
      assert.equal(resCorsEvil.headers.get('access-control-allow-origin'), null);

      const resCorsPreflightEvil = await fetch(`${srv.baseUrl}/api/v1/iap/verify`, {
        method: 'OPTIONS',
        headers: { Origin: 'https://evil.attacker.example' },
      });
      assert.equal(resCorsPreflightEvil.status, 403);

      assert.equal(harness.snapshotAllState(), before, 'Fail-closed requests must cause zero mutations');
    } finally {
      srv.restoreEnv();
      await closeServer(srv.server);
    }
    console.log('[sec-test]   PASS');
  }

  // Phase 2: Main security matrix with CODELAND_ADMIN_API_KEY set
  const srv = await startServerWithEnv(
    adapter,
    {
      CODELAND_ADMIN_API_KEY: ADMIN_SECRET,
      CODELAND_GUEST_RECOVERY_POLICY: 'compatible',
      IAP_SANDBOX: 'true',
      GOOGLE_WEB_CLIENT_ID: 'test-google-web-client-id',
    },
    {
      googleIdTokenVerifier,
      rateLimitOverrides: { loginMax: 100 },
    }
  );

  try {
    // Obtain live tokens for userA & userB via /auth/login
    const loginA = await fetch(`${srv.baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'seca@example.com', password: 'StrongPassA#123' }),
    });
    assert.equal(loginA.status, 200);
    const tokenA = ((await loginA.json()) as { token: string }).token;

    const loginB = await fetch(`${srv.baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'secb@example.com', password: 'StrongPassB#123' }),
    });
    assert.equal(loginB.status, 200);
    const tokenB = ((await loginB.json()) as { token: string }).token;

    // Google authentication regression tests.
    console.log('[sec-test] Checking Google identity linking, login, conflicts, and data preservation...');
    {
      // Matching email alone must not recover or link an existing password account.
      const emailOnlyLogin = await fetch(`${srv.baseUrl}/api/v1/auth/google/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'test_google_email_match_unlinked' }),
      });
      assert.equal(emailOnlyLogin.status, 404);

      const userAAfterEmailOnlyAttempt = await adapter.getUserById(userA.userId);
      assert.equal(userAAfterEmailOnlyAttempt?.googleSubject, undefined);

      // Unverified Google email must be rejected.
      const unverifiedLogin = await fetch(`${srv.baseUrl}/api/v1/auth/google/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'test_google_unverified' }),
      });
      assert.equal(unverifiedLogin.status, 401);

      const missingBearerLink = await fetch(`${srv.baseUrl}/api/v1/auth/google/link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'test_google_owner' }),
      });
      assert.equal(missingBearerLink.status, 401);

      // Authenticate the existing password account before linking Google.
      const ownerPasswordLogin = await fetch(`${srv.baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'google.owner@example.com',
          password: 'GoogleOwnerPass#123',
        }),
      });
      assert.equal(ownerPasswordLogin.status, 200);

      const ownerToken = ((await ownerPasswordLogin.json()) as { token: string }).token;

      const linkResponse = await fetch(`${srv.baseUrl}/api/v1/auth/google/link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({ idToken: 'test_google_owner' }),
      });

      assert.equal(linkResponse.status, 200);
      const linkJson = (await linkResponse.json()) as {
        linked: boolean;
        token: string;
        user: {
          userId: string;
          email?: string;
          googleLinked: boolean;
          passwordHash?: unknown;
          googleSubject?: unknown;
          xp: number;
          streakDays: number;
          bestStreakDays: number;
          completedLevelIds: string[];
          unlockedRegionIds: string[];
          settings: typeof googleUser.settings;
          learningState?: {
            hearts?: number;
            dailyXpGoal?: number;
            streakFreezes?: number;
            completedExerciseIds?: string[];
            securityMeta?: unknown;
          };
        };
      };

      assert.equal(linkJson.linked, true);
      assert.ok(linkJson.token);
      assert.equal(linkJson.user.userId, googleUser.userId);
      assert.equal(linkJson.user.email, 'google.owner@example.com');
      assert.equal(linkJson.user.googleLinked, true);

      // Internal credentials and Google subject must never appear in API responses.
      assert.equal(linkJson.user.passwordHash, undefined);
      assert.equal(linkJson.user.googleSubject, undefined);
      assert.equal(linkJson.user.learningState?.securityMeta, undefined);

      // Existing account progress must remain unchanged.
      assert.equal(linkJson.user.xp, 875);
      assert.equal(linkJson.user.streakDays, 14);
      assert.equal(linkJson.user.bestStreakDays, 21);
      assert.deepEqual(linkJson.user.completedLevelIds, ['html_lvl_1', 'html_lvl_2']);
      assert.deepEqual(linkJson.user.unlockedRegionIds, ['html_island', 'css_plains']);
      assert.deepEqual(linkJson.user.settings, googleUser.settings);
      assert.equal(linkJson.user.learningState?.hearts, 4);
      assert.equal(linkJson.user.learningState?.dailyXpGoal, 100);
      assert.equal(linkJson.user.learningState?.streakFreezes, 3);
      assert.deepEqual(
        linkJson.user.learningState?.completedExerciseIds,
        ['ex_google_1', 'ex_google_2']
      );
      assert.equal(
        JSON.stringify(linkJson).includes('google-subject-password-owner'),
        false
      );

      // Verify the actual stored PostgreSQL-shaped profile.
      const storedGoogleUser = await adapter.getUserById(googleUser.userId);
      assert.equal(storedGoogleUser?.googleSubject, 'google-subject-password-owner');
      assert.equal(storedGoogleUser?.passwordHash, googleUser.passwordHash);
      assert.equal(storedGoogleUser?.xp, 875);
      assert.equal(storedGoogleUser?.streakDays, 14);
      assert.equal(storedGoogleUser?.bestStreakDays, 21);
      assert.deepEqual(storedGoogleUser?.completedLevelIds, ['html_lvl_1', 'html_lvl_2']);
      assert.deepEqual(storedGoogleUser?.unlockedRegionIds, ['html_island', 'css_plains']);
      assert.equal(
        storedGoogleUser?.learningState?.securityMeta?.guestRecoveryBoundByClient,
        true
      );
      assert.equal(
        storedGoogleUser?.learningState?.securityMeta?.guestRecoveryHash,
        'google_test_recovery_hash_keep'
      );

      // Password login must continue working after Google is linked.
      const passwordLoginAfterLink = await fetch(`${srv.baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'google.owner@example.com',
          password: 'GoogleOwnerPass#123',
        }),
      });
      assert.equal(passwordLoginAfterLink.status, 200);
      const passwordAfterJson = (await passwordLoginAfterLink.json()) as {
        user: { userId: string; googleLinked: boolean; passwordHash?: unknown; googleSubject?: unknown };
      };
      assert.equal(passwordAfterJson.user.userId, googleUser.userId);
      assert.equal(passwordAfterJson.user.googleLinked, true);
      assert.equal(passwordAfterJson.user.passwordHash, undefined);
      assert.equal(passwordAfterJson.user.googleSubject, undefined);

      // Subsequent Google login must identify the account by the dedicated subject column.
      const googleLogin = await fetch(`${srv.baseUrl}/api/v1/auth/google/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'test_google_owner' }),
      });
      assert.equal(googleLogin.status, 200);

      const googleLoginJson = (await googleLogin.json()) as {
        user: { userId: string; googleLinked: boolean; googleSubject?: unknown; passwordHash?: unknown };
      };
      assert.equal(googleLoginJson.user.userId, googleUser.userId);
      assert.equal(googleLoginJson.user.googleLinked, true);
      assert.equal(googleLoginJson.user.googleSubject, undefined);
      assert.equal(googleLoginJson.user.passwordHash, undefined);

      // A second CodeLand account cannot claim an already-owned Google subject.
      const subjectConflict = await fetch(`${srv.baseUrl}/api/v1/auth/google/link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenB}`,
        },
        body: JSON.stringify({ idToken: 'test_google_subject_collision' }),
      });
      assert.equal(subjectConflict.status, 409);

      const userBAfterConflict = await adapter.getUserById(userB.userId);
      assert.equal(userBAfterConflict?.googleSubject, undefined);

      // An already-linked CodeLand account cannot switch to another Google identity.
      const differentSubjectLink = await fetch(`${srv.baseUrl}/api/v1/auth/google/link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({ idToken: 'test_google_different_subject' }),
      });
      assert.equal(differentSubjectLink.status, 409);

      const ownerAfterConflict = await adapter.getUserById(googleUser.userId);
      assert.equal(ownerAfterConflict?.googleSubject, 'google-subject-password-owner');

      // A changed Google email does not change the stable subject-to-account mapping.
      const changedEmailLogin = await fetch(`${srv.baseUrl}/api/v1/auth/google/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'test_google_owner_changed_email' }),
      });
      assert.equal(changedEmailLogin.status, 200);

      const changedEmailJson = (await changedEmailLogin.json()) as {
        user: { userId: string; email?: string };
      };
      assert.equal(changedEmailJson.user.userId, googleUser.userId);
      assert.equal(changedEmailJson.user.email, 'google.owner@example.com');

      console.log('[sec-test]   PASS Google authentication regression tests');
    }

    // Logout revokedToken so it is genuinely revoked
    const logoutRevoked = await fetch(`${srv.baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${revokedToken}` },
    });
    assert.equal(logoutRevoked.status, 200);

    // 2. Missing Bearer token -> 401 on POST /api/v1/iap/verify with {} and all learner routes
    console.log('[sec-test] 2/13 Checking unauthenticated empty POST /api/v1/iap/verify -> 401 & learner guards...');
    {
      const before = harness.snapshotAllState();
      const emptyIap = await fetch(`${srv.baseUrl}/api/v1/iap/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      assert.equal(emptyIap.status, 401, 'Empty unauthenticated /iap/verify MUST return 401, never 404');

      const protectedLearnerCalls: Array<[string, RequestInit?]> = [
        [`${srv.baseUrl}/api/v1/users/${userA.userId}`],
        [
          `${srv.baseUrl}/api/v1/users/${userA.userId}/settings`,
          { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{"theme":"light"}' },
        ],
        [
          `${srv.baseUrl}/api/v1/progress/complete-level`,
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' },
        ],
        [
          `${srv.baseUrl}/api/v1/progress/daily-challenge`,
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' },
        ],
        [
          `${srv.baseUrl}/api/v1/payments/create`,
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' },
        ],
        [
          `${srv.baseUrl}/api/v1/learning/exercise-attempt`,
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' },
        ],
        [
          `${srv.baseUrl}/api/v1/learning/goals`,
          { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}' },
        ],
        [`${srv.baseUrl}/api/v1/learning/path?userId=${encodeURIComponent(userA.userId)}`],
        [`${srv.baseUrl}/api/v1/daily?userId=${encodeURIComponent(userA.userId)}`],
        [`${srv.baseUrl}/api/v1/learning/review-center?userId=${encodeURIComponent(userA.userId)}`],
        [
          `${srv.baseUrl}/api/v1/payments/create`,
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' },
        ],
        [
          `${srv.baseUrl}/api/v1/payments/verify`,
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' },
        ],
        [
          `${srv.baseUrl}/api/v1/share/track`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: userA.userId, cardType: 'tip', referenceId: 'tip_01' }),
          },
        ],
      ];
      for (const [url, init] of protectedLearnerCalls) {
        const res = await fetch(url, init);
        assert.equal(res.status, 401, `Expected 401 for unauthenticated ${url}`);
      }
      assert.equal(harness.snapshotAllState(), before);
      console.log('[sec-test]   PASS');
    }

    // 3. Invalid, expired, and revoked Bearer tokens -> 401
    console.log('[sec-test] 3/13 Checking invalid, expired & revoked Bearer tokens -> 401...');
    {
      const before = harness.snapshotAllState();
      for (const badToken of ['invalid_token_xyz', expiredToken, revokedToken]) {
        const resIap = await fetch(`${srv.baseUrl}/api/v1/iap/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${badToken}`,
          },
          body: JSON.stringify({
            userId: userA.userId,
            store: 'cafebazaar',
            sku: 'remove_ads',
            purchaseToken: 'bazaar_sandbox_000111',
          }),
        });
        assert.equal(resIap.status, 401);
      }
      assert.equal(harness.snapshotAllState(), before);
      console.log('[sec-test]   PASS');
    }

    // 4. Cross-user profile read & settings update -> 403 + zero mutations
    console.log('[sec-test] 4/13 Checking cross-user profile read & settings update -> 403...');
    {
      const before = harness.snapshotAllState();
      const readB = await fetch(`${srv.baseUrl}/api/v1/users/${userB.userId}`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(readB.status, 403);

      const patchB = await fetch(`${srv.baseUrl}/api/v1/users/${userB.userId}/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({ displayName: 'Hacked B', theme: 'light' }),
      });
      assert.equal(patchB.status, 403);
      assert.equal(harness.snapshotAllState(), before);
      console.log('[sec-test]   PASS');
    }

    // 5. Cross-user IAP verification -> 403 + zero mutations
    console.log('[sec-test] 5/13 Checking cross-user IAP verify -> 403...');
    {
      const before = harness.snapshotAllState();
      const crossIap = await fetch(`${srv.baseUrl}/api/v1/iap/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          userId: userB.userId,
          store: 'cafebazaar',
          sku: 'pro_monthly',
          purchaseToken: 'cross_user_token_123456',
        }),
      });
      assert.equal(crossIap.status, 403);

      // Also reject empty/malformed userId string
      const emptyUserIdIap = await fetch(`${srv.baseUrl}/api/v1/iap/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          userId: '',
          store: 'cafebazaar',
          sku: 'pro_monthly',
          purchaseToken: 'cross_user_token_123456',
        }),
      });
      assert.equal(emptyUserIdIap.status, 403);
      assert.equal(harness.snapshotAllState(), before);
      console.log('[sec-test]   PASS');
    }

    // 6. Cross-user daily challenge, share tracking & learning path -> 403 + zero mutations
    console.log('[sec-test] 6/13 Checking cross-user daily challenge, share tracking & path -> 403...');
    {
      const before = harness.snapshotAllState();
      const crossDaily = await fetch(`${srv.baseUrl}/api/v1/progress/daily-challenge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({ userId: userB.userId, selectedIndex: 0 }),
      });
      assert.equal(crossDaily.status, 403);

      const crossShare = await fetch(`${srv.baseUrl}/api/v1/share/track`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({ userId: userB.userId, cardType: 'tip', referenceId: 'tip_01' }),
      });
      assert.equal(crossShare.status, 403);

      const crossPath = await fetch(
        `${srv.baseUrl}/api/v1/learning/path?userId=${encodeURIComponent(userB.userId)}`,
        { headers: { Authorization: `Bearer ${tokenA}` } }
      );
      assert.equal(crossPath.status, 403);

      // GET /api/v1/daily and /learning/review-center enforce matching Bearer when ?userId= is supplied
      const crossDailyQuery = await fetch(
        `${srv.baseUrl}/api/v1/daily?userId=${encodeURIComponent(userB.userId)}`,
        { headers: { Authorization: `Bearer ${tokenA}` } }
      );
      assert.equal(crossDailyQuery.status, 403);

      const emptyDailyQuery = await fetch(`${srv.baseUrl}/api/v1/daily?userId=`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(emptyDailyQuery.status, 403);

      const crossReviewQuery = await fetch(
        `${srv.baseUrl}/api/v1/learning/review-center?userId=${encodeURIComponent(userB.userId)}`,
        { headers: { Authorization: `Bearer ${tokenA}` } }
      );
      assert.equal(crossReviewQuery.status, 403);

      // Matching Bearer succeeds when ?userId= matches, and public access works when ?userId= omitted
      const okDailyAuth = await fetch(
        `${srv.baseUrl}/api/v1/daily?userId=${encodeURIComponent(userA.userId)}`,
        { headers: { Authorization: `Bearer ${tokenA}` } }
      );
      assert.equal(okDailyAuth.status, 200);

      const okDailyAnon = await fetch(`${srv.baseUrl}/api/v1/daily`);
      assert.equal(okDailyAnon.status, 200);
      const okDailyAnonJson = (await okDailyAnon.json()) as { challengeCompletedToday: boolean };
      assert.equal(okDailyAnonJson.challengeCompletedToday, false);

      const okReviewAnon = await fetch(`${srv.baseUrl}/api/v1/learning/review-center`);
      assert.equal(okReviewAnon.status, 200);

      assert.equal(harness.snapshotAllState(), before);
      console.log('[sec-test]   PASS');
    }

    // 7. Unauthorized admin/config requests fail with 401/403
    console.log('[sec-test] 7/13 Checking unauthorized admin/config requests -> 401/403...');
    {
      const before = harness.snapshotAllState();
      const adminTargets: Array<[string, string, unknown?]> = [
        ['GET', '/api/v1/users'],
        ['PATCH', '/api/v1/config', { instagramHandle: '@attacker' }],
        ['POST', '/api/v1/admin/levels', { regionId: 'html_island' }],
        ['PUT', '/api/v1/admin/levels/html_lvl_1', { xpReward: 999 }],
        ['DELETE', '/api/v1/admin/levels/html_lvl_1'],
        ['POST', '/api/v1/admin/daily-tips', { titleFa: 'x', tipFa: 'y', codeSnippet: 'z' }],
      ];

      for (const [method, pathUrl, body] of adminTargets) {
        const noAuth = await fetch(`${srv.baseUrl}${pathUrl}`, {
          method,
          headers: body ? { 'Content-Type': 'application/json' } : undefined,
          body: body ? JSON.stringify(body) : undefined,
        });
        assert.equal(noAuth.status, 401, `No-auth ${method} ${pathUrl} should be 401`);

        const wrongKey = await fetch(`${srv.baseUrl}${pathUrl}`, {
          method,
          headers: {
            'X-Admin-Key': 'wrong_admin_key',
            ...(body ? { 'Content-Type': 'application/json' } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        });
        assert.equal(wrongKey.status, 403, `Wrong-key ${method} ${pathUrl} should be 403`);
      }
      assert.equal(harness.snapshotAllState(), before);
      console.log('[sec-test]   PASS');
    }

    // 8. Valid learner Bearer tokens MUST be rejected on ALL admin endpoints
    console.log('[sec-test] 8/13 Checking learner Bearer token rejection on all admin endpoints...');
    {
      const before = harness.snapshotAllState();
      for (const [method, pathUrl, body] of [
        ['GET', '/api/v1/users'],
        ['PATCH', '/api/v1/config', { instagramHandle: '@learner_hack' }],
        ['POST', '/api/v1/admin/levels', { regionId: 'html_island' }],
        ['PUT', '/api/v1/admin/levels/html_lvl_1', { xpReward: 999 }],
        ['DELETE', '/api/v1/admin/levels/html_lvl_1'],
        ['POST', '/api/v1/admin/daily-tips', { titleFa: 'x', tipFa: 'y', codeSnippet: 'z' }],
      ] as Array<[string, string, unknown?]>) {
        const res = await fetch(`${srv.baseUrl}${pathUrl}`, {
          method,
          headers: {
            Authorization: `Bearer ${tokenA}`,
            ...(body ? { 'Content-Type': 'application/json' } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        });
        assert.equal(
          res.status,
          401,
          `Learner Bearer token must be rejected on ${method} ${pathUrl}`
        );
      }
      assert.equal(harness.snapshotAllState(), before);
      console.log('[sec-test]   PASS');
    }

    // 9. Valid admin auth via X-Admin-Key AND browser HttpOnly Admin Session cookie + CSRF succeeds
    console.log('[sec-test] 9/13 Checking X-Admin-Key and HttpOnly Admin Session cookie + CSRF...');
    {
      const usersViaKey = await fetch(`${srv.baseUrl}/api/v1/users`, {
        headers: { 'X-Admin-Key': ADMIN_SECRET },
      });
      assert.equal(usersViaKey.status, 200);
      const usersJson = (await usersViaKey.json()) as {
        users: Array<{ passwordHash?: unknown; learningState?: { securityMeta?: unknown } }>;
      };
      assert.equal(usersJson.users.length, 3);
      for (const u of usersJson.users) {
        assert.equal(u.passwordHash, undefined, 'passwordHash must never be exposed');
        assert.equal(u.learningState?.securityMeta, undefined, 'securityMeta must never be exposed');
      }

      // Login to HttpOnly admin session
      const loginAdminRes = await fetch(`${srv.baseUrl}/api/v1/admin/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminKey: ADMIN_SECRET }),
      });
      assert.equal(loginAdminRes.status, 200);
      const setCookieHeader = loginAdminRes.headers.get('set-cookie') || '';
      assert.ok(setCookieHeader.includes('codeland_admin_session='));
      assert.ok(setCookieHeader.includes('HttpOnly'));
      const cookiePair = setCookieHeader.split(';')[0];
      const adminLoginJson = (await loginAdminRes.json()) as {
        authenticated: boolean;
        csrfToken: string;
      };
      assert.equal(adminLoginJson.authenticated, true);
      assert.ok(adminLoginJson.csrfToken.length >= 32);

      // Cookie without CSRF must fail with 403
      const noCsrfPatch = await fetch(`${srv.baseUrl}/api/v1/config`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookiePair,
        },
        body: JSON.stringify({ instagramHandle: '@nocsrf' }),
      });
      assert.equal(noCsrfPatch.status, 403);

      // Cookie + CSRF succeeds
      const validCookiePatch = await fetch(`${srv.baseUrl}/api/v1/config`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookiePair,
          'X-CSRF-Token': adminLoginJson.csrfToken,
        },
        body: JSON.stringify({ instagramHandle: '@codeland.ir' }),
      });
      assert.equal(validCookiePatch.status, 200);
      console.log('[sec-test]   PASS');
    }

    // 10. Authenticated level completion succeeds for matching user
    console.log('[sec-test] 10/13 Checking authenticated level completion for matching user...');
    {
      const lvl = createInitialDatabase().levels.find((l) => l.id === 'html_lvl_1');
      assert.ok(lvl);
      const answers = lvl.questions.map((q) => q.correctIndex);
      const resComplete = await fetch(`${srv.baseUrl}/api/v1/progress/complete-level`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          userId: userA.userId,
          levelId: 'html_lvl_1',
          answers,
          usedHint: false,
        }),
      });
      console.log('[sec-test] completion response:', resComplete.status, await resComplete.clone().text());
      assert.equal(resComplete.status, 200);
      const completeJson = (await resComplete.json()) as { passed: boolean; xpEarned: number };
      assert.equal(completeJson.passed, true);
      assert.ok(completeJson.xpEarned > 0);
      console.log('[sec-test]   PASS');
    }

    // 11. Authenticated IAP verification succeeds in sandbox mode & blocks cross-account replay
    console.log('[sec-test] 11/13 Checking authenticated IAP verification & cross-account replay guard...');
    {
      const verifyOk = await fetch(`${srv.baseUrl}/api/v1/iap/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          userId: userA.userId,
          store: 'cafebazaar',
          sku: 'pro_monthly',
          purchaseToken: 'sandbox_bazaar_token_777888',
        }),
      });
      assert.equal(verifyOk.status, 200);
      const verifyJson = (await verifyOk.json()) as {
        verified: boolean;
        adFree: boolean;
        premiumRegionsUnlocked: boolean;
        isPro: boolean;
      };
      assert.equal(verifyJson.verified, true);
      assert.equal(verifyJson.adFree, true);
      assert.equal(verifyJson.premiumRegionsUnlocked, true);
      assert.equal(verifyJson.isPro, true);

      // Cross-account replay with User B token & User B id on User A's purchaseToken -> 409
      const replayB = await fetch(`${srv.baseUrl}/api/v1/iap/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenB}`,
        },
        body: JSON.stringify({
          userId: userB.userId,
          store: 'cafebazaar',
          sku: 'pro_monthly',
          purchaseToken: 'sandbox_bazaar_token_777888',
        }),
      });
      assert.equal(replayB.status, 409);
      console.log('[sec-test]   PASS');
    }

    // 12. Guest recovery protection & backward compatibility
    console.log('[sec-test] 12/13 Checking guest recovery protection & unauthenticated overwrite guard...');
    {
      const createGuest = await fetch(`${srv.baseUrl}/api/v1/users/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId: 'guest_device_01', displayName: 'مهمان اول' }),
      });
      assert.equal(createGuest.status, 201);
      const guestJson = (await createGuest.json()) as {
        created: boolean;
        token: string;
        recoveryToken: string;
        user: { displayName: string; learningState?: { securityMeta?: unknown } };
      };
      assert.equal(guestJson.created, true);
      assert.ok(guestJson.recoveryToken.startsWith('cl_rec_'));
      assert.equal(
        guestJson.user.learningState?.securityMeta,
        undefined,
        'securityMeta must not leak in response'
      );

      // Compatible resume MUST NOT allow unauthenticated displayName overwrite
      const unauthResume = await fetch(`${srv.baseUrl}/api/v1/users/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId: 'guest_device_01', displayName: 'نام هکر' }),
      });
      assert.equal(unauthResume.status, 200);
      const unauthResumeJson = (await unauthResume.json()) as { user: { displayName: string } };
      assert.equal(unauthResumeJson.user.displayName, 'مهمان اول');

      // Bind Keystore recovery explicitly using Bearer token
      const bindRes = await fetch(`${srv.baseUrl}/api/v1/users/session/recovery/bind`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${guestJson.token}`,
        },
        body: JSON.stringify({}),
      });
      assert.equal(bindRes.status, 200);
      const bindJson = (await bindRes.json()) as { recoveryBound: boolean; recoveryToken: string };
      assert.equal(bindJson.recoveryBound, true);

      // Once bound, deviceId-only resume MUST fail with 401
      const rejectedResume = await fetch(`${srv.baseUrl}/api/v1/users/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId: 'guest_device_01' }),
      });
      assert.equal(rejectedResume.status, 401);

      // Resume with bound recoveryToken succeeds
      const validRecoveryResume = await fetch(`${srv.baseUrl}/api/v1/users/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId: 'guest_device_01',
          recoveryToken: bindJson.recoveryToken,
        }),
      });
      assert.equal(validRecoveryResume.status, 200);
      console.log('[sec-test]   PASS');
    }

    // 13. Anonymous share tracking & OpenAPI spec security verification
    console.log('[sec-test] 13/13 Checking anonymous share tracking & OpenAPI security metadata...');
    {
      const usersBefore = harness.snapshotUsersOnly();
      const anonShare = await fetch(`${srv.baseUrl}/api/v1/share/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardType: 'tip', referenceId: 'tip_01' }),
      });
      assert.equal(anonShare.status, 201);
      const anonShareJson = (await anonShare.json()) as {
        ok: boolean;
        event: { userId: string };
      };
      assert.equal(anonShareJson.ok, true);
      assert.equal(anonShareJson.event.userId, 'anonymous');
      assert.equal(
        harness.snapshotUsersOnly(),
        usersBefore,
        'Anonymous share tracking must perform ZERO user mutations'
      );

      // Verify OpenAPI JSON spec security declarations
      const specRes = await fetch(`${srv.baseUrl}/api/v1/openapi.json`);
      assert.equal(specRes.status, 200);
      const spec = (await specRes.json()) as {
        components: { securitySchemes: Record<string, unknown> };
        paths: Record<string, Record<string, { security?: Array<Record<string, unknown>> }>>;
      };
      assert.ok(spec.components.securitySchemes.BearerAuth);
      assert.ok(spec.components.securitySchemes.AdminKeyAuth);
      assert.ok(spec.components.securitySchemes.AdminSessionCookie);
      assert.ok(spec.paths['/api/v1/iap/verify'].post.security?.some((s) => 'BearerAuth' in s));
      assert.ok(spec.paths['/api/v1/users'].get.security?.some((s) => 'AdminKeyAuth' in s));
      assert.ok(spec.paths['/api/v1/config'].patch.security?.some((s) => 'AdminKeyAuth' in s));

      // Verify CORS preflight permits X-Admin-Key and X-CSRF-Token on allowed origins
      const corsPreflight = await fetch(`${srv.baseUrl}/api/v1/config`, {
        method: 'OPTIONS',
        headers: { Origin: srv.baseUrl },
      });
      assert.equal(corsPreflight.status, 204);
      const allowHeaders = (corsPreflight.headers.get('access-control-allow-headers') || '').toLowerCase();
      assert.ok(allowHeaders.includes('x-admin-key'));
      assert.ok(allowHeaders.includes('x-csrf-token'));
      assert.ok(allowHeaders.includes('authorization'));
      assert.equal(corsPreflight.headers.get('access-control-allow-credentials'), 'true');

      // Verify /api/v1/payments/create and /payments/verify sandbox ownership and replay safety
      const payCreate = await fetch(`${srv.baseUrl}/api/v1/payments/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenB}`,
        },
        body: JSON.stringify({ userId: userB.userId, skuId: 'remove_ads', gateway: 'zarinpal' }),
      });
      assert.equal(payCreate.status, 201);
      const payOrder = (await payCreate.json()) as {
        orderId: string;
        authority: string;
        sandbox: boolean;
      };
      assert.equal(payOrder.sandbox, true);

      // User A cannot verify User B's payment order
      const payCrossVerify = await fetch(`${srv.baseUrl}/api/v1/payments/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({ userId: userA.userId, orderId: payOrder.orderId }),
      });
      assert.equal(payCrossVerify.status, 403);

      const payVerifyOk = await fetch(`${srv.baseUrl}/api/v1/payments/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenB}`,
        },
        body: JSON.stringify({
          userId: userB.userId,
          orderId: payOrder.orderId,
          authority: payOrder.authority,
          status: 'OK',
        }),
      });
      assert.equal(payVerifyOk.status, 200);
      const payVerifyJson = (await payVerifyOk.json()) as {
        verified: boolean;
        sandbox: boolean;
        entitlementsGranted: boolean;
        entitlements: { adFree: boolean; premiumRegionsUnlocked: boolean; isPro: boolean };
        newlyUnlockedBadges: string[];
      };
      assert.equal(payVerifyJson.verified, true);
      assert.equal(payVerifyJson.sandbox, true);
      assert.equal(
        payVerifyJson.entitlementsGranted,
        false,
        'Sandbox payments must NEVER grant production entitlements'
      );
      assert.equal(payVerifyJson.entitlements.adFree, false);
      assert.equal(payVerifyJson.entitlements.isPro, false);
      assert.equal(payVerifyJson.newlyUnlockedBadges.length, 0);
      console.log('[sec-test]   PASS');
    }

    // 14. Analytics track strict userId validation & anonymous preservation
    console.log('[sec-test] 14/18 Checking POST /api/v1/analytics/track userId auth guard...');
    {
      // Anonymous analytics preserved
      const anonTrack = await fetch(`${srv.baseUrl}/api/v1/analytics/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'Onboarding',
          action: 'app_opened',
          screenPath: '/welcome',
        }),
      });
      assert.equal(anonTrack.status, 200);

      // Arbitrary userId without Bearer -> 401
      const unauthSpoof = await fetch(`${srv.baseUrl}/api/v1/analytics/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'Learning',
          action: 'lesson_completed',
          userId: userA.userId,
        }),
      });
      assert.equal(unauthSpoof.status, 401);

      // Mismatched Bearer -> 403
      const crossSpoof = await fetch(`${srv.baseUrl}/api/v1/analytics/track`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          category: 'Learning',
          action: 'lesson_completed',
          userId: userB.userId,
        }),
      });
      assert.equal(crossSpoof.status, 403);

      // Empty/non-string userId -> 400
      const emptyUid = await fetch(`${srv.baseUrl}/api/v1/analytics/track`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          category: 'Learning',
          action: 'lesson_completed',
          userId: '',
        }),
      });
      assert.equal(emptyUid.status, 400);

      // Matching Bearer + explicit userId -> 200
      const validTrack = await fetch(`${srv.baseUrl}/api/v1/analytics/track`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          category: 'Learning',
          action: 'lesson_completed',
          userId: userA.userId,
        }),
      });
      assert.equal(validTrack.status, 200);
      console.log('[sec-test]   PASS');
    }

    // 15. Public leaderboard PII & email masking check
    console.log('[sec-test] 15/18 Checking GET /api/v1/leaderboard PII exclusion & masking...');
    {
      const emailDisplayUser = createDefaultUser('sec_dev_lb', 'legacy.leak@example.com', {
        email: 'legacy.leak@example.com',
        passwordHash: hashPassword('StrongPassLB#123'),
      });
      emailDisplayUser.xp = 950;
      harness.seedUser(emailDisplayUser);

      const lbRes = await fetch(`${srv.baseUrl}/api/v1/leaderboard?limit=20`);
      assert.equal(lbRes.status, 200);
      const lbText = await lbRes.text();
      assert.ok(!lbText.includes(userA.userId), 'Leaderboard must never contain userId');
      assert.ok(!lbText.includes(userA.deviceId), 'Leaderboard must never contain deviceId');
      assert.ok(!lbText.includes('seca@example.com'), 'Leaderboard must never contain email');
      assert.ok(!lbText.includes('legacy.leak@example.com'), 'Leaderboard must mask email-like displayName');
      assert.ok(lbText.includes('le***@example.com'), 'Masked email displayName expected');

      const lbJson = JSON.parse(lbText) as { leaderboard: Array<Record<string, unknown>> };
      for (const entry of lbJson.leaderboard) {
        const keys = Object.keys(entry).sort();
        assert.deepEqual(keys, ['displayName', 'levelTitle', 'rank', 'streakDays', 'xp']);
      }
      console.log('[sec-test]   PASS');
    }

    // 16. Admin session expiration, JTI replay revocation, CSRF & secret rotation
    console.log('[sec-test] 16/18 Checking admin session revocation, expiry, CSRF & secret rotation...');
    {
      const prevSessionSecret = process.env.CODELAND_ADMIN_SESSION_SECRET;
      const prevSessionSecretOld = process.env.CODELAND_ADMIN_SESSION_SECRET_PREVIOUS;
      try {
        process.env.CODELAND_ADMIN_SESSION_SECRET = 'admin_hmac_secret_v1';
        delete process.env.CODELAND_ADMIN_SESSION_SECRET_PREVIOUS;

        const adminLoginRes = await fetch(`${srv.baseUrl}/api/v1/admin/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminKey: ADMIN_SECRET }),
        });
        assert.equal(adminLoginRes.status, 200);
        const setCookieHeader = adminLoginRes.headers.get('set-cookie') || '';
        assert.ok(setCookieHeader.includes('HttpOnly'));
        const cookiePair = setCookieHeader.split(';')[0];
        const loginBody = (await adminLoginRes.json()) as { csrfToken: string };
        assert.ok(loginBody.csrfToken);

        // Missing CSRF -> 403
        const noCsrfRes = await fetch(`${srv.baseUrl}/api/v1/users`, {
          headers: { Cookie: cookiePair },
        });
        assert.equal(noCsrfRes.status, 403);

        // Rotate CODELAND_ADMIN_SESSION_SECRET with PREVIOUS set -> existing cookie stays valid
        process.env.CODELAND_ADMIN_SESSION_SECRET = 'admin_hmac_secret_v2';
        process.env.CODELAND_ADMIN_SESSION_SECRET_PREVIOUS = 'admin_hmac_secret_v1';
        const rotatedAllowed = await fetch(`${srv.baseUrl}/api/v1/users`, {
          headers: { Cookie: cookiePair, 'X-CSRF-Token': loginBody.csrfToken },
        });
        assert.equal(rotatedAllowed.status, 200);

        // Drop PREVIOUS secret -> old cookie invalidated (401)
        delete process.env.CODELAND_ADMIN_SESSION_SECRET_PREVIOUS;
        const rotatedRejected = await fetch(`${srv.baseUrl}/api/v1/users`, {
          headers: { Cookie: cookiePair, 'X-CSRF-Token': loginBody.csrfToken },
        });
        assert.equal(rotatedRejected.status, 401);

        // Restore secret v1 so cookie verifies again, then test logout JTI revocation
        process.env.CODELAND_ADMIN_SESSION_SECRET = 'admin_hmac_secret_v1';
        const logoutRes = await fetch(`${srv.baseUrl}/api/v1/admin/auth/logout`, {
          method: 'POST',
          headers: { Cookie: cookiePair, 'X-CSRF-Token': loginBody.csrfToken },
        });
        assert.equal(logoutRes.status, 200);
        const clearCookie = logoutRes.headers.get('set-cookie') || '';
        assert.ok(clearCookie.includes('Max-Age=0'));
        assert.ok(clearCookie.includes('Expires=Thu, 01 Jan 1970 00:00:00 GMT'));

        // Replaying the captured cookie AFTER logout must fail with 401 due to revoked JTI
        const postLogoutReplay = await fetch(`${srv.baseUrl}/api/v1/users`, {
          headers: { Cookie: cookiePair, 'X-CSRF-Token': loginBody.csrfToken },
        });
        assert.equal(postLogoutReplay.status, 401);

        // A separate server instance sharing the same storage must also observe logout.
        const peerSrv = await startServerWithEnv(adapter, {
          CODELAND_ADMIN_API_KEY: ADMIN_SECRET,
          CODELAND_ADMIN_SESSION_SECRET: 'admin_hmac_secret_v1',
        });
        try {
          const peerSession = await fetch(`${peerSrv.baseUrl}/api/v1/admin/auth/session`, {
            headers: { Cookie: cookiePair },
          });
          assert.equal(peerSession.status, 200);
          const peerSessionJson = (await peerSession.json()) as { authenticated: boolean };
          assert.equal(peerSessionJson.authenticated, false);
          const peerReplay = await fetch(`${peerSrv.baseUrl}/api/v1/users`, {
            headers: {
              Cookie: cookiePair,
              'X-CSRF-Token': loginBody.csrfToken,
              Origin: peerSrv.baseUrl,
            },
          });
          assert.equal(peerReplay.status, 401);
        } finally {
          peerSrv.restoreEnv();
          await closeServer(peerSrv.server);
        }

        // Rotating CODELAND_ADMIN_API_KEY immediately invalidates prior session cookies
        const freshLogin = await fetch(`${srv.baseUrl}/api/v1/admin/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminKey: ADMIN_SECRET }),
        });
        const freshCookie = (freshLogin.headers.get('set-cookie') || '').split(';')[0];
        const freshCsrf = ((await freshLogin.json()) as { csrfToken: string }).csrfToken;
        process.env.CODELAND_ADMIN_API_KEY = 'sec-test-admin-key-ROTATED';
        const apiKeyRotatedRejected = await fetch(`${srv.baseUrl}/api/v1/users`, {
          headers: { Cookie: freshCookie, 'X-CSRF-Token': freshCsrf },
        });
        assert.equal(apiKeyRotatedRejected.status, 401);
        process.env.CODELAND_ADMIN_API_KEY = ADMIN_SECRET;

        // Expired admin session cookie signed with valid secret -> 401
        const expiredPayloadB64 = Buffer.from(
          JSON.stringify({
            sub: 'admin',
            jti: 'expired_jti_test',
            akfp: crypto
              .createHash('sha256')
              .update(ADMIN_SECRET)
              .digest('hex')
              .slice(0, 12),
            csrf: 'csrf_test',
            iat: Date.now() - 10_000,
            exp: Date.now() - 1_000,
          }),
          'utf8'
        ).toString('base64url');
        const expiredSig = crypto
          .createHmac('sha256', 'admin_hmac_secret_v1')
          .update(expiredPayloadB64)
          .digest('base64url');
        const expiredCookieRes = await fetch(`${srv.baseUrl}/api/v1/users`, {
          headers: {
            Cookie: `codeland_admin_session=${encodeURIComponent(`${expiredPayloadB64}.${expiredSig}`)}`,
            'X-CSRF-Token': 'csrf_test',
          },
        });
        assert.equal(expiredCookieRes.status, 401);
        console.log('[sec-test]   PASS');
      } finally {
        if (prevSessionSecret === undefined) delete process.env.CODELAND_ADMIN_SESSION_SECRET;
        else process.env.CODELAND_ADMIN_SESSION_SECRET = prevSessionSecret;
        if (prevSessionSecretOld === undefined) {
          delete process.env.CODELAND_ADMIN_SESSION_SECRET_PREVIOUS;
        } else {
          process.env.CODELAND_ADMIN_SESSION_SECRET_PREVIOUS = prevSessionSecretOld;
        }
        process.env.CODELAND_ADMIN_API_KEY = ADMIN_SECRET;
      }
    }

    // 17. Complete payment gateway lifecycle (live PSP, deep-link callback, webhook HMAC, expiry, concurrent replay & sandbox isolation)
    console.log('[sec-test] 17/18 Checking complete payment lifecycle (live PSP, callback, webhook, TTL, concurrency)...');
    {
      // Verify sandbox-checkout informational endpoint grants zero entitlements
      const sbxPage = await fetch(`${srv.baseUrl}/api/v1/payments/sandbox-checkout?orderId=o1&authority=a1`);
      assert.equal(sbxPage.status, 200);
      const sbxPageJson = (await sbxPage.json()) as { sandbox: boolean; entitlementsGranted: boolean };
      assert.equal(sbxPageJson.sandbox, true);
      assert.equal(sbxPageJson.entitlementsGranted, false);

      // Sandbox callback with codeland:// deep link redirects WITHOUT granting entitlements
      const sbxCreate = await fetch(`${srv.baseUrl}/api/v1/payments/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenB}`,
        },
        body: JSON.stringify({ userId: userB.userId, skuId: 'pro_monthly', gateway: 'zarinpal' }),
      });
      assert.equal(sbxCreate.status, 201);
      const sbxOrd = (await sbxCreate.json()) as { orderId: string; authority: string };

      const pollForbidden = await fetch(`${srv.baseUrl}/api/v1/payments/${sbxOrd.orderId}`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.equal(pollForbidden.status, 403);

      const sbxCb = await fetch(
        `${srv.baseUrl}/api/v1/payments/callback?orderId=${sbxOrd.orderId}&Authority=${sbxOrd.authority}&Status=OK&returnUrl=${encodeURIComponent('codeland://payment-result')}`,
        { redirect: 'manual' }
      );
      assert.equal(sbxCb.status, 302);
      const loc = sbxCb.headers.get('location') || '';
      assert.ok(loc.startsWith('codeland://payment-result?'), `Expected deep link redirect, got ${loc}`);
      assert.ok(loc.includes('sandbox=true'));
      assert.ok(loc.includes('entitlementsGranted=false'));

      // Expired pending order -> 410 Gone
      const expCreate = await fetch(`${srv.baseUrl}/api/v1/payments/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenB}`,
        },
        body: JSON.stringify({ userId: userB.userId, skuId: 'pro_monthly' }),
      });
      const expOrd = (await expCreate.json()) as { orderId: string; authority: string };
      harness.setPaymentOrderCreatedAt(expOrd.orderId, new Date(Date.now() - 25 * 60_000));
      const expVerify = await fetch(`${srv.baseUrl}/api/v1/payments/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenB}`,
        },
        body: JSON.stringify({ userId: userB.userId, orderId: expOrd.orderId }),
      });
      assert.equal(expVerify.status, 410);

      // Webhook fails closed when PAYMENT_WEBHOOK_SECRET is unset (501)
      const whDisabled = await fetch(`${srv.baseUrl}/api/v1/payments/webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: sbxOrd.orderId }),
      });
      assert.equal(whDisabled.status, 501);

      // Live gateway server with mocked Zarinpal PSP HTTP responses
      let failGatewayVerify = false;
      let liveAuthorityCounter = 0;
      const liveSrv = await startServerWithEnv(
        adapter,
        {
          CODELAND_ADMIN_API_KEY: 'sec-test-admin-key-123',
          PAYMENT_GATEWAY_SANDBOX: 'false',
          PAYMENT_GATEWAY_MERCHANT_ID: '00000000-0000-0000-0000-000000000001',
          PAYMENT_GATEWAY_BASE_URL: 'https://api.zarinpal.com/pg/v4/payment',
          PAYMENT_WEBHOOK_SECRET: 'test-webhook-hmac-secret',
        },
        {
          gatewayFetch: async (url) => {
            const urlStr = String(url);
            if (urlStr.endsWith('/request.json')) {
              liveAuthorityCounter += 1;
              return new Response(
                JSON.stringify({ data: { code: 100, authority: `A000000000LIVEAUTH${liveAuthorityCounter}` } }),
                { status: 200, headers: { 'Content-Type': 'application/json' } }
              );
            }
            if (urlStr.endsWith('/verify.json')) {
              if (failGatewayVerify) {
                return new Response('upstream error', { status: 503 });
              }
              return new Response(
                JSON.stringify({ data: { code: 100, ref_id: 99887766 } }),
                { status: 200, headers: { 'Content-Type': 'application/json' } }
              );
            }
            throw new Error(`Unexpected live gateway URL: ${urlStr}`);
          },
        }
      );

      try {
        // Reject a public-but-untrusted HTTPS host too; HTTPS alone is not an SSRF boundary.
        const beforeUntrustedGateway = harness.snapshotAllState();
        const untrustedGatewaySrv = await startServerWithEnv(
          adapter,
          {
            CODELAND_ADMIN_API_KEY: 'sec-test-admin-key-123',
            PAYMENT_GATEWAY_SANDBOX: 'false',
            PAYMENT_GATEWAY_MERCHANT_ID: '00000000-0000-0000-0000-000000000001',
            PAYMENT_GATEWAY_BASE_URL: 'https://attacker.example/payments',
          }
        );
        try {
          const untrustedGatewayResponse = await fetch(`${untrustedGatewaySrv.baseUrl}/api/v1/payments/create`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${tokenB}`,
            },
            body: JSON.stringify({
              userId: userB.userId,
              skuId: 'pro_monthly',
              gateway: 'zarinpal',
              callbackUrl: 'codeland://payment-result',
            }),
          });
          assert.equal(untrustedGatewayResponse.status, 500);
          assert.match(
            String(((await untrustedGatewayResponse.json()) as { error?: string }).error || ''),
            /approved HTTPS zarinpal gateway host/i
          );
          assert.equal(harness.snapshotAllState(), beforeUntrustedGateway);
        } finally {
          untrustedGatewaySrv.restoreEnv();
          await closeServer(untrustedGatewaySrv.server);
        }

        // Reject untrusted callbackUrl domain
        const badCbRes = await fetch(`${liveSrv.baseUrl}/api/v1/payments/create`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokenB}`,
          },
          body: JSON.stringify({
            userId: userB.userId,
            skuId: 'pro_monthly',
            gateway: 'zarinpal',
            callbackUrl: 'https://evil.example/redirect',
          }),
        });
        assert.equal(badCbRes.status, 400);

        const liveCreate = await fetch(`${liveSrv.baseUrl}/api/v1/payments/create`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokenB}`,
          },
          body: JSON.stringify({
            userId: userB.userId,
            skuId: 'pro_monthly',
            gateway: 'zarinpal',
            callbackUrl: 'codeland://payment-result',
          }),
        });
        assert.equal(liveCreate.status, 201);
        const liveOrd = (await liveCreate.json()) as {
          orderId: string;
          authority: string;
          sandbox: boolean;
          checkoutUrl: string;
        };
        assert.equal(liveOrd.sandbox, false);
        assert.equal(liveOrd.authority, 'A000000000LIVEAUTH1');
        assert.ok(liveOrd.checkoutUrl.startsWith('https://www.zarinpal.com/pg/StartPay/'));

        // Live gateway failure MUST NOT fake verification success
        failGatewayVerify = true;
        const upstreamDown = await fetch(`${liveSrv.baseUrl}/api/v1/payments/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokenB}`,
          },
          body: JSON.stringify({
            userId: userB.userId,
            orderId: liveOrd.orderId,
            authority: liveOrd.authority,
          }),
        });
        assert.equal(upstreamDown.status, 502);

        // Webhook invalid HMAC signature -> 401
        const badWhSig = await fetch(`${liveSrv.baseUrl}/api/v1/payments/webhook`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Payment-Signature': 'sha256=deadbeef',
          },
          body: JSON.stringify({ orderId: liveOrd.orderId, authority: liveOrd.authority, status: 'OK' }),
        });
        assert.equal(badWhSig.status, 401);

        // A DB failure during the entitlement write must roll back the temporary
        // payment-order claim; a subsequent retry must still be able to grant access.
        failGatewayVerify = false;
        const beforeFailedGrant = harness.snapshotUsersOnly();
        harness.failNextUserWrite();
        const failedGrantWrite = await fetch(`${liveSrv.baseUrl}/api/v1/payments/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokenB}`,
          },
          body: JSON.stringify({
            userId: userB.userId,
            orderId: liveOrd.orderId,
            authority: liveOrd.authority,
          }),
        });
        assert.equal(failedGrantWrite.status, 500);
        const pendingAfterWriteFailure = await adapter.getPaymentOrderById(liveOrd.orderId);
        assert.equal(pendingAfterWriteFailure?.status, 'pending');
        assert.equal(harness.snapshotUsersOnly(), beforeFailedGrant);

        // Concurrent live verify retry -> atomic claim grants entitlements cleanly.
        const [r1, r2] = await Promise.all([
          fetch(`${liveSrv.baseUrl}/api/v1/payments/verify`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${tokenB}`,
            },
            body: JSON.stringify({
              userId: userB.userId,
              orderId: liveOrd.orderId,
              authority: liveOrd.authority,
              status: 'OK',
            }),
          }),
          fetch(`${liveSrv.baseUrl}/api/v1/payments/verify`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${tokenB}`,
            },
            body: JSON.stringify({
              userId: userB.userId,
              orderId: liveOrd.orderId,
              authority: liveOrd.authority,
              status: 'OK',
            }),
          }),
        ]);
        assert.equal(r1.status, 200);
        assert.equal(r2.status, 200);
        const j1 = (await r1.json()) as {
          verified: boolean;
          idempotentReplay: boolean;
          entitlementsGranted: boolean;
          entitlements: { isPro: boolean; adFree: boolean };
          order: { refId: string };
        };
        const j2 = (await r2.json()) as {
          verified: boolean;
          idempotentReplay: boolean;
          entitlementsGranted: boolean;
          entitlements: { isPro: boolean; adFree: boolean };
        };
        assert.equal(j1.verified, true);
        assert.equal(j2.verified, true);
        assert.equal(j1.entitlementsGranted, true);
        assert.equal(j1.entitlements.isPro, true);
        assert.equal(j1.order.refId, '99887766');
        assert.equal([j1.idempotentReplay, j2.idempotentReplay].filter((x) => !x).length, 1);

        // Valid signed webhook replays idempotently after verification
        const whBody = JSON.stringify({
          orderId: liveOrd.orderId,
          authority: liveOrd.authority,
          status: 'OK',
        });
        const whSig = crypto
          .createHmac('sha256', 'test-webhook-hmac-secret')
          .update(whBody, 'utf8')
          .digest('hex');
        const validWh = await fetch(`${liveSrv.baseUrl}/api/v1/payments/webhook`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Payment-Signature': `sha256=${whSig}`,
          },
          body: whBody,
        });
        assert.equal(validWh.status, 200);
        const validWhJson = (await validWh.json()) as { idempotentReplay: boolean };
        assert.equal(validWhJson.idempotentReplay, true);

        // The pending order is durable before the PSP request. If the post-init
        // DB write of the provider authority fails, a verified provider callback
        // can recover the same order without creating a second provider payment.
        harness.failNextPaymentOrderUpdate();
        const recoverableCreate = await fetch(`${liveSrv.baseUrl}/api/v1/payments/create`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokenB}`,
          },
          body: JSON.stringify({
            userId: userB.userId,
            skuId: 'pro_quarterly',
            gateway: 'zarinpal',
            callbackUrl: 'codeland://payment-result',
          }),
        });
        assert.equal(recoverableCreate.status, 503);
        const recoverablePayload = (await recoverableCreate.json()) as {
          orderId: string;
          checkoutUrl: string;
          callbackRecoveryPending: boolean;
        };
        assert.equal(recoverablePayload.callbackRecoveryPending, true);
        assert.ok(recoverablePayload.checkoutUrl.startsWith('https://www.zarinpal.com/pg/StartPay/'));
        const initializingOrder = await adapter.getPaymentOrderById(recoverablePayload.orderId);
        assert.equal(initializingOrder?.status, 'initializing');

        const recoveredCallback = await fetch(
          `${liveSrv.baseUrl}/api/v1/payments/callback?orderId=${encodeURIComponent(recoverablePayload.orderId)}&Authority=A000000000LIVEAUTH2&Status=OK`
        );
        assert.equal(recoveredCallback.status, 200);
        const recoveredOrder = await adapter.getPaymentOrderById(recoverablePayload.orderId);
        assert.equal(recoveredOrder?.status, 'verified');
        assert.equal(recoveredOrder?.authority, 'A000000000LIVEAUTH2');
      } finally {
        liveSrv.restoreEnv();
        await closeServer(liveSrv.server);
      }
      console.log('[sec-test]   PASS');
    }

    // 18. Rate limiting (429 + Retry-After) on auth/login, users/session, admin/auth/login, payments/verify
    console.log('[sec-test] 18/18 Checking rate limiting (429 + Retry-After) across sensitive routes...');
    {
      const rlSrv = await startServerWithEnv(
        adapter,
        {
          CODELAND_ADMIN_API_KEY: 'sec-test-admin-key-123',
        },
        {
          rateLimitOverrides: {
            windowMs: 60_000,
            loginMax: 2,
            sessionMax: 2,
            adminLoginMax: 2,
            paymentVerifyMax: 2,
            paymentCallbackMax: 2,
            paymentWebhookMax: 2,
          },
        }
      );
      try {
        // 1) POST /api/v1/auth/login
        await fetch(`${rlSrv.baseUrl}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'seca@example.com', password: 'wrong' }),
        });
        await fetch(`${rlSrv.baseUrl}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'seca@example.com', password: 'wrong' }),
        });
        const rlLogin3 = await fetch(`${rlSrv.baseUrl}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'different-account@example.com', password: 'wrong' }),
        });
        assert.equal(rlLogin3.status, 429);
        assert.ok(rlLogin3.headers.get('retry-after'));

        // 2) POST /api/v1/users/session
        await fetch(`${rlSrv.baseUrl}/api/v1/users/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deviceId: 'rl_dev_1' }),
        });
        await fetch(`${rlSrv.baseUrl}/api/v1/users/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deviceId: 'rl_dev_2' }),
        });
        const rlSess3 = await fetch(`${rlSrv.baseUrl}/api/v1/users/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deviceId: 'rl_dev_3' }),
        });
        assert.equal(rlSess3.status, 429);
        assert.ok(rlSess3.headers.get('retry-after'));

        // 3) POST /api/v1/admin/auth/login
        await fetch(`${rlSrv.baseUrl}/api/v1/admin/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminKey: 'wrong' }),
        });
        await fetch(`${rlSrv.baseUrl}/api/v1/admin/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminKey: 'wrong' }),
        });
        const rlAdmin3 = await fetch(`${rlSrv.baseUrl}/api/v1/admin/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminKey: 'wrong' }),
        });
        assert.equal(rlAdmin3.status, 429);
        assert.ok(rlAdmin3.headers.get('retry-after'));

        // 4) POST /api/v1/payments/verify
        await fetch(`${rlSrv.baseUrl}/api/v1/payments/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
          body: JSON.stringify({ userId: userA.userId, orderId: 'ord_missing_rl' }),
        });
        await fetch(`${rlSrv.baseUrl}/api/v1/payments/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
          body: JSON.stringify({ userId: userA.userId, orderId: 'ord_missing_rl' }),
        });
        const rlPay3 = await fetch(`${rlSrv.baseUrl}/api/v1/payments/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
          body: JSON.stringify({ userId: userA.userId, orderId: 'different-order-id' }),
        });
        assert.equal(rlPay3.status, 429);
        assert.ok(rlPay3.headers.get('retry-after'));

        // 5) PSP callbacks are public by design, so cap repeated provider/IP probes.
        await fetch(`${rlSrv.baseUrl}/api/v1/payments/callback`);
        await fetch(`${rlSrv.baseUrl}/api/v1/payments/callback`);
        const rlCallback3 = await fetch(`${rlSrv.baseUrl}/api/v1/payments/callback`);
        assert.equal(rlCallback3.status, 429);
        assert.ok(rlCallback3.headers.get('retry-after'));

        // 6) Webhooks are also rate-limited before HMAC parsing/provider verification.
        const webhookRequest = () => fetch(`${rlSrv.baseUrl}/api/v1/payments/webhook`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: 'any' }),
        });
        await webhookRequest();
        await webhookRequest();
        const rlWebhook3 = await webhookRequest();
        assert.equal(rlWebhook3.status, 429);
        assert.ok(rlWebhook3.headers.get('retry-after'));
      } finally {
        rlSrv.restoreEnv();
        await closeServer(rlSrv.server);
      }
      console.log('[sec-test]   PASS');
    }
  } finally {
    srv.restoreEnv();
    await closeServer(srv.server);
  }

  console.log('[sec-test] ALL 18 ISOLATED BACKEND SECURITY TESTS PASSED.');
}

runSecuritySuite().catch((err) => {
  console.error('[sec-test] FAILED:', err);
  process.exit(1);
});
