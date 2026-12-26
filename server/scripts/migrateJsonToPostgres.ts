import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import type { CodeLandDatabase } from '../../src/shared/codelandTypes.ts';
import {
  createPool,
  PRODUCTION_DATABASE_NAME,
  resolveTargetDatabase,
} from '../../src/db/index.ts';
import { createInitialDatabase } from '../seedData.ts';
import { PostgresStorageAdapter } from '../storage/PostgresStorageAdapter.ts';

dotenv.config();

interface CliOptions {
  sourcePath: string;
  verifyOnly: boolean;
  skipBackup: boolean;
}

export interface VerificationReport {
  ok: boolean;
  counts: {
    entity: string;
    source: number;
    postgres: number;
    matched: boolean;
  }[];
  mismatches: string[];
}

function parseArgs(argv: string[]): CliOptions {
  let sourcePath = path.resolve(process.cwd(), 'data', 'codeland-db.json');
  let verifyOnly = false;
  let skipBackup = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--source' && argv[i + 1]) {
      sourcePath = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (arg === '--verify-only') {
      verifyOnly = true;
    } else if (arg === '--no-backup') {
      skipBackup = true;
    }
  }

  return { sourcePath, verifyOnly, skipBackup };
}

export function readSourceJsonReadOnly(sourcePath: string): CodeLandDatabase {
  if (!fs.existsSync(sourcePath)) {
    throw new Error(
      `Source JSON file not found at ${sourcePath}. Provide --source <path> or ensure data/codeland-db.json exists.`
    );
  }
  const raw = fs.readFileSync(sourcePath, 'utf8');
  const parsed = JSON.parse(raw) as Partial<CodeLandDatabase>;
  const fallback = createInitialDatabase();
  return {
    config: parsed.config ?? fallback.config,
    regions: Array.isArray(parsed.regions) && parsed.regions.length > 0 ? parsed.regions : fallback.regions,
    levels: Array.isArray(parsed.levels) && parsed.levels.length > 0 ? parsed.levels : fallback.levels,
    dailyTips:
      Array.isArray(parsed.dailyTips) && parsed.dailyTips.length > 0 ? parsed.dailyTips : fallback.dailyTips,
    dailyChallenges:
      Array.isArray(parsed.dailyChallenges) && parsed.dailyChallenges.length > 0
        ? parsed.dailyChallenges
        : fallback.dailyChallenges,
    users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
    tokens: parsed.tokens && typeof parsed.tokens === 'object' ? parsed.tokens : {},
    purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
    payments: Array.isArray(parsed.payments) ? parsed.payments : [],
    shares: Array.isArray(parsed.shares) ? parsed.shares : [],
  };
}

function createTimestampedBackup(sourcePath: string): string {
  const backupsDir = path.resolve(process.cwd(), 'backups');
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const baseName = path.basename(sourcePath, '.json');
  const backupPath = path.join(backupsDir, `${baseName}.${stamp}.backup.json`);
  fs.copyFileSync(sourcePath, backupPath);
  return backupPath;
}

function setsEqual(a: string[], b: string[]): boolean {
  const sa = new Set(a);
  const sb = new Set(b);
  if (sa.size !== sb.size) return false;
  for (const item of sa) {
    if (!sb.has(item)) return false;
  }
  return true;
}

