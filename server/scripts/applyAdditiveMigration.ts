import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { eq } from 'drizzle-orm';
import type { CodeLandDatabase } from '../../src/shared/codelandTypes.ts';
import {
  createPool,
  db,
  PRODUCTION_DATABASE_NAME,
  resolveTargetDatabase,
} from '../../src/db/index.ts';
import {
  appConfig,
  dailyChallenges,
  dailyTips,
  levels,
  quizQuestions,
  regions,
} from '../../src/db/schema.ts';
import { createInitialDatabase } from '../seedData.ts';
import { PostgresStorageAdapter } from '../storage/PostgresStorageAdapter.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface MigrationCliOptions {
  backupOnly: boolean;
  importJsonPath: string | null;
  migrationSqlPath: string;
}

function parseCliArgs(argv: string[]): MigrationCliOptions {
  let backupOnly = false;
  let importJsonPath: string | null = null;
  let migrationSqlPath = path.resolve(
    __dirname,
    '..',
    'migrations',
    '0001_additive_production_upgrade.sql'
  );

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--backup-only') {
      backupOnly = true;
    } else if (arg === '--import-json' && argv[i + 1]) {
      importJsonPath = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (arg === '--sql' && argv[i + 1]) {
      migrationSqlPath = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    }
  }

  return { backupOnly, importJsonPath, migrationSqlPath };
}

function assertProductionTargetDatabase(): { databaseName: string; expectedDatabase: string } {
  const missing = ['SQL_HOST', 'SQL_USER', 'SQL_PASSWORD'].filter(
    (key) => !(process.env[key] || '').trim()
  );
  if (missing.length > 0) {
    throw new Error(
      `Missing required PostgreSQL environment variables: ${missing.join(', ')}. ` +
        'Additive production migration never falls back to local JSON or development databases.'
    );
  }

  const databaseName = resolveTargetDatabase();
  const expectedDatabase = PRODUCTION_DATABASE_NAME;

  if (databaseName === 'cloud_sql_development_database' || databaseName !== expectedDatabase) {
    throw new Error(
      `Refusing migration: CODELAND_TARGET_DB resolved to "${databaseName}", expected "${expectedDatabase}". ` +
        'Never run production migration against cloud_sql_development_database or an unverified database.'
    );
  }

  return { databaseName, expectedDatabase };
}

export function assertSqlIsStrictlyAdditive(sqlText: string): void {
  const forbiddenPatterns: Array<{ label: string; regex: RegExp }> = [
    { label: 'DROP TABLE', regex: /\bDROP\s+TABLE\b/i },
    { label: 'DROP COLUMN', regex: /\bDROP\s+COLUMN\b/i },
    { label: 'TRUNCATE', regex: /\bTRUNCATE\b/i },
    { label: 'DELETE FROM', regex: /\bDELETE\s+FROM\b/i },
  ];

  for (const check of forbiddenPatterns) {
    if (check.regex.test(sqlText)) {
      throw new Error(
        `Safety check failed: migration SQL contains potentially destructive statement "${check.label}".`
      );
    }
  }
}

