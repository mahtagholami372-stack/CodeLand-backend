import { and, asc, count, desc, eq, gt, inArray, lte, sql } from 'drizzle-orm';
import {
  createPool,
  db,
  EXPECTED_RUNTIME_DB_USER,
  PRODUCTION_DATABASE_NAME,
} from '../../src/db/index.ts';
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
import type {
  AppRemoteConfig,
  AuthTokenRecord,
  CodeLandDatabase,
  CodeLanguage,
  CurriculumBundle,
  DailyChallengeRecord,
  DailyTipRecord,
  IapSku,
  IapStore,
  LevelRecord,
  PaymentGatewayProvider,
  PaymentOrderRecord,
  PaymentOrderStatus,
  PurchaseVerificationRecord,
  QuizQuestion,
  RegionRecord,
  ShareEventRecord,
  UserProfile,
} from '../../src/shared/codelandTypes.ts';
import { buildCurriculumBundle, getEffectiveEntitlements, isAuthTokenExpired } from '../db.ts';
import { createInitialDatabase } from '../seedData.ts';
import type {
  SnapshotImportStats,
  StorageAdapter,
  StorageConnectionInfo,
  StorageHealthStats,
  VerifyConnectionOptions,
} from './StorageAdapter.ts';

function wrapDbError(context: string, error: unknown): Error {
  console.error(`[PostgresStorageAdapter] ${context}:`, error);
  return new Error('Database operation failed. Please try again later.', { cause: error });
}

function mapRegionRow(row: typeof regions.$inferSelect): RegionRecord {
  return {
    id: row.id,
    orderIndex: row.orderIndex,
    titleFa: row.titleFa,
    titleEn: row.titleEn,
    subtitleFa: row.subtitleFa,
    descriptionFa: row.descriptionFa,
    accentHex: row.accentHex,
    mapNodeKey: row.mapNodeKey,
    isPremium: row.isPremium,
    requiredSku: (row.requiredSku as IapSku | null) ?? null,
  };
}

function mapQuestionRow(row: typeof quizQuestions.$inferSelect): QuizQuestion {
  const question: QuizQuestion = {
    id: row.id,
    questionFa: row.questionFa,
    optionsFa: row.optionsFa,
    correctIndex: row.correctIndex as 0 | 1 | 2 | 3,
    explanationFa: row.explanationFa,
    hintFa: row.hintFa,
  };
  if (row.questionEn) {
    question.questionEn = row.questionEn;
  }
  if (row.optionsEn) {
    question.optionsEn = row.optionsEn;
  }
  return question;
}

function mapDailyTipRow(row: typeof dailyTips.$inferSelect): DailyTipRecord {
  return {
    id: row.id,
    titleFa: row.titleFa,
    tipFa: row.tipFa,
    codeLanguage: row.codeLanguage as CodeLanguage,
    codeSnippet: row.codeSnippet,
    shareCaptionFa: row.shareCaptionFa,
  };
}

function mapDailyChallengeRow(row: typeof dailyChallenges.$inferSelect): DailyChallengeRecord {
  return {
    id: row.id,
    regionId: row.regionId,
    xpBonus: row.xpBonus,
    questionFa: row.questionFa,
    codeSnippet: row.codeSnippet,
    codeLanguage: row.codeLanguage as CodeLanguage,
    optionsFa: row.optionsFa,
    correctIndex: row.correctIndex as 0 | 1 | 2 | 3,
    explanationFa: row.explanationFa,
  };
}

function mapConfigRow(row: typeof appConfig.$inferSelect): AppRemoteConfig {
  return {
    schemaVersion: row.schemaVersion,
    instagramHandle: row.instagramHandle,
    instagramUrl: row.instagramUrl,
    packageName: row.packageName,
    ads: row.ads,
    iap: row.iap,
    levelTitles: row.levelTitles,
    badges: row.badges,
    ...(row.unitGuidebooks ? { unitGuidebooks: row.unitGuidebooks } : {}),
  };
}

function mapPurchaseRow(row: typeof purchases.$inferSelect): PurchaseVerificationRecord {
  return {
    id: row.id,
    userId: row.userId,
    store: row.store as IapStore,
    sku: row.sku as IapSku,
    purchaseToken: row.purchaseToken,
    verified: row.verified,
    sandbox: row.sandbox,
    verifiedAt: row.verifiedAt.toISOString(),
  };
}

function mapPaymentOrderRow(row: typeof paymentOrders.$inferSelect): PaymentOrderRecord {
  return {
    orderId: row.orderId,
    userId: row.userId,
    skuId: row.skuId as IapSku,
    amountToman: row.amountToman,
    currency: (row.currency === 'IRT' ? 'IRT' : 'IRT'),
    gateway: row.gateway as PaymentGatewayProvider,
    authority: row.authority,
    checkoutUrl: row.checkoutUrl,
    status: row.status as PaymentOrderStatus,
    sandbox: row.sandbox,
    refId: row.refId ?? null,
    createdAt: row.createdAt.toISOString(),
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
  };
}

function mapShareRow(row: typeof shares.$inferSelect): ShareEventRecord {
  return {
    id: row.id,
    userId: row.userId ?? 'anonymous',
    cardType: row.cardType === 'quiz_result' ? 'quiz_result' : 'tip',
    referenceId: row.referenceId,
    instagramHandle: row.instagramHandle,
    createdAt: row.createdAt.toISOString(),
  };
}

export class PostgresStorageAdapter implements StorageAdapter {
  readonly driverName = 'postgres' as const;
  private seededVerified = false;
  private seedPromise: Promise<void> | null = null;
  private readonly dbClient: typeof db;

  constructor(dbClient: typeof db = db) {
    this.dbClient = dbClient;
  }