export function verifyMigrationIntegrity(
  source: CodeLandDatabase,
  target: CodeLandDatabase
): VerificationReport {
  const mismatches: string[] = [];

  const sourceQuestionCount = source.levels.reduce((sum, l) => sum + l.questions.length, 0);
  const targetQuestionCount = target.levels.reduce((sum, l) => sum + l.questions.length, 0);

  const sourceUsers = Object.values(source.users);
  const targetUsers = Object.values(target.users);

  const counts = [
    {
      entity: 'regions',
      source: source.regions.length,
      postgres: target.regions.length,
      matched: target.regions.length >= source.regions.length,
    },
    {
      entity: 'levels',
      source: source.levels.length,
      postgres: target.levels.length,
      matched: target.levels.length >= source.levels.length,
    },
    {
      entity: 'quiz_questions',
      source: sourceQuestionCount,
      postgres: targetQuestionCount,
      matched: targetQuestionCount >= sourceQuestionCount,
    },
    {
      entity: 'daily_tips',
      source: source.dailyTips.length,
      postgres: target.dailyTips.length,
      matched: target.dailyTips.length >= source.dailyTips.length,
    },
    {
      entity: 'daily_challenges',
      source: source.dailyChallenges.length,
      postgres: target.dailyChallenges.length,
      matched: target.dailyChallenges.length >= source.dailyChallenges.length,
    },
    {
      entity: 'users',
      source: sourceUsers.length,
      postgres: targetUsers.length,
      matched: targetUsers.length >= sourceUsers.length,
    },
    {
      entity: 'auth_tokens',
      source: Object.keys(source.tokens).length,
      postgres: Object.keys(target.tokens).length,
      matched: Object.keys(target.tokens).length >= Object.keys(source.tokens).length,
    },
    {
      entity: 'purchases',
      source: source.purchases.length,
      postgres: target.purchases.length,
      matched: target.purchases.length >= source.purchases.length,
    },
    {
      entity: 'shares',
      source: source.shares.length,
      postgres: target.shares.length,
      matched: target.shares.length >= source.shares.length,
    },
  ];

  // Verify config
  if (
    source.config.schemaVersion !== target.config.schemaVersion ||
    source.config.instagramHandle !== target.config.instagramHandle ||
    source.config.instagramUrl !== target.config.instagramUrl ||
    source.config.packageName !== target.config.packageName
  ) {
    mismatches.push('app_config fields do not match source JSON.');
  }

  // Verify regions & levels by ID
  const targetRegionIds = new Set(target.regions.map((r) => r.id));
  for (const r of source.regions) {
    if (!targetRegionIds.has(r.id)) {
      mismatches.push(`Missing region in PostgreSQL: ${r.id}`);
    }
  }

  const targetLevelMap = new Map(target.levels.map((l) => [l.id, l]));
  for (const lvl of source.levels) {
    const tLvl = targetLevelMap.get(lvl.id);
    if (!tLvl) {
      mismatches.push(`Missing level in PostgreSQL: ${lvl.id}`);
      continue;
    }
    if (tLvl.questions.length !== lvl.questions.length) {
      mismatches.push(
        `Question count mismatch for level ${lvl.id}: source=${lvl.questions.length}, postgres=${tLvl.questions.length}`
      );
    }
  }

  // Verify every user and all preserved relationships
  for (const srcUser of sourceUsers) {
    const pgUser = target.users[srcUser.userId];
    if (!pgUser) {
      mismatches.push(`Missing user in PostgreSQL: ${srcUser.userId}`);
      continue;
    }
    if (pgUser.deviceId !== srcUser.deviceId) {
      mismatches.push(`User ${srcUser.userId}: deviceId mismatch`);
    }
    if ((pgUser.email ?? null) !== (srcUser.email ?? null)) {
      mismatches.push(`User ${srcUser.userId}: email mismatch`);
    }
    if ((pgUser.passwordHash ?? null) !== (srcUser.passwordHash ?? null)) {
      mismatches.push(`User ${srcUser.userId}: passwordHash mismatch`);
    }
    if (pgUser.displayName !== srcUser.displayName) {
      mismatches.push(`User ${srcUser.userId}: displayName mismatch`);
    }
    if (
      pgUser.xp !== srcUser.xp ||
      pgUser.streakDays !== srcUser.streakDays ||
      pgUser.bestStreakDays !== srcUser.bestStreakDays ||
      pgUser.lastActiveDateTehran !== srcUser.lastActiveDateTehran ||
      pgUser.levelsCompletedSinceInterstitial !== srcUser.levelsCompletedSinceInterstitial ||
      pgUser.shareCount !== srcUser.shareCount
    ) {
      mismatches.push(`User ${srcUser.userId}: XP/streak/activity counters mismatch`);
    }
    if (
      pgUser.entitlements.adFree !== srcUser.entitlements.adFree ||
      pgUser.entitlements.premiumRegionsUnlocked !== srcUser.entitlements.premiumRegionsUnlocked
    ) {
      mismatches.push(`User ${srcUser.userId}: entitlements mismatch`);
    }
    if (
      pgUser.settings.theme !== srcUser.settings.theme ||
      pgUser.settings.language !== srcUser.settings.language ||
      pgUser.settings.dailyReminderEnabled !== srcUser.settings.dailyReminderEnabled ||
      pgUser.settings.reminderHour !== srcUser.settings.reminderHour ||
      pgUser.settings.reminderMinute !== srcUser.settings.reminderMinute
    ) {
      mismatches.push(`User ${srcUser.userId}: settings mismatch`);
    }
    if (!setsEqual(pgUser.completedLevelIds, srcUser.completedLevelIds)) {
      mismatches.push(
        `User ${srcUser.userId}: completedLevelIds mismatch (source=${srcUser.completedLevelIds.length}, postgres=${pgUser.completedLevelIds.length})`
      );
    }
    if (!setsEqual(pgUser.unlockedRegionIds, srcUser.unlockedRegionIds)) {
      mismatches.push(
        `User ${srcUser.userId}: unlockedRegionIds mismatch (source=${srcUser.unlockedRegionIds.length}, postgres=${pgUser.unlockedRegionIds.length})`
      );
    }
    if (!setsEqual(pgUser.unlockedBadgeIds, srcUser.unlockedBadgeIds)) {
      mismatches.push(
        `User ${srcUser.userId}: unlockedBadgeIds mismatch (source=${srcUser.unlockedBadgeIds.length}, postgres=${pgUser.unlockedBadgeIds.length})`
      );
    }
    if (!setsEqual(pgUser.completedDailyChallengeDates, srcUser.completedDailyChallengeDates)) {
      mismatches.push(
        `User ${srcUser.userId}: completedDailyChallengeDates mismatch (source=${srcUser.completedDailyChallengeDates.length}, postgres=${pgUser.completedDailyChallengeDates.length})`
      );
    }
  }

  // Verify auth tokens
  for (const srcToken of Object.values(source.tokens)) {
    const pgToken = target.tokens[srcToken.token];
    if (!pgToken) {
      mismatches.push(`Missing auth token in PostgreSQL for user ${srcToken.userId}`);
      continue;
    }
    if (pgToken.userId !== srcToken.userId) {
      mismatches.push(`Auth token userId mismatch for token belonging to ${srcToken.userId}`);
    }
  }

  // Verify purchases
  const targetPurchasesMap = new Map(target.purchases.map((p) => [p.id, p]));
  for (const srcPurchase of source.purchases) {
    const pgPurchase = targetPurchasesMap.get(srcPurchase.id);
    if (!pgPurchase) {
      mismatches.push(`Missing purchase in PostgreSQL: ${srcPurchase.id}`);
      continue;
    }
    if (
      pgPurchase.userId !== srcPurchase.userId ||
      pgPurchase.store !== srcPurchase.store ||
      pgPurchase.sku !== srcPurchase.sku ||
      pgPurchase.verified !== srcPurchase.verified
    ) {
      mismatches.push(`Purchase ${srcPurchase.id}: field mismatch`);
    }
  }

  // Verify shares
  const targetSharesMap = new Map(target.shares.map((s) => [s.id, s]));
  for (const srcShare of source.shares) {
    const pgShare = targetSharesMap.get(srcShare.id);
    if (!pgShare) {
      mismatches.push(`Missing share in PostgreSQL: ${srcShare.id}`);
      continue;
    }
    if (
      pgShare.cardType !== srcShare.cardType ||
      pgShare.referenceId !== srcShare.referenceId ||
      pgShare.instagramHandle !== srcShare.instagramHandle
    ) {
      mismatches.push(`Share ${srcShare.id}: field mismatch`);
    }
  }

  const allCountsMatched = counts.every((c) => c.matched);
  return {
    ok: allCountsMatched && mismatches.length === 0,
    counts,
    mismatches,
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const missingEnv = ['SQL_HOST', 'SQL_USER', 'SQL_PASSWORD'].filter(
    (key) => !(process.env[key] || '').trim()
  );
  if (missingEnv.length > 0) {
    throw new Error(
      `Missing Cloud SQL environment variables: ${missingEnv.join(', ')}. Configure SQL_* variables before running migration.`
    );
  }
  const targetDb = resolveTargetDatabase();
  if (targetDb !== PRODUCTION_DATABASE_NAME) {
    throw new Error(`Refusing migration against "${targetDb}", expected "${PRODUCTION_DATABASE_NAME}".`);
  }

  console.log(`[migrate] Reading source JSON (read-only): ${options.sourcePath}`);
  const sourceDb = readSourceJsonReadOnly(options.sourcePath);
  const pgAdapter = new PostgresStorageAdapter();

  if (!options.verifyOnly) {
    if (!options.skipBackup) {
      const backupPath = createTimestampedBackup(options.sourcePath);
      console.log(`[migrate] Preserved backup copy at: ${backupPath}`);
    }

    console.log('[migrate] Running idempotent transactional import into PostgreSQL...');
    const importStats = await pgAdapter.importSnapshot(sourceDb);
    console.log('[migrate] Import summary:', JSON.stringify(importStats, null, 2));

    if (
      importStats.skippedOrphanedLevelIds.length > 0 ||
      importStats.skippedOrphanedRegionIds.length > 0 ||
      importStats.skippedOrphanedTokens.length > 0 ||
      importStats.skippedOrphanedPurchases.length > 0
    ) {
      console.warn('[migrate] WARNING: Skipped orphaned references that violated foreign keys.');
    }
  } else {
    console.log('[migrate] --verify-only mode: skipping write phase.');
  }

  console.log('[migrate] Verifying migrated record counts and per-record integrity...');
  const pgSnapshot = await pgAdapter.exportSnapshot();
  const report = verifyMigrationIntegrity(sourceDb, pgSnapshot);

  console.table(report.counts);
  if (report.mismatches.length > 0) {
    console.error('[migrate] Integrity mismatches detected:');
    for (const msg of report.mismatches) {
      console.error(`  - ${msg}`);
    }
    process.exitCode = 1;
  } else if (!report.ok) {
    console.error('[migrate] Record count verification failed.');
    process.exitCode = 1;
  } else {
    console.log('[migrate] SUCCESS: All record counts and data integrity checks passed.');
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectExecution) {
  main()
    .catch((err) => {
      console.error('[migrate] Failed:', err instanceof Error ? err.message : err);
      process.exitCode = 1;
    })
    .finally(async () => {
      const pool = createPool();
      await pool.end().catch(() => undefined);
    });
}