async function createPreMigrationSqlBackup(databaseName: string): Promise<{
  backupPath: string;
  tableCounts: Record<string, number>;
}> {
  const pool = createPool();
  const tablesRes = await pool.query<{ table_name: string }>(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
     ORDER BY table_name`
  );

  const tables: Record<string, unknown[]> = {};
  const tableCounts: Record<string, number> = {};

  for (const row of tablesRes.rows) {
    const tableName = row.table_name;
    if (!/^[a-z0-9_]+$/i.test(tableName)) continue;
    const dataRes = await pool.query(`SELECT * FROM "${tableName}"`);
    tables[tableName] = dataRes.rows;
    tableCounts[tableName] = dataRes.rows.length;
  }

  const backupsDir = path.resolve(process.cwd(), 'backups');
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupsDir, `pre-migration.${databaseName}.${stamp}.json`);

  const payload = {
    capturedAt: new Date().toISOString(),
    databaseName,
    host: (process.env.SQL_HOST || '').trim(),
    tableCounts,
    tables,
  };

  fs.writeFileSync(backupPath, JSON.stringify(payload, null, 2), 'utf8');
  return { backupPath, tableCounts };
}

async function applyAdditiveDdl(sqlPath: string): Promise<void> {
  if (!fs.existsSync(sqlPath)) {
    throw new Error(`Additive migration SQL file not found: ${sqlPath}`);
  }
  const sqlText = fs.readFileSync(sqlPath, 'utf8');
  assertSqlIsStrictlyAdditive(sqlText);

  const pool = createPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sqlText);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

async function upsertAdditiveCurriculumAndConfig(): Promise<void> {
  const initial = createInitialDatabase();
  const now = new Date();

  await db.transaction(async (tx) => {
    const existingCfg = await tx
      .select()
      .from(appConfig)
      .where(eq(appConfig.id, 1))
      .limit(1);

    const prevCfg = existingCfg[0];
    const resolvedHandle =
      prevCfg && prevCfg.instagramHandle && prevCfg.instagramHandle !== '@YOUR_HANDLE'
        ? prevCfg.instagramHandle
        : initial.config.instagramHandle;
    const resolvedUrl =
      prevCfg &&
      prevCfg.instagramUrl &&
      prevCfg.instagramUrl !== 'https://instagram.com/YOUR_HANDLE'
        ? prevCfg.instagramUrl
        : initial.config.instagramUrl;

    const existingSkus = Array.isArray(prevCfg?.iap?.skus) ? prevCfg.iap.skus : [];
    const skuMap = new Map(existingSkus.map((s) => [s.sku, s]));
    for (const seedSku of initial.config.iap.skus) {
      if (!skuMap.has(seedSku.sku)) {
        skuMap.set(seedSku.sku, seedSku);
      }
    }

    const mergedConfig = {
      schemaVersion: Math.max(prevCfg?.schemaVersion ?? 1, initial.config.schemaVersion),
      instagramHandle: resolvedHandle,
      instagramUrl: resolvedUrl,
      packageName: prevCfg?.packageName || initial.config.packageName,
      ads: prevCfg?.ads ?? initial.config.ads,
      iap: {
        supportedStores:
          prevCfg?.iap?.supportedStores ?? initial.config.iap.supportedStores,
        skus: [...skuMap.values()],
      },
      levelTitles:
        Array.isArray(prevCfg?.levelTitles) && prevCfg.levelTitles.length > 0
          ? prevCfg.levelTitles
          : initial.config.levelTitles,
      badges:
        Array.isArray(prevCfg?.badges) && prevCfg.badges.length > 0
          ? prevCfg.badges
          : initial.config.badges,
      unitGuidebooks: initial.config.unitGuidebooks ?? null,
      updatedAt: now,
    };

    await tx
      .insert(appConfig)
      .values({ id: 1, ...mergedConfig })
      .onConflictDoUpdate({
        target: appConfig.id,
        set: mergedConfig,
      });

    for (const r of initial.regions) {
      await tx
        .insert(regions)
        .values({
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
        })
        .onConflictDoUpdate({
          target: regions.id,
          set: {
            orderIndex: r.orderIndex,
            titleFa: r.titleFa,
            titleEn: r.titleEn,
            subtitleFa: r.subtitleFa,
            descriptionFa: r.descriptionFa,
            accentHex: r.accentHex,
            mapNodeKey: r.mapNodeKey,
            isPremium: r.isPremium,
            requiredSku: r.requiredSku,
          },
        });
    }

    for (const lvl of initial.levels) {
      const learningMeta = {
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
      };
      await tx
        .insert(levels)
        .values({
          id: lvl.id,
          regionId: lvl.regionId,
          orderIndex: lvl.orderIndex,
          titleFa: lvl.titleFa,
          titleEn: lvl.titleEn,
          xpReward: lvl.xpReward,
          estimatedMinutes: lvl.estimatedMinutes,
          lesson: lvl.lesson,
          learningMeta,
        })
        .onConflictDoUpdate({
          target: levels.id,
          set: {
            regionId: lvl.regionId,
            orderIndex: lvl.orderIndex,
            titleFa: lvl.titleFa,
            titleEn: lvl.titleEn,
            xpReward: lvl.xpReward,
            estimatedMinutes: lvl.estimatedMinutes,
            lesson: lvl.lesson,
            learningMeta,
          },
        });

      for (let idx = 0; idx < lvl.questions.length; idx += 1) {
        const q = lvl.questions[idx];
        await tx
          .insert(quizQuestions)
          .values({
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
          })
          .onConflictDoUpdate({
            target: quizQuestions.id,
            set: {
              levelId: lvl.id,
              orderIndex: idx,
              questionFa: q.questionFa,
              questionEn: q.questionEn ?? null,
              optionsFa: q.optionsFa,
              optionsEn: q.optionsEn ?? null,
              correctIndex: q.correctIndex,
              explanationFa: q.explanationFa,
              hintFa: q.hintFa,
            },
          });
      }
    }

    for (let idx = 0; idx < initial.dailyTips.length; idx += 1) {
      const tip = initial.dailyTips[idx];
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
    }

    for (let idx = 0; idx < initial.dailyChallenges.length; idx += 1) {
      const challenge = initial.dailyChallenges[idx];
      await tx
        .insert(dailyChallenges)
        .values({
          id: challenge.id,
          orderIndex: idx,
          regionId: challenge.regionId,
          xpBonus: challenge.xpBonus,
          questionFa: challenge.questionFa,
          codeSnippet: challenge.codeSnippet,
          codeLanguage: challenge.codeLanguage,
          optionsFa: challenge.optionsFa,
          correctIndex: challenge.correctIndex,
          explanationFa: challenge.explanationFa,
        })
        .onConflictDoUpdate({
          target: dailyChallenges.id,
          set: {
            orderIndex: idx,
            regionId: challenge.regionId,
            xpBonus: challenge.xpBonus,
            questionFa: challenge.questionFa,
            codeSnippet: challenge.codeSnippet,
            codeLanguage: challenge.codeLanguage,
            optionsFa: challenge.optionsFa,
            correctIndex: challenge.correctIndex,
            explanationFa: challenge.explanationFa,
          },
        });
    }
  });
}

async function main() {
  const options = parseCliArgs(process.argv.slice(2));
  const { databaseName } = assertProductionTargetDatabase();

  console.log(`[migration] Target production PostgreSQL database: ${databaseName}`);
  console.log('[migration] Step 1/4: Creating full pre-migration SQL backup snapshot...');
  const backup = await createPreMigrationSqlBackup(databaseName);
  console.log(`[migration] Backup saved: ${backup.backupPath}`);
  console.log('[migration] Pre-migration table counts:', JSON.stringify(backup.tableCounts, null, 2));

  if (options.backupOnly) {
    console.log('[migration] --backup-only requested; stopping before DDL/curriculum changes.');
    return;
  }

  console.log(`[migration] Step 2/4: Applying safe additive DDL (${options.migrationSqlPath})...`);
  await applyAdditiveDdl(options.migrationSqlPath);

  console.log('[migration] Step 3/4: Upserting additive Schema v5 config & curriculum without touching existing users...');
  await upsertAdditiveCurriculumAndConfig();

  const adapter = new PostgresStorageAdapter();
  if (options.importJsonPath) {
    if (!fs.existsSync(options.importJsonPath)) {
      throw new Error(`--import-json file not found: ${options.importJsonPath}`);
    }
    console.log(`[migration] Importing legacy JSON snapshot idempotently: ${options.importJsonPath}`);
    const parsed = JSON.parse(fs.readFileSync(options.importJsonPath, 'utf8')) as CodeLandDatabase;
    for (const user of Object.values(parsed.users || {})) {
      if (user.email) {
        user.email = user.email.trim().toLowerCase();
      }
    }
    const importStats = await adapter.importSnapshot(parsed);
    console.log('[migration] Legacy JSON import stats:', JSON.stringify(importStats, null, 2));
  }

  console.log('[migration] Step 4/4: Verifying schema integrity & preserving user row counts...');
  const conn = await adapter.verifyConnection({
    expectedDatabase: databaseName,
    expectedUser: (process.env.SQL_USER || '').trim(),
  });
  const postStats = await adapter.getHealthStats();

  const preUsers = backup.tableCounts.users ?? 0;
  if (postStats.usersCount < preUsers) {
    throw new Error(
      `Data integrity violation: post-migration users count (${postStats.usersCount}) is less than pre-migration count (${preUsers}).`
    );
  }

  console.log('[migration] Verification passed:', JSON.stringify({ conn, postStats }, null, 2));
}

const isDirectExecution =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  main()
    .catch((err) => {
      console.error('[migration] FAILED:', err instanceof Error ? err.message : err);
      process.exitCode = 1;
    })
    .finally(async () => {
      const pool = createPool();
      await pool.end().catch(() => undefined);
    });
}