  /**
   * Verifies live PostgreSQL connectivity, runtime identity, least-privilege
   * enforcement, and full Schema v5 completeness before accepting traffic.
   * Throws immediately on any mismatch so the process refuses to start.
   */
  async verifyConnection(options?: VerifyConnectionOptions): Promise<StorageConnectionInfo> {
    const pool = createPool();
    const expectedDatabase = (options?.expectedDatabase || PRODUCTION_DATABASE_NAME).trim();
    const expectedUser = (options?.expectedUser || EXPECTED_RUNTIME_DB_USER).trim();

    let databaseName = '';
    let currentUser = '';
    let isSuperuser = false;
    let canCreatedb = false;
    let canCreaterole = false;
    let canCreateInPublic = false;

    try {
      const ping = await pool.query<{
        database_name: string;
        current_user: string;
        is_superuser: boolean;
        can_createdb: boolean;
        can_createrole: boolean;
        can_create_in_public: boolean;
      }>(
        `SELECT
           current_database() AS database_name,
           current_user AS current_user,
           r.rolsuper AS is_superuser,
           r.rolcreatedb AS can_createdb,
           r.rolcreaterole AS can_createrole,
           has_schema_privilege(current_user, 'public', 'CREATE') AS can_create_in_public
         FROM pg_roles r
         WHERE r.rolname = current_user`
      );
      const row = ping.rows[0];
      databaseName = row?.database_name || '';
      currentUser = row?.current_user || '';
      isSuperuser = Boolean(row?.is_superuser);
      canCreatedb = Boolean(row?.can_createdb);
      canCreaterole = Boolean(row?.can_createrole);
      canCreateInPublic = Boolean(row?.can_create_in_public);
    } catch (error) {
      throw wrapDbError('verifyConnection(ping)', error);
    }

    if (
      databaseName === 'cloud_sql_development_database' ||
      databaseName !== expectedDatabase
    ) {
      throw new Error(
        `Refusing connection: PostgreSQL current_database() is "${databaseName}", expected "${expectedDatabase}".`
      );
    }

    if (currentUser !== expectedUser) {
      throw new Error(
        `Refusing connection: PostgreSQL current_user is "${currentUser}", expected "${expectedUser}".`
      );
    }

    if (
      expectedUser === EXPECTED_RUNTIME_DB_USER &&
      (isSuperuser || canCreatedb || canCreaterole || canCreateInPublic)
    ) {
      throw new Error(
        `Refusing startup: runtime database user "${currentUser}" has prohibited DDL or privileged flags.`
      );
    }

    const requiredTables = [
      'app_config',
      'regions',
      'levels',
      'quiz_questions',
      'daily_tips',
      'daily_challenges',
      'users',
      'auth_tokens',
      'admin_session_revocations',
      'user_completed_levels',
      'user_unlocked_regions',
      'user_badges',
      'user_daily_challenges',
      'purchases',
      'payment_orders',
      'shares',
    ];

    const requiredColumns: Array<[string, string]> = [
      ['app_config', 'schema_version'],
      ['app_config', 'unit_guidebooks'],
      ['levels', 'learning_meta'],
      ['daily_tips', 'order_index'],
      ['daily_challenges', 'order_index'],
      ['users', 'learning_state'],
      ['users', 'email'],
      ['users', 'password_hash'],
      ['auth_tokens', 'token'],
      ['admin_session_revocations', 'jti'],
      ['admin_session_revocations', 'expires_at'],
      ['payment_orders', 'order_id'],
      ['purchases', 'id'],
      ['shares', 'id'],
    ];

    let schemaVersion = 0;

    try {
      const [tablesRes, colsRes, idxRes, adminSessionPrivilegesRes, v5DataRes] = await Promise.all([
        pool.query<{ table_name: string }>(
          `SELECT table_name
           FROM information_schema.tables
           WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`
        ),
        pool.query<{ table_name: string; column_name: string }>(
          `SELECT table_name, column_name
           FROM information_schema.columns
           WHERE table_schema = 'public'`
        ),
        pool.query<{ indexname: string }>(
          `SELECT indexname
           FROM pg_indexes
           WHERE schemaname = 'public' AND indexname = 'users_email_lower_idx'`
        ),
        pool.query<{
          can_select: boolean;
          can_insert: boolean;
          can_update: boolean;
          can_delete: boolean;
        }>(
          `SELECT
             has_table_privilege(current_user, 'public.admin_session_revocations', 'SELECT') AS can_select,
             has_table_privilege(current_user, 'public.admin_session_revocations', 'INSERT') AS can_insert,
             has_table_privilege(current_user, 'public.admin_session_revocations', 'UPDATE') AS can_update,
             has_table_privilege(current_user, 'public.admin_session_revocations', 'DELETE') AS can_delete`
        ),
        pool.query<{
          schema_version: number;
          has_guidebooks: boolean;
          regions_count: number;
          levels_count: number;
          questions_count: number;
          tips_count: number;
          challenges_count: number;
        }>(
          `SELECT
             (SELECT schema_version FROM app_config WHERE id = 1 LIMIT 1) AS schema_version,
             (SELECT unit_guidebooks IS NOT NULL FROM app_config WHERE id = 1 LIMIT 1) AS has_guidebooks,
             (SELECT count(*)::int FROM regions) AS regions_count,
             (SELECT count(*)::int FROM levels) AS levels_count,
             (SELECT count(*)::int FROM quiz_questions) AS questions_count,
             (SELECT count(*)::int FROM daily_tips) AS tips_count,
             (SELECT count(*)::int FROM daily_challenges) AS challenges_count`
        ),
      ]);

      const presentTables = new Set(tablesRes.rows.map((r) => r.table_name));
      const missingTables = requiredTables.filter((t) => !presentTables.has(t));
      if (missingTables.length > 0) {
        throw new Error(
          `PostgreSQL database "${databaseName}" is missing required application tables (${missingTables.join(', ')}).`
        );
      }

      const presentCols = new Set(colsRes.rows.map((r) => `${r.table_name}.${r.column_name}`));
      const missingCols = requiredColumns
        .map(([tbl, col]) => `${tbl}.${col}`)
        .filter((key) => !presentCols.has(key));
      if (missingCols.length > 0) {
        throw new Error(
          `PostgreSQL database "${databaseName}" is missing required application columns (${missingCols.join(', ')}).`
        );
      }

      if (idxRes.rows.length === 0) {
        throw new Error(
          `PostgreSQL database "${databaseName}" is missing required index "users_email_lower_idx".`
        );
      }

      const adminSessionPrivileges = adminSessionPrivilegesRes.rows[0];
      if (
        !adminSessionPrivileges?.can_select ||
        !adminSessionPrivileges.can_insert ||
        !adminSessionPrivileges.can_update ||
        !adminSessionPrivileges.can_delete
      ) {
        throw new Error(
          `PostgreSQL runtime user "${currentUser}" lacks SELECT/INSERT/UPDATE/DELETE privileges on public.admin_session_revocations. Apply migration 0002 using the privileged migration account before deploying this revision.`
        );
      }

      const v5Row = v5DataRes.rows[0];
      schemaVersion = v5Row?.schema_version ?? 0;
      if (
        schemaVersion < 5 ||
        !v5Row?.has_guidebooks ||
        (v5Row?.regions_count ?? 0) < 6 ||
        (v5Row?.levels_count ?? 0) < 24 ||
        (v5Row?.questions_count ?? 0) < 120 ||
        (v5Row?.tips_count ?? 0) < 8 ||
        (v5Row?.challenges_count ?? 0) < 12
      ) {
        throw new Error(
          `PostgreSQL database "${databaseName}" Schema v5 data is incomplete (schema_version=${schemaVersion}, levels=${v5Row?.levels_count ?? 0}, questions=${v5Row?.questions_count ?? 0}).`
        );
      }
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.includes('Schema v5') ||
          error.message.includes('required application tables') ||
          error.message.includes('required application columns') ||
          error.message.includes('required index') ||
          error.message.includes('Refusing'))
      ) {
        throw error;
      }
      throw wrapDbError('verifyConnection(schemaCheck)', error);
    }

    return {
      driver: 'postgres',
      databaseName,
      currentUser,
      host: (process.env.SQL_HOST || '').trim(),
      schemaVerified: true,
      schemaVersion,
    };
  }

  /**
   * Lazily initializes default remote config and starter curriculum if the database
   * has not been seeded yet. Uses ON CONFLICT DO NOTHING so existing data is never overwritten.
   * Never invoked eagerly at module load time.
   */
  async ensureSeeded(): Promise<void> {
    if (this.seededVerified) return;
    if (this.seedPromise) {
      await this.seedPromise;
      return;
    }

    this.seedPromise = (async () => {
      try {
        // Also check for newly added seed IDs on an already-initialized database.
        // Every insert below uses ON CONFLICT DO NOTHING, so existing lesson content
        // and administrator edits are preserved; only missing records are added.
        const initial = createInitialDatabase();
        await this.dbClient.transaction(async (tx) => {
          await tx
            .insert(appConfig)
            .values({
              id: 1,
              schemaVersion: initial.config.schemaVersion,
              instagramHandle: initial.config.instagramHandle,
              instagramUrl: initial.config.instagramUrl,
              packageName: initial.config.packageName,
              ads: initial.config.ads,
              iap: initial.config.iap,
              levelTitles: initial.config.levelTitles,
              badges: initial.config.badges,
              unitGuidebooks: initial.config.unitGuidebooks ?? null,
              updatedAt: new Date(),
            })
            .onConflictDoNothing({ target: appConfig.id });

          if (initial.regions.length > 0) {
            await tx
              .insert(regions)
              .values(
                initial.regions.map((r) => ({
                  id: r.id,
                  orderIndex: r.orderIndex,
                  titleFa: r.titleFa,
                  titleEn: r.titleEn,
                  subtitleFa: r.subtitleFa,
                  descriptionFa: r.descriptionFa,
                  accentHex: r.accentHex,
                  mapNodeKey: r.mapNodeKey,
                  isPremium: r.isPremium,
                  requiredSku: r.requiredSku,
                }))
              )
              .onConflictDoNothing({ target: regions.id });
          }

          if (initial.levels.length > 0) {
            await tx
              .insert(levels)
              .values(
                initial.levels.map((l) => ({
                  id: l.id,
                  regionId: l.regionId,
                  orderIndex: l.orderIndex,
                  titleFa: l.titleFa,
                  titleEn: l.titleEn,
                  xpReward: l.xpReward,
                  estimatedMinutes: l.estimatedMinutes,
                  lesson: l.lesson,
                  learningMeta: {
                    contentVersion: l.contentVersion,
                    isCapstone: l.isCapstone,
                    difficulty: l.difficulty,
                    unitNumber: l.unitNumber,
                    unitTitleFa: l.unitTitleFa,
                    seasonNumber: l.seasonNumber,
                    seasonTitleFa: l.seasonTitleFa,
                    nodeType: l.nodeType,
                    prerequisiteLevelIds: l.prerequisiteLevelIds,
                    whyLearnFa: l.whyLearnFa,
                    unlocksNextFa: l.unlocksNextFa,
                    interactiveExercises: l.interactiveExercises,
                  },
                }))
              )
              .onConflictDoNothing({ target: levels.id });

            const questionRows = initial.levels.flatMap((lvl) =>
              lvl.questions.map((q, idx) => ({
                id: q.id,
                levelId: lvl.id,
                orderIndex: idx,
                questionFa: q.questionFa,
                questionEn: q.questionEn ?? null,
                optionsFa: q.optionsFa,
                optionsEn: q.optionsEn ?? null,
                correctIndex: q.correctIndex,
                explanationFa: q.explanationFa,
                hintFa: q.hintFa,
              }))
            );
            if (questionRows.length > 0) {
              await tx
                .insert(quizQuestions)
                .values(questionRows)
                .onConflictDoNothing({ target: quizQuestions.id });
            }
          }

          if (initial.dailyTips.length > 0) {
            await tx
              .insert(dailyTips)
              .values(
                initial.dailyTips.map((t, idx) => ({
                  id: t.id,
                  orderIndex: idx,
                  titleFa: t.titleFa,
                  tipFa: t.tipFa,
                  codeLanguage: t.codeLanguage,
                  codeSnippet: t.codeSnippet,
                  shareCaptionFa: t.shareCaptionFa,
                }))
              )
              .onConflictDoNothing({ target: dailyTips.id });
          }

          if (initial.dailyChallenges.length > 0) {
            await tx
              .insert(dailyChallenges)
              .values(
                initial.dailyChallenges.map((c, idx) => ({
                  id: c.id,
                  orderIndex: idx,
                  regionId: c.regionId,
                  xpBonus: c.xpBonus,
                  questionFa: c.questionFa,
                  codeSnippet: c.codeSnippet,
                  codeLanguage: c.codeLanguage,
                  optionsFa: c.optionsFa,
                  correctIndex: c.correctIndex,
                  explanationFa: c.explanationFa,
                }))
              )
              .onConflictDoNothing({ target: dailyChallenges.id });
          }
        });

        this.seededVerified = true;
      } catch (error) {
        this.seedPromise = null;
        throw wrapDbError('ensureSeeded', error);
      }
    })();

    await this.seedPromise;
  }

  private async hydrateUsers(
    userRows: Array<typeof users.$inferSelect>,
    executor: any = this.dbClient
  ): Promise<UserProfile[]> {
    if (userRows.length === 0) return [];
    const userIds = userRows.map((u) => u.userId);

    const [completedRows, unlockedRows, badgeRows, dailyRows] = await Promise.all([
      executor
        .select()
        .from(userCompletedLevels)
        .where(inArray(userCompletedLevels.userId, userIds))
        .orderBy(asc(userCompletedLevels.orderIndex), asc(userCompletedLevels.completedAt)),
      executor
        .select()
        .from(userUnlockedRegions)
        .where(inArray(userUnlockedRegions.userId, userIds))
        .orderBy(asc(userUnlockedRegions.orderIndex), asc(userUnlockedRegions.unlockedAt)),
      executor
        .select()
        .from(userBadges)
        .where(inArray(userBadges.userId, userIds))
        .orderBy(asc(userBadges.orderIndex), asc(userBadges.unlockedAt)),
      executor
        .select()
        .from(userDailyChallenges)
        .where(inArray(userDailyChallenges.userId, userIds))
        .orderBy(asc(userDailyChallenges.tehranDate)),
    ]);

    const completedMap = new Map<string, string[]>();
    for (const row of completedRows) {
      const list = completedMap.get(row.userId) ?? [];
      list.push(row.levelId);
      completedMap.set(row.userId, list);
    }

    const unlockedMap = new Map<string, string[]>();
    for (const row of unlockedRows) {
      const list = unlockedMap.get(row.userId) ?? [];
      list.push(row.regionId);
      unlockedMap.set(row.userId, list);
    }

    const badgeMap = new Map<string, string[]>();
    for (const row of badgeRows) {
      const list = badgeMap.get(row.userId) ?? [];
      list.push(row.badgeId);
      badgeMap.set(row.userId, list);
    }

    const dailyMap = new Map<string, string[]>();
    for (const row of dailyRows) {
      const list = dailyMap.get(row.userId) ?? [];
      list.push(row.tehranDate);
      dailyMap.set(row.userId, list);
    }

    return userRows.map((row) => {
      const profile: UserProfile = {
        userId: row.userId,
        deviceId: row.deviceId,
        displayName: row.displayName,
        xp: row.xp,
        streakDays: row.streakDays,
        bestStreakDays: row.bestStreakDays,
        lastActiveDateTehran: row.lastActiveDateTehran,
        completedLevelIds: completedMap.get(row.userId) ?? [],
        unlockedRegionIds: unlockedMap.get(row.userId) ?? [],
        unlockedBadgeIds: badgeMap.get(row.userId) ?? [],
        completedDailyChallengeDates: dailyMap.get(row.userId) ?? [],
        levelsCompletedSinceInterstitial: row.levelsCompletedSinceInterstitial,
        shareCount: row.shareCount,
        entitlements: {
          adFree: row.adFree,
          premiumRegionsUnlocked: row.premiumRegionsUnlocked,
        },
        settings: row.settings,
        ...(row.learningState ? { learningState: row.learningState } : {}),
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      };
      profile.entitlements = getEffectiveEntitlements(profile);
      if (row.email) {
        profile.email = row.email;
      }
      if (row.googleSubject) {
        profile.googleSubject = row.googleSubject;
      }
      if (row.passwordHash) {
        profile.passwordHash = row.passwordHash;
      }
      return profile;
    });
  }

  private async hydrateLevels(levelRows: Array<typeof levels.$inferSelect>): Promise<LevelRecord[]> {
    if (levelRows.length === 0) return [];
    const levelIds = levelRows.map((l) => l.id);
    const questionRows = await this.dbClient
      .select()
      .from(quizQuestions)
      .where(inArray(quizQuestions.levelId, levelIds))
      .orderBy(asc(quizQuestions.orderIndex));

    const questionMap = new Map<string, QuizQuestion[]>();
    for (const row of questionRows) {
      const list = questionMap.get(row.levelId) ?? [];
      list.push(mapQuestionRow(row));
      questionMap.set(row.levelId, list);
    }

    return levelRows.map((row) => ({
      id: row.id,
      regionId: row.regionId,
      orderIndex: row.orderIndex,
      titleFa: row.titleFa,
      titleEn: row.titleEn,
      xpReward: row.xpReward,
      estimatedMinutes: row.estimatedMinutes,
      ...(row.learningMeta ?? {}),
      lesson: row.lesson,
      questions: questionMap.get(row.id) ?? [],
    }));
  }

  async getHealthStats(): Promise<StorageHealthStats> {
    await this.ensureSeeded();
    try {
      const [
        configRows,
        regionCountRows,
        levelCountRows,
        questionCountRows,
        tipCountRows,
        userCountRows,
      ] = await Promise.all([
        this.dbClient.select({ schemaVersion: appConfig.schemaVersion }).from(appConfig).where(eq(appConfig.id, 1)).limit(1),
        this.dbClient.select({ value: count() }).from(regions),
        this.dbClient.select({ value: count() }).from(levels),
        this.dbClient.select({ value: count() }).from(quizQuestions),
        this.dbClient.select({ value: count() }).from(dailyTips),
        this.dbClient.select({ value: count() }).from(users),
      ]);

      return {
        schemaVersion: configRows[0]?.schemaVersion ?? 1,
        regionsCount: Number(regionCountRows[0]?.value ?? 0),
        levelsCount: Number(levelCountRows[0]?.value ?? 0),
        questionsCount: Number(questionCountRows[0]?.value ?? 0),
        dailyTipsCount: Number(tipCountRows[0]?.value ?? 0),
        usersCount: Number(userCountRows[0]?.value ?? 0),
      };
    } catch (error) {
      throw wrapDbError('getHealthStats', error);
    }
  }

  async getConfig(): Promise<AppRemoteConfig> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient.select().from(appConfig).where(eq(appConfig.id, 1)).limit(1);
      if (rows.length === 0) {
        return createInitialDatabase().config;
      }
      return mapConfigRow(rows[0]);
    } catch (error) {
      throw wrapDbError('getConfig', error);
    }
  }

  async saveConfig(config: AppRemoteConfig): Promise<AppRemoteConfig> {
    await this.ensureSeeded();
    try {
      const now = new Date();
      await this.dbClient
        .insert(appConfig)
        .values({
          id: 1,
          schemaVersion: config.schemaVersion,
          instagramHandle: config.instagramHandle,
          instagramUrl: config.instagramUrl,
          packageName: config.packageName,
          ads: config.ads,
          iap: config.iap,
          levelTitles: config.levelTitles,
          badges: config.badges,
          unitGuidebooks: config.unitGuidebooks ?? null,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: appConfig.id,
          set: {
            schemaVersion: config.schemaVersion,
            instagramHandle: config.instagramHandle,
            instagramUrl: config.instagramUrl,
            packageName: config.packageName,
            ads: config.ads,
            iap: config.iap,
            levelTitles: config.levelTitles,
            badges: config.badges,
            unitGuidebooks: config.unitGuidebooks ?? null,
            updatedAt: now,
          },
        });
      return config;
    } catch (error) {
      throw wrapDbError('saveConfig', error);
    }
  }

  async getRegions(): Promise<RegionRecord[]> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient.select().from(regions).orderBy(asc(regions.orderIndex));
      return rows.map(mapRegionRow);
    } catch (error) {
      throw wrapDbError('getRegions', error);
    }
  }

  async getRegionById(regionId: string): Promise<RegionRecord | null> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient.select().from(regions).where(eq(regions.id, regionId)).limit(1);
      return rows[0] ? mapRegionRow(rows[0]) : null;
    } catch (error) {
      throw wrapDbError('getRegionById', error);
    }
  }

  async getLevels(regionId?: string): Promise<LevelRecord[]> {
    await this.ensureSeeded();
    try {
      const rows = regionId
        ? await this.dbClient
            .select()
            .from(levels)
            .where(eq(levels.regionId, regionId))
            .orderBy(asc(levels.orderIndex))
        : await this.dbClient.select().from(levels).orderBy(asc(levels.orderIndex));
      return await this.hydrateLevels(rows);
    } catch (error) {
      throw wrapDbError('getLevels', error);
    }
  }

  async getLevelById(levelId: string): Promise<LevelRecord | null> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient.select().from(levels).where(eq(levels.id, levelId)).limit(1);
      if (rows.length === 0) return null;
      const hydrated = await this.hydrateLevels(rows);
      return hydrated[0] ?? null;
    } catch (error) {
      throw wrapDbError('getLevelById', error);
    }
  }

  async createLevel(level: LevelRecord): Promise<LevelRecord> {
    await this.ensureSeeded();
    try {
      await this.dbClient.transaction(async (tx) => {
        await tx.insert(levels).values({
          id: level.id,
          regionId: level.regionId,
          orderIndex: level.orderIndex,
          titleFa: level.titleFa,
          titleEn: level.titleEn,
          xpReward: level.xpReward,
          estimatedMinutes: level.estimatedMinutes,
          lesson: level.lesson,
          learningMeta: {
            contentVersion: level.contentVersion,
            isCapstone: level.isCapstone,
            difficulty: level.difficulty,
            unitNumber: level.unitNumber,
            unitTitleFa: level.unitTitleFa,
            seasonNumber: level.seasonNumber,
            seasonTitleFa: level.seasonTitleFa,
            nodeType: level.nodeType,
            prerequisiteLevelIds: level.prerequisiteLevelIds,
            whyLearnFa: level.whyLearnFa,
            unlocksNextFa: level.unlocksNextFa,
            interactiveExercises: level.interactiveExercises,
          },
        });

        if (level.questions.length > 0) {
          await tx.insert(quizQuestions).values(
            level.questions.map((q, idx) => ({
              id: q.id,
              levelId: level.id,
              orderIndex: idx,
              questionFa: q.questionFa,
              questionEn: q.questionEn ?? null,
              optionsFa: q.optionsFa,
              optionsEn: q.optionsEn ?? null,
              correctIndex: q.correctIndex,
              explanationFa: q.explanationFa,
              hintFa: q.hintFa,
            }))
          );
        }
      });
      return level;
    } catch (error) {
      throw wrapDbError('createLevel', error);
    }
  }

  async updateLevel(level: LevelRecord): Promise<LevelRecord> {
    await this.ensureSeeded();
    try {
      await this.dbClient.transaction(async (tx) => {
        await tx
          .update(levels)
          .set({
            regionId: level.regionId,
            orderIndex: level.orderIndex,
            titleFa: level.titleFa,
            titleEn: level.titleEn,
            xpReward: level.xpReward,
            estimatedMinutes: level.estimatedMinutes,
            lesson: level.lesson,
            learningMeta: {
              contentVersion: level.contentVersion,
              isCapstone: level.isCapstone,
              difficulty: level.difficulty,
              unitNumber: level.unitNumber,
              unitTitleFa: level.unitTitleFa,
              seasonNumber: level.seasonNumber,
              seasonTitleFa: level.seasonTitleFa,
              nodeType: level.nodeType,
              prerequisiteLevelIds: level.prerequisiteLevelIds,
              whyLearnFa: level.whyLearnFa,
              unlocksNextFa: level.unlocksNextFa,
              interactiveExercises: level.interactiveExercises,
            },
          })
          .where(eq(levels.id, level.id));

        await tx.delete(quizQuestions).where(eq(quizQuestions.levelId, level.id));
        if (level.questions.length > 0) {
          await tx.insert(quizQuestions).values(
            level.questions.map((q, idx) => ({
              id: q.id,
              levelId: level.id,
              orderIndex: idx,
              questionFa: q.questionFa,
              questionEn: q.questionEn ?? null,
              optionsFa: q.optionsFa,
              optionsEn: q.optionsEn ?? null,
              correctIndex: q.correctIndex,
              explanationFa: q.explanationFa,
              hintFa: q.hintFa,
            }))
          );
        }
      });
      return level;
    } catch (error) {
      throw wrapDbError('updateLevel', error);
    }
  }

  async deleteLevel(levelId: string): Promise<boolean> {
    await this.ensureSeeded();
    try {
      const deleted = await this.dbClient
        .delete(levels)
        .where(eq(levels.id, levelId))
        .returning({ id: levels.id });
      return deleted.length > 0;
    } catch (error) {
      throw wrapDbError('deleteLevel', error);
    }
  }

  async getDailyTips(): Promise<DailyTipRecord[]> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient
        .select()
        .from(dailyTips)
        .orderBy(asc(dailyTips.orderIndex), asc(dailyTips.id));
      return rows.map(mapDailyTipRow);
    } catch (error) {
      throw wrapDbError('getDailyTips', error);
    }
  }

  async createDailyTip(tip: DailyTipRecord): Promise<DailyTipRecord> {
    await this.ensureSeeded();
    try {
      const existing = await this.dbClient.select({ value: count() }).from(dailyTips);
      const nextOrder = Number(existing[0]?.value ?? 0);
      await this.dbClient.insert(dailyTips).values({
        id: tip.id,
        orderIndex: nextOrder,
        titleFa: tip.titleFa,
        tipFa: tip.tipFa,
        codeLanguage: tip.codeLanguage,
        codeSnippet: tip.codeSnippet,
        shareCaptionFa: tip.shareCaptionFa,
      });
      return tip;
    } catch (error) {
      throw wrapDbError('createDailyTip', error);
    }
  }

  async getDailyChallenges(): Promise<DailyChallengeRecord[]> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient
        .select()
        .from(dailyChallenges)
        .orderBy(asc(dailyChallenges.orderIndex), asc(dailyChallenges.id));
      return rows.map(mapDailyChallengeRow);
    } catch (error) {
      throw wrapDbError('getDailyChallenges', error);
    }
  }

  async getCurriculumBundle(regionId?: string): Promise<CurriculumBundle> {
    await this.ensureSeeded();
    try {
      const [config, allRegions, allLevels, allTips, allChallenges] = await Promise.all([
        this.getConfig(),
        this.getRegions(),
        this.getLevels(),
        this.getDailyTips(),
        this.getDailyChallenges(),
      ]);
      return buildCurriculumBundle(
        {
          config,
          regions: allRegions,
          levels: allLevels,
          dailyTips: allTips,
          dailyChallenges: allChallenges,
        },
        regionId
      );
    } catch (error) {
      throw wrapDbError('getCurriculumBundle', error);
    }
  }

  async listUsers(): Promise<UserProfile[]> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient.select().from(users).orderBy(asc(users.createdAt));
      return await this.hydrateUsers(rows);
    } catch (error) {
      throw wrapDbError('listUsers', error);
    }
  }

  async getUserById(userId: string): Promise<UserProfile | null> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient.select().from(users).where(eq(users.userId, userId)).limit(1);
      if (rows.length === 0) return null;
      const hydrated = await this.hydrateUsers(rows);
      return hydrated[0] ?? null;
    } catch (error) {
      throw wrapDbError('getUserById', error);
    }
  }

  async getUserByEmail(email: string): Promise<UserProfile | null> {
    await this.ensureSeeded();
    try {
      const normalized = email.trim().toLowerCase();
      if (!normalized) return null;
      const rows = await this.dbClient
        .select()
        .from(users)
        .where(sql`lower(trim(${users.email})) = ${normalized}`)
        .limit(1);
      if (rows.length === 0) return null;
      const hydrated = await this.hydrateUsers(rows);
      return hydrated[0] ?? null;
    } catch (error) {
      throw wrapDbError('getUserByEmail', error);
    }
  }

  async getUserByGoogleSubject(googleSubject: string): Promise<UserProfile | null> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient
        .select()
        .from(users)
        .where(eq(users.googleSubject, googleSubject))
        .limit(1);
      if (rows.length === 0) return null;
      const hydrated = await this.hydrateUsers(rows);
      return hydrated[0] ?? null;
    } catch (error) {
      throw wrapDbError('getUserByGoogleSubject', error);
    }
  }

  async linkGoogleAccount(
    userId: string,
    googleSubject: string,
    email: string,
    displayName?: string
  ): Promise<UserProfile> {
    await this.ensureSeeded();
    const normalizedEmail = email.trim().toLowerCase();

    try {
      await this.dbClient.transaction(async (tx) => {
        const targetRows = await tx
          .select()
          .from(users)
          .where(eq(users.userId, userId))
          .limit(1)
          .for('update');

        const target = targetRows[0];
        if (!target) {
          throw new Error('Google account conflict: target CodeLand account was not found.');
        }

        if (target.googleSubject && target.googleSubject !== googleSubject) {
          throw new Error('Google account conflict: this CodeLand account is linked to a different Google account.');
        }

        if (target.email && target.email.trim().toLowerCase() !== normalizedEmail) {
          throw new Error('Google account conflict: the Google email differs from this account email.');
        }

        const subjectOwners = await tx
          .select({ userId: users.userId })
          .from(users)
          .where(eq(users.googleSubject, googleSubject))
          .limit(1);

        if (subjectOwners[0] && subjectOwners[0].userId !== userId) {
          throw new Error('Google account conflict: this Google account is already linked to another CodeLand account.');
        }

        const emailOwners = await tx
          .select({ userId: users.userId })
          .from(users)
          .where(sql`lower(trim(${users.email})) = ${normalizedEmail}`)
          .limit(1);

        if (emailOwners[0] && emailOwners[0].userId !== userId) {
          throw new Error('Google account conflict: this email belongs to another CodeLand account.');
        }

        const safeDisplayName =
          (!target.displayName.trim() || target.displayName.trim() === 'کاشف کد') &&
          displayName?.trim()
            ? displayName.trim()
            : target.displayName;

        await tx
          .update(users)
          .set({
            googleSubject,
            email: normalizedEmail,
            displayName: safeDisplayName,
            updatedAt: new Date(),
          })
          .where(eq(users.userId, userId));
      });

      const linked = await this.getUserById(userId);
      if (!linked) {
        throw new Error('Google account conflict: linked CodeLand account could not be reloaded.');
      }
      return linked;
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      const code = (error as { code?: string })?.code;

      if (message.startsWith('Google account conflict:')) throw error;
      if (code === '23505') {
        throw new Error('Google account conflict: this Google identity or email is already linked to another account.');
      }
      throw wrapDbError('linkGoogleAccount', error);
    }
  }

  async getUserByDeviceId(deviceId: string): Promise<UserProfile | null> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient
        .select()
        .from(users)
        .where(eq(users.deviceId, deviceId))
        .limit(1);
      if (rows.length === 0) return null;
      const hydrated = await this.hydrateUsers(rows);
      return hydrated[0] ?? null;
    } catch (error) {
      throw wrapDbError('getUserByDeviceId', error);
    }
  }

  private async persistUserWithExecutor(executor: any, user: UserProfile): Promise<void> {
    const normalizedEmail = user.email ? user.email.trim().toLowerCase() : null;
    if (normalizedEmail) user.email = normalizedEmail;
    const createdAt = new Date(user.createdAt);
    const updatedAt = new Date(user.updatedAt);

    await executor
      .insert(users)
      .values({
        userId: user.userId,
        deviceId: user.deviceId,
        email: normalizedEmail,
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
        settings: user.settings,
        learningState: user.learningState ?? null,
        createdAt,
        updatedAt,
      })
      .onConflictDoUpdate({
        target: users.userId,
        set: {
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
          settings: user.settings,
          learningState: user.learningState ?? null,
          updatedAt,
        },
      });

    const uniqueCompletedLevels = Array.from(new Set(user.completedLevelIds));
    if (uniqueCompletedLevels.length > 0) {
      await executor
        .insert(userCompletedLevels)
        .values(uniqueCompletedLevels.map((levelId, idx) => ({
          userId: user.userId,
          levelId,
          orderIndex: idx,
        })))
        .onConflictDoNothing({
          target: [userCompletedLevels.userId, userCompletedLevels.levelId],
        });
    }

    const uniqueUnlockedRegions = Array.from(new Set(user.unlockedRegionIds));
    if (uniqueUnlockedRegions.length > 0) {
      await executor
        .insert(userUnlockedRegions)
        .values(uniqueUnlockedRegions.map((regionId, idx) => ({
          userId: user.userId,
          regionId,
          orderIndex: idx,
        })))
        .onConflictDoNothing({
          target: [userUnlockedRegions.userId, userUnlockedRegions.regionId],
        });
    }

    const uniqueBadges = Array.from(new Set(user.unlockedBadgeIds));
    if (uniqueBadges.length > 0) {
      await executor
        .insert(userBadges)
        .values(uniqueBadges.map((badgeId, idx) => ({
          userId: user.userId,
          badgeId,
          orderIndex: idx,
        })))
        .onConflictDoNothing({
          target: [userBadges.userId, userBadges.badgeId],
        });
    }

    const uniqueDailyDates = Array.from(new Set(user.completedDailyChallengeDates));
    if (uniqueDailyDates.length > 0) {
      await executor
        .insert(userDailyChallenges)
        .values(uniqueDailyDates.map((tehranDate) => ({
          userId: user.userId,
          tehranDate,
        })))
        .onConflictDoNothing({
          target: [userDailyChallenges.userId, userDailyChallenges.tehranDate],
        });
    }
  }

  async saveUser(user: UserProfile): Promise<UserProfile> {
    await this.ensureSeeded();
    try {
      await this.dbClient.transaction(async (tx) => {
        await this.persistUserWithExecutor(tx, user);
      });
      return user;
    } catch (error) {
      throw wrapDbError('saveUser', error);
    }
  }

  async createAuthToken(record: AuthTokenRecord): Promise<AuthTokenRecord> {
    await this.ensureSeeded();
    if (!Number.isFinite(Date.parse(record.createdAt)) || isAuthTokenExpired(record.expiresAt)) {
      throw new Error('Auth token record has an invalid or already expired timestamp.');
    }
    const now = new Date();
    try {
      await this.dbClient.transaction(async (tx) => {
        await tx.delete(authTokens).where(lte(authTokens.expiresAt, now));
        await tx
          .insert(authTokens)
          .values({
            token: record.token,
            userId: record.userId,
            createdAt: new Date(record.createdAt),
            expiresAt: new Date(record.expiresAt),
          })
          .onConflictDoUpdate({
            target: authTokens.token,
            set: {
              userId: record.userId,
              expiresAt: new Date(record.expiresAt),
            },
          });
      });
      return record;
    } catch (error) {
      throw wrapDbError('createAuthToken', error);
    }
  }

  async getAuthToken(token: string): Promise<AuthTokenRecord | null> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient
        .select()
        .from(authTokens)
        .where(eq(authTokens.token, token))
        .limit(1);
      if (rows.length === 0) return null;
      const row = rows[0];
      const createdAt =
        row.createdAt instanceof Date && Number.isFinite(row.createdAt.getTime())
          ? row.createdAt.toISOString()
          : '';
      const expiresAt =
        row.expiresAt instanceof Date && Number.isFinite(row.expiresAt.getTime())
          ? row.expiresAt.toISOString()
          : '';
      return {
        token: row.token,
        userId: row.userId,
        createdAt,
        expiresAt,
      };
    } catch (error) {
      throw wrapDbError('getAuthToken', error);
    }
  }

  async deleteAuthToken(token: string): Promise<void> {
    await this.ensureSeeded();
    try {
      await this.dbClient.delete(authTokens).where(eq(authTokens.token, token));
    } catch (error) {
      throw wrapDbError('deleteAuthToken', error);
    }
  }

  async rotateAuthToken(
    oldToken: string,
    expectedUserId: string,
    nextToken: AuthTokenRecord
  ): Promise<AuthTokenRecord | null> {
    await this.ensureSeeded();
    if (!oldToken || !expectedUserId || !nextToken?.token || nextToken.token === oldToken) {
      return null;
    }
    if (
      nextToken.userId !== expectedUserId ||
      !Number.isFinite(Date.parse(nextToken.createdAt)) ||
      isAuthTokenExpired(nextToken.expiresAt)
    ) {
      throw new Error('Replacement auth token is invalid or already expired.');
    }

    const now = new Date();
    try {
      return await this.dbClient.transaction(async (tx) => {
        const revoked = await tx
          .delete(authTokens)
          .where(
            and(
              eq(authTokens.token, oldToken),
              eq(authTokens.userId, expectedUserId),
              gt(authTokens.expiresAt, now)
            )
          )
          .returning({ token: authTokens.token });

        if (revoked.length === 0) {
          return null;
        }

        await tx.insert(authTokens).values({
          token: nextToken.token,
          userId: nextToken.userId,
          createdAt: new Date(nextToken.createdAt),
          expiresAt: new Date(nextToken.expiresAt),
        });

        return nextToken;
      });
    } catch (error) {
      throw wrapDbError('rotateAuthToken', error);
    }
  }

  async revokeAdminSessionJti(jti: string, expiresAt: string): Promise<void> {
    await this.ensureSeeded();
    const expires = new Date(expiresAt);
    if (!jti.trim() || !Number.isFinite(expires.getTime()) || expires.getTime() <= Date.now()) {
      return;
    }
    const now = new Date();
    try {
      await this.dbClient.transaction(async (tx) => {
        await tx.delete(adminSessionRevocations).where(lte(adminSessionRevocations.expiresAt, now));
        await tx
          .insert(adminSessionRevocations)
          .values({ jti, expiresAt: expires, revokedAt: now })
          .onConflictDoUpdate({
            target: adminSessionRevocations.jti,
            set: { expiresAt: expires, revokedAt: now },
          });
      });
    } catch (error) {
      throw wrapDbError('revokeAdminSessionJti', error);
    }
  }

  async isAdminSessionJtiRevoked(jti: string): Promise<boolean> {
    await this.ensureSeeded();
    if (!jti.trim()) return false;
    try {
      const rows = await this.dbClient
        .select({ jti: adminSessionRevocations.jti })
        .from(adminSessionRevocations)
        .where(and(
          eq(adminSessionRevocations.jti, jti),
          gt(adminSessionRevocations.expiresAt, new Date())
        ))
        .limit(1);
      return rows.length > 0;
    } catch (error) {
      throw wrapDbError('isAdminSessionJtiRevoked', error);
    }
  }

  async addPurchase(record: PurchaseVerificationRecord): Promise<PurchaseVerificationRecord> {
    await this.ensureSeeded();
    try {
      await this.dbClient
        .insert(purchases)
        .values({
          id: record.id,
          userId: record.userId,
          store: record.store,
          sku: record.sku,
          purchaseToken: record.purchaseToken,
          verified: record.verified,
          sandbox: record.sandbox,
          verifiedAt: new Date(record.verifiedAt),
        })
        .onConflictDoNothing({ target: purchases.id });
      return record;
    } catch (error) {
      throw wrapDbError('addPurchase', error);
    }
  }

  async listPurchases(userId?: string): Promise<PurchaseVerificationRecord[]> {
    await this.ensureSeeded();
    try {
      const rows = userId
        ? await this.dbClient
            .select()
            .from(purchases)
            .where(eq(purchases.userId, userId))
            .orderBy(desc(purchases.verifiedAt))
        : await this.dbClient.select().from(purchases).orderBy(desc(purchases.verifiedAt));
      return rows.map(mapPurchaseRow);
    } catch (error) {
      throw wrapDbError('listPurchases', error);
    }
  }

  async createPaymentOrder(record: PaymentOrderRecord): Promise<PaymentOrderRecord> {
    await this.ensureSeeded();
    try {
      await this.dbClient.insert(paymentOrders).values({
        orderId: record.orderId,
        userId: record.userId,
        skuId: record.skuId,
        amountToman: record.amountToman,
        currency: record.currency,
        gateway: record.gateway,
        authority: record.authority,
        checkoutUrl: record.checkoutUrl,
        status: record.status,
        sandbox: record.sandbox,
        refId: record.refId ?? null,
        createdAt: new Date(record.createdAt),
        verifiedAt: record.verifiedAt ? new Date(record.verifiedAt) : null,
      });
      return record;
    } catch (error) {
      throw wrapDbError('createPaymentOrder', error);
    }
  }

  async getPaymentOrderById(orderId: string): Promise<PaymentOrderRecord | null> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient.select().from(paymentOrders).where(eq(paymentOrders.orderId, orderId)).limit(1);
      return rows[0] ? mapPaymentOrderRow(rows[0]) : null;
    } catch (error) {
      throw wrapDbError('getPaymentOrderById', error);
    }
  }

  async getPaymentOrderByAuthority(authority: string): Promise<PaymentOrderRecord | null> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient
        .select()
        .from(paymentOrders)
        .where(eq(paymentOrders.authority, authority))
        .limit(1);
      return rows[0] ? mapPaymentOrderRow(rows[0]) : null;
    } catch (error) {
      throw wrapDbError('getPaymentOrderByAuthority', error);
    }
  }

  async updatePaymentOrder(record: PaymentOrderRecord): Promise<PaymentOrderRecord> {
    await this.ensureSeeded();
    try {
      const rows = await this.dbClient
        .update(paymentOrders)
        .set({
          userId: record.userId,
          skuId: record.skuId,
          amountToman: record.amountToman,
          currency: record.currency,
          gateway: record.gateway,
          authority: record.authority,
          checkoutUrl: record.checkoutUrl,
          status: record.status,
          sandbox: record.sandbox,
          refId: record.refId ?? null,
          createdAt: new Date(record.createdAt),
          verifiedAt: record.verifiedAt ? new Date(record.verifiedAt) : null,
        })
        .where(eq(paymentOrders.orderId, record.orderId))
        .returning();
      if (!rows[0]) throw new Error('Payment order update did not match an existing order.');
      return mapPaymentOrderRow(rows[0]);
    } catch (error) {
      throw wrapDbError('updatePaymentOrder', error);
    }
  }

  async completePaymentOrderWithUser(params: {
    orderId: string;
    expectedAuthority: string;
    userId: string;
    refId: string;
    verifiedAt: string;
    applyEntitlements: (user: UserProfile) => void;
  }): Promise<{ order: PaymentOrderRecord; user: UserProfile } | null> {
    await this.ensureSeeded();
    try {
      return await this.dbClient.transaction(async (tx) => {
        // Claim the order inside the same transaction as the user entitlement write.
        // The intermediate status is never committed: rollback restores 'pending'.
        const claimedRows = await tx
          .update(paymentOrders)
          .set({
            status: 'granting_entitlements',
            refId: params.refId,
            verifiedAt: new Date(params.verifiedAt),
          })
          .where(and(
            eq(paymentOrders.orderId, params.orderId),
            eq(paymentOrders.userId, params.userId),
            eq(paymentOrders.authority, params.expectedAuthority),
            eq(paymentOrders.status, 'pending')
          ))
          .returning();
        if (claimedRows.length === 0) return null;

        // Lock the user's row so two different successful payment orders for the
        // same account cannot overwrite each other's subscription/heart updates.
        const lockedUserRows = await tx
          .update(users)
          .set({ updatedAt: new Date(params.verifiedAt) })
          .where(eq(users.userId, params.userId))
          .returning();
        if (lockedUserRows.length === 0) {
          throw new Error('Payment owner no longer exists; entitlement grant was not committed.');
        }

        const hydrated = await this.hydrateUsers(lockedUserRows, tx);
        const currentUser = hydrated[0];
        if (!currentUser) {
          throw new Error('Payment owner could not be loaded; entitlement grant was not committed.');
        }

        params.applyEntitlements(currentUser);
        currentUser.updatedAt = params.verifiedAt;
        await this.persistUserWithExecutor(tx, currentUser);

        const completedRows = await tx
          .update(paymentOrders)
          .set({
            status: 'verified',
            refId: params.refId,
            verifiedAt: new Date(params.verifiedAt),
          })
          .where(and(
            eq(paymentOrders.orderId, params.orderId),
            eq(paymentOrders.status, 'granting_entitlements')
          ))
          .returning();
        if (completedRows.length === 0) {
          throw new Error('Payment order final status could not be committed.');
        }

        return {
          order: mapPaymentOrderRow(completedRows[0]),
          user: currentUser,
        };
      });
    } catch (error) {
      throw wrapDbError('completePaymentOrderWithUser', error);
    }
  }

  async claimPendingPaymentOrderStatus(params: {
    orderId: string;
    expectedAuthority?: string;
    nextStatus: 'verified' | 'failed';
    refId?: string | null;
    verifiedAt?: string | null;
  }): Promise<PaymentOrderRecord | null> {
    await this.ensureSeeded();
    try {
      const eligibleStatuses = params.nextStatus === 'failed'
        ? inArray(paymentOrders.status, ['pending', 'initializing'])
        : eq(paymentOrders.status, 'pending');
      const condition = params.expectedAuthority
        ? and(
            eq(paymentOrders.orderId, params.orderId),
            eligibleStatuses,
            eq(paymentOrders.authority, params.expectedAuthority)
          )
        : and(eq(paymentOrders.orderId, params.orderId), eligibleStatuses);

      const rows = await this.dbClient
        .update(paymentOrders)
        .set({
          status: params.nextStatus,
          refId: params.refId ?? null,
          verifiedAt: params.verifiedAt ? new Date(params.verifiedAt) : null,
        })
        .where(condition)
        .returning();

      return rows[0] ? mapPaymentOrderRow(rows[0]) : null;
    } catch (error) {
      throw wrapDbError('claimPendingPaymentOrderStatus', error);
    }
  }

  async listPaymentOrders(userId?: string): Promise<PaymentOrderRecord[]> {
    await this.ensureSeeded();
    try {
      const rows = userId
        ? await this.dbClient
            .select()
            .from(paymentOrders)
            .where(eq(paymentOrders.userId, userId))
            .orderBy(desc(paymentOrders.createdAt))
        : await this.dbClient.select().from(paymentOrders).orderBy(desc(paymentOrders.createdAt));
      return rows.map(mapPaymentOrderRow);
    } catch (error) {
      throw wrapDbError('listPaymentOrders', error);
    }
  }

  async addShare(record: ShareEventRecord): Promise<ShareEventRecord> {
    await this.ensureSeeded();
    try {
      const linkedUserId =
        record.userId && record.userId !== 'anonymous' ? record.userId : null;
      await this.dbClient
        .insert(shares)
        .values({
          id: record.id,
          userId: linkedUserId,
          cardType: record.cardType,
          referenceId: record.referenceId,
          instagramHandle: record.instagramHandle,
          createdAt: new Date(record.createdAt),
        })
        .onConflictDoNothing({ target: shares.id });
      return record;
    } catch (error) {
      throw wrapDbError('addShare', error);
    }
  }

  async listShares(userId?: string): Promise<ShareEventRecord[]> {
    await this.ensureSeeded();
    try {
      const rows = userId
        ? await this.dbClient
            .select()
            .from(shares)
            .where(eq(shares.userId, userId))
            .orderBy(desc(shares.createdAt))
        : await this.dbClient.select().from(shares).orderBy(desc(shares.createdAt));
      return rows.map(mapShareRow);
    } catch (error) {
      throw wrapDbError('listShares', error);
    }
  }

  async exportSnapshot(): Promise<CodeLandDatabase> {
    try {
      const [
        configRows,
        allRegions,
        allLevels,
        allTips,
        allChallenges,
        allUsersList,
        allTokenRows,
        allPurchases,
        allPayments,
        allShares,
      ] = await Promise.all([
        this.dbClient.select().from(appConfig).where(eq(appConfig.id, 1)).limit(1),
        this.dbClient.select().from(regions).orderBy(asc(regions.orderIndex)),
        this.dbClient.select().from(levels).orderBy(asc(levels.orderIndex)),
        this.dbClient.select().from(dailyTips).orderBy(asc(dailyTips.orderIndex), asc(dailyTips.id)),
        this.dbClient.select().from(dailyChallenges).orderBy(asc(dailyChallenges.orderIndex), asc(dailyChallenges.id)),
        this.dbClient.select().from(users).orderBy(asc(users.createdAt)),
        this.dbClient.select().from(authTokens),
        this.dbClient.select().from(purchases).orderBy(desc(purchases.verifiedAt)),
        this.dbClient.select().from(paymentOrders).orderBy(desc(paymentOrders.createdAt)),
        this.dbClient.select().from(shares).orderBy(desc(shares.createdAt)),
      ]);

      const [hydratedLevels, hydratedUsers] = await Promise.all([
        this.hydrateLevels(allLevels),
        this.hydrateUsers(allUsersList),
      ]);

      const usersRecord: Record<string, UserProfile> = {};
      for (const u of hydratedUsers) {
        usersRecord[u.userId] = u;
      }

      const tokensRecord: Record<string, AuthTokenRecord> = {};
      for (const t of allTokenRows) {
        tokensRecord[t.token] = {
          token: t.token,
          userId: t.userId,
          createdAt: t.createdAt.toISOString(),
          expiresAt: t.expiresAt.toISOString(),
        };
      }

      return {
        config: configRows[0] ? mapConfigRow(configRows[0]) : createInitialDatabase().config,
        regions: allRegions.map(mapRegionRow),
        levels: hydratedLevels,
        dailyTips: allTips.map(mapDailyTipRow),
        dailyChallenges: allChallenges.map(mapDailyChallengeRow),
        users: usersRecord,
        tokens: tokensRecord,
        purchases: allPurchases.map(mapPurchaseRow),
        payments: allPayments.map(mapPaymentOrderRow),
        shares: allShares.map(mapShareRow),
      };
    } catch (error) {
      throw wrapDbError('exportSnapshot', error);
    }
  }

  /**
   * Idempotently imports a full CodeLandDatabase snapshot into PostgreSQL inside a
   * single transaction. Preserves all existing IDs and relationships, uses upserts
   * so re-running never creates duplicates, and never deletes unrelated existing rows.
   */
  async importSnapshot(snapshot: CodeLandDatabase): Promise<SnapshotImportStats> {
    const stats: SnapshotImportStats = {
      regionsUpserted: 0,
      levelsUpserted: 0,
      questionsUpserted: 0,
      dailyTipsUpserted: 0,
      dailyChallengesUpserted: 0,
      usersUpserted: 0,
      tokensUpserted: 0,
      completedLevelsUpserted: 0,
      unlockedRegionsUpserted: 0,
      badgesUpserted: 0,
      dailyChallengeCompletionsUpserted: 0,
      purchasesUpserted: 0,
      sharesUpserted: 0,
      skippedOrphanedLevelIds: [],
      skippedOrphanedRegionIds: [],
      skippedOrphanedTokens: [],
      skippedOrphanedPurchases: [],
    };

    try {
      await this.dbClient.transaction(async (tx) => {
        // 1. App Config
        await tx
          .insert(appConfig)
          .values({
            id: 1,
            schemaVersion: snapshot.config.schemaVersion,
            instagramHandle: snapshot.config.instagramHandle,
            instagramUrl: snapshot.config.instagramUrl,
            packageName: snapshot.config.packageName,
            ads: snapshot.config.ads,
            iap: snapshot.config.iap,
            levelTitles: snapshot.config.levelTitles,
            badges: snapshot.config.badges,
            unitGuidebooks: snapshot.config.unitGuidebooks ?? null,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: appConfig.id,
            set: {
              schemaVersion: snapshot.config.schemaVersion,
              instagramHandle: snapshot.config.instagramHandle,
              instagramUrl: snapshot.config.instagramUrl,
              packageName: snapshot.config.packageName,
              ads: snapshot.config.ads,
              iap: snapshot.config.iap,
              levelTitles: snapshot.config.levelTitles,
              badges: snapshot.config.badges,
              unitGuidebooks: snapshot.config.unitGuidebooks ?? null,
              updatedAt: new Date(),
            },
          });

        // 2. Regions
        for (const region of snapshot.regions) {
          await tx
            .insert(regions)
            .values({
              id: region.id,
              orderIndex: region.orderIndex,
              titleFa: region.titleFa,
              titleEn: region.titleEn,
              subtitleFa: region.subtitleFa,
              descriptionFa: region.descriptionFa,
              accentHex: region.accentHex,
              mapNodeKey: region.mapNodeKey,
              isPremium: region.isPremium,
              requiredSku: region.requiredSku,
            })
            .onConflictDoUpdate({
              target: regions.id,
              set: {
                orderIndex: region.orderIndex,
                titleFa: region.titleFa,
                titleEn: region.titleEn,
                subtitleFa: region.subtitleFa,
                descriptionFa: region.descriptionFa,
                accentHex: region.accentHex,
                mapNodeKey: region.mapNodeKey,
                isPremium: region.isPremium,
                requiredSku: region.requiredSku,
              },
            });
          stats.regionsUpserted += 1;
        }

        // 3. Levels & Quiz Questions
        for (const level of snapshot.levels) {
          const meta = {
            contentVersion: level.contentVersion,
            isCapstone: level.isCapstone,
            difficulty: level.difficulty,
            unitNumber: level.unitNumber,
            unitTitleFa: level.unitTitleFa,
            seasonNumber: level.seasonNumber,
            seasonTitleFa: level.seasonTitleFa,
            nodeType: level.nodeType,
            prerequisiteLevelIds: level.prerequisiteLevelIds,
            whyLearnFa: level.whyLearnFa,
            unlocksNextFa: level.unlocksNextFa,
            interactiveExercises: level.interactiveExercises,
          };
          await tx
            .insert(levels)
            .values({
              id: level.id,
              regionId: level.regionId,
              orderIndex: level.orderIndex,
              titleFa: level.titleFa,
              titleEn: level.titleEn,
              xpReward: level.xpReward,
              estimatedMinutes: level.estimatedMinutes,
              lesson: level.lesson,
              learningMeta: meta,
            })
            .onConflictDoUpdate({
              target: levels.id,
              set: {
                regionId: level.regionId,
                orderIndex: level.orderIndex,
                titleFa: level.titleFa,
                titleEn: level.titleEn,
                xpReward: level.xpReward,
                estimatedMinutes: level.estimatedMinutes,
                lesson: level.lesson,
                learningMeta: meta,
              },
            });
          stats.levelsUpserted += 1;

          for (let qIdx = 0; qIdx < level.questions.length; qIdx += 1) {
            const q = level.questions[qIdx];
            await tx
              .insert(quizQuestions)
              .values({
                id: q.id,
                levelId: level.id,
                orderIndex: qIdx,
                questionFa: q.questionFa,
                questionEn: q.questionEn ?? null,
                optionsFa: q.optionsFa,
                optionsEn: q.optionsEn ?? null,
                correctIndex: q.correctIndex,
                explanationFa: q.explanationFa,
                hintFa: q.hintFa,
              })
              .onConflictDoUpdate({
                target: quizQuestions.id,
                set: {
                  levelId: level.id,
                  orderIndex: qIdx,
                  questionFa: q.questionFa,
                  questionEn: q.questionEn ?? null,
                  optionsFa: q.optionsFa,
                  optionsEn: q.optionsEn ?? null,
                  correctIndex: q.correctIndex,
                  explanationFa: q.explanationFa,
                  hintFa: q.hintFa,
                },
              });
            stats.questionsUpserted += 1;
          }
        }

        // 4. Daily Tips
        for (let idx = 0; idx < snapshot.dailyTips.length; idx += 1) {
          const tip = snapshot.dailyTips[idx];
          await tx
            .insert(dailyTips)
            .values({
              id: tip.id,
              orderIndex: idx,
              titleFa: tip.titleFa,
              tipFa: tip.tipFa,
              codeLanguage: tip.codeLanguage,
              codeSnippet: tip.codeSnippet,
              shareCaptionFa: tip.shareCaptionFa,
            })
            .onConflictDoUpdate({
              target: dailyTips.id,
              set: {
                orderIndex: idx,
                titleFa: tip.titleFa,
                tipFa: tip.tipFa,
                codeLanguage: tip.codeLanguage,
                codeSnippet: tip.codeSnippet,
                shareCaptionFa: tip.shareCaptionFa,
              },
            });
          stats.dailyTipsUpserted += 1;
        }

        // 5. Daily Challenges
        for (let idx = 0; idx < snapshot.dailyChallenges.length; idx += 1) {
          const ch = snapshot.dailyChallenges[idx];
          await tx
            .insert(dailyChallenges)
            .values({
              id: ch.id,
              orderIndex: idx,
              regionId: ch.regionId,
              xpBonus: ch.xpBonus,
              questionFa: ch.questionFa,
              codeSnippet: ch.codeSnippet,
              codeLanguage: ch.codeLanguage,
              optionsFa: ch.optionsFa,
              correctIndex: ch.correctIndex,
              explanationFa: ch.explanationFa,
            })
            .onConflictDoUpdate({
              target: dailyChallenges.id,
              set: {
                orderIndex: idx,
                regionId: ch.regionId,
                xpBonus: ch.xpBonus,
                questionFa: ch.questionFa,
                codeSnippet: ch.codeSnippet,
                codeLanguage: ch.codeLanguage,
                optionsFa: ch.optionsFa,
                correctIndex: ch.correctIndex,
                explanationFa: ch.explanationFa,
              },
            });
          stats.dailyChallengesUpserted += 1;
        }

        // Collect all valid IDs present in DB for FK validation
        const [dbRegionRows, dbLevelRows] = await Promise.all([
          tx.select({ id: regions.id }).from(regions),
          tx.select({ id: levels.id }).from(levels),
        ]);
        const validRegionIds = new Set(dbRegionRows.map((r) => r.id));
        const validLevelIds = new Set(dbLevelRows.map((l) => l.id));

        // 6. Users & Progress Join Tables
        const userList = Object.values(snapshot.users);
        for (const user of userList) {
          await tx
            .insert(users)
            .values({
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
            })
            .onConflictDoUpdate({
              target: users.userId,
              set: {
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
                updatedAt: new Date(user.updatedAt),
              },
            });
          stats.usersUpserted += 1;

          const uniqueCompleted = Array.from(new Set(user.completedLevelIds));
          for (let idx = 0; idx < uniqueCompleted.length; idx += 1) {
            const levelId = uniqueCompleted[idx];
            if (!validLevelIds.has(levelId)) {
              stats.skippedOrphanedLevelIds.push({ userId: user.userId, levelId });
              continue;
            }
            await tx
              .insert(userCompletedLevels)
              .values({ userId: user.userId, levelId, orderIndex: idx })
              .onConflictDoUpdate({
                target: [userCompletedLevels.userId, userCompletedLevels.levelId],
                set: { orderIndex: idx },
              });
            stats.completedLevelsUpserted += 1;
          }

          const uniqueRegions = Array.from(new Set(user.unlockedRegionIds));
          for (let idx = 0; idx < uniqueRegions.length; idx += 1) {
            const regionId = uniqueRegions[idx];
            if (!validRegionIds.has(regionId)) {
              stats.skippedOrphanedRegionIds.push({ userId: user.userId, regionId });
              continue;
            }
            await tx
              .insert(userUnlockedRegions)
              .values({ userId: user.userId, regionId, orderIndex: idx })
              .onConflictDoUpdate({
                target: [userUnlockedRegions.userId, userUnlockedRegions.regionId],
                set: { orderIndex: idx },
              });
            stats.unlockedRegionsUpserted += 1;
          }

          const uniqueBadges = Array.from(new Set(user.unlockedBadgeIds));
          for (let idx = 0; idx < uniqueBadges.length; idx += 1) {
            const badgeId = uniqueBadges[idx];
            await tx
              .insert(userBadges)
              .values({ userId: user.userId, badgeId, orderIndex: idx })
              .onConflictDoUpdate({
                target: [userBadges.userId, userBadges.badgeId],
                set: { orderIndex: idx },
              });
            stats.badgesUpserted += 1;
          }

          const uniqueDates = Array.from(new Set(user.completedDailyChallengeDates));
          for (const tehranDate of uniqueDates) {
            await tx
              .insert(userDailyChallenges)
              .values({ userId: user.userId, tehranDate })
              .onConflictDoNothing({
                target: [userDailyChallenges.userId, userDailyChallenges.tehranDate],
              });
            stats.dailyChallengeCompletionsUpserted += 1;
          }
        }

        const dbUserRows = await tx.select({ userId: users.userId }).from(users);
        const validUserIds = new Set(dbUserRows.map((u) => u.userId));

        // 7. Auth Tokens
        for (const tokenRec of Object.values(snapshot.tokens)) {
          if (!validUserIds.has(tokenRec.userId)) {
            stats.skippedOrphanedTokens.push({ token: tokenRec.token, userId: tokenRec.userId });
            continue;
          }
          await tx
            .insert(authTokens)
            .values({
              token: tokenRec.token,
              userId: tokenRec.userId,
              createdAt: new Date(tokenRec.createdAt),
              expiresAt: new Date(tokenRec.expiresAt),
            })
            .onConflictDoUpdate({
              target: authTokens.token,
              set: {
                userId: tokenRec.userId,
                expiresAt: new Date(tokenRec.expiresAt),
              },
            });
          stats.tokensUpserted += 1;
        }

        // 8. Purchases
        for (const purchase of snapshot.purchases) {
          if (!validUserIds.has(purchase.userId)) {
            stats.skippedOrphanedPurchases.push({ id: purchase.id, userId: purchase.userId });
            continue;
          }
          await tx
            .insert(purchases)
            .values({
              id: purchase.id,
              userId: purchase.userId,
              store: purchase.store,
              sku: purchase.sku,
              purchaseToken: purchase.purchaseToken,
              verified: purchase.verified,
              sandbox: purchase.sandbox,
              verifiedAt: new Date(purchase.verifiedAt),
            })
            .onConflictDoUpdate({
              target: purchases.id,
              set: {
                verified: purchase.verified,
                sandbox: purchase.sandbox,
                verifiedAt: new Date(purchase.verifiedAt),
              },
            });
          stats.purchasesUpserted += 1;
        }

        // 8b. Payment Orders
        for (const order of snapshot.payments ?? []) {
          if (!validUserIds.has(order.userId)) {
            continue;
          }
          await tx
            .insert(paymentOrders)
            .values({
              orderId: order.orderId,
              userId: order.userId,
              skuId: order.skuId,
              amountToman: order.amountToman,
              currency: order.currency,
              gateway: order.gateway,
              authority: order.authority,
              checkoutUrl: order.checkoutUrl,
              status: order.status,
              sandbox: order.sandbox,
              refId: order.refId ?? null,
              createdAt: new Date(order.createdAt),
              verifiedAt: order.verifiedAt ? new Date(order.verifiedAt) : null,
            })
            .onConflictDoUpdate({
              target: paymentOrders.orderId,
              set: {
                status: order.status,
                refId: order.refId ?? null,
                verifiedAt: order.verifiedAt ? new Date(order.verifiedAt) : null,
              },
            });
        }

        // 9. Shares (map 'anonymous' or missing userId -> null to preserve FK integrity)
        for (const share of snapshot.shares) {
          const linkedUserId =
            share.userId && share.userId !== 'anonymous' && validUserIds.has(share.userId)
              ? share.userId
              : null;
          await tx
            .insert(shares)
            .values({
              id: share.id,
              userId: linkedUserId,
              cardType: share.cardType,
              referenceId: share.referenceId,
              instagramHandle: share.instagramHandle,
              createdAt: new Date(share.createdAt),
            })
            .onConflictDoNothing({ target: shares.id });
          stats.sharesUpserted += 1;
        }
      });

      this.seededVerified = true;
      return stats;
    } catch (error) {
      throw wrapDbError('importSnapshot', error);
    }
  }
}
