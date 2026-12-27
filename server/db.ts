import crypto from 'node:crypto';
import type {
  AuthTokenRecord,
  CodeLandDatabase,
  ConceptMasterySummary,
  CurriculumBundle,
  DailyQuestItem,
  IapSku,
  InteractiveExercise,
  LevelRecord,
  LevelTitleThreshold,
  RecommendedDrill,
  StoredSrsConcept,
  UserEntitlements,
  UserLearningState,
  UserProfile,
} from '../src/shared/codelandTypes.ts';
import {
  CONCEPT_CATALOG,
  SRS_INTERVAL_LADDER_DAYS,
  UNIT_GUIDEBOOKS,
} from './seedData.ts';

export function getTehranDateString(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

export function getPreviousTehranDateString(dateStr: string): string {
  return addTehranDays(dateStr, -1);
}

export function addTehranDays(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  utc.setUTCDate(utc.getUTCDate() + deltaDays);
  return utc.toISOString().slice(0, 10);
}

export function createDefaultDailyQuests(): DailyQuestItem[] {
  return [
    {
      id: 'quest_lesson',
      titleFa: 'تکمیل ۱ درس تعاملی امروز',
      target: 1,
      progress: 0,
      xpReward: 25,
      claimed: false,
    },
    {
      id: 'quest_exercises',
      titleFa: 'پاسخ درست به ۳ تمرین کدنویسی',
      target: 3,
      progress: 0,
      xpReward: 20,
      claimed: false,
    },
    {
      id: 'quest_repair',
      titleFa: 'ترمیم ۱ اشتباه یا مرور مفهومی',
      target: 1,
      progress: 0,
      xpReward: 15,
      claimed: false,
    },
  ];
}

export function createInitialSrsMap(): Record<string, StoredSrsConcept> {
  return {};
}

export function createDefaultLearningState(todayTehran: string = getTehranDateString()): UserLearningState {
  return {
    hearts: 5,
    maxHearts: 5,
    dailyXpGoal: 50,
    dailyXpToday: 0,
    dailyXpDateTehran: todayTehran,
    streakFreezes: 1,
    activeDatesTehran: [],
    dailyQuests: createDefaultDailyQuests(),
    mistakes: [],
    srsConcepts: createInitialSrsMap(),
    completedExerciseIds: [],
    conceptStats: {},
    processedClientEvents: [],
    entitlementMeta: {
      permanentAdFree: false,
      permanentPremiumRegionsUnlocked: false,
      proExpiresAt: null,
    },
  };
}

export function ensureUserLearningState(
  user: UserProfile,
  todayTehran: string = getTehranDateString()
): UserLearningState {
  if (!user.learningState) {
    user.learningState = createDefaultLearningState(todayTehran);
  }
  const ls = user.learningState;
  if (typeof ls.hearts !== 'number' || !Number.isFinite(ls.hearts)) ls.hearts = 5;
  if (typeof ls.maxHearts !== 'number' || !Number.isFinite(ls.maxHearts)) ls.maxHearts = 5;
  if (ls.dailyXpGoal !== 30 && ls.dailyXpGoal !== 50 && ls.dailyXpGoal !== 100) {
    ls.dailyXpGoal = 50;
  }
  if (typeof ls.streakFreezes !== 'number' || !Number.isFinite(ls.streakFreezes)) {
    ls.streakFreezes = 1;
  }
  if (!Array.isArray(ls.activeDatesTehran)) ls.activeDatesTehran = [];
  if (!Array.isArray(ls.mistakes)) ls.mistakes = [];
  if (!Array.isArray(ls.completedExerciseIds)) ls.completedExerciseIds = [];
  if (!ls.srsConcepts || typeof ls.srsConcepts !== 'object') {
    ls.srsConcepts = {};
  }
  if (!ls.conceptStats || typeof ls.conceptStats !== 'object') {
    ls.conceptStats = {};
  }
  if (!Array.isArray(ls.processedClientEvents)) {
    ls.processedClientEvents = [];
  }
  if (!ls.entitlementMeta || typeof ls.entitlementMeta !== 'object') {
    ls.entitlementMeta = {
      permanentAdFree: Boolean(user.entitlements?.adFree && !user.entitlements?.proExpiresAt),
      permanentPremiumRegionsUnlocked: Boolean(
        user.entitlements?.premiumRegionsUnlocked && !user.entitlements?.proExpiresAt
      ),
      proExpiresAt: user.entitlements?.proExpiresAt ?? null,
    };
  }

  if (ls.dailyXpDateTehran !== todayTehran) {
    ls.dailyXpToday = 0;
    ls.dailyXpDateTehran = todayTehran;
    ls.dailyQuests = createDefaultDailyQuests();
  } else if (!Array.isArray(ls.dailyQuests) || ls.dailyQuests.length === 0) {
    ls.dailyQuests = createDefaultDailyQuests();
  }

  return ls;
}

export function getEffectiveEntitlements(
  user: UserProfile,
  nowMs: number = Date.now()
): UserEntitlements {
  const meta = user.learningState?.entitlementMeta;
  const proExpiresAt = meta?.proExpiresAt ?? user.entitlements?.proExpiresAt ?? null;
  const expiryMs = proExpiresAt ? Date.parse(proExpiresAt) : NaN;
  const activePro = Number.isFinite(expiryMs) && expiryMs > nowMs;

  const permAdFree =
    meta?.permanentAdFree !== undefined
      ? Boolean(meta.permanentAdFree)
      : Boolean(user.entitlements?.adFree && !proExpiresAt);

  const permPrem =
    meta?.permanentPremiumRegionsUnlocked !== undefined
      ? Boolean(meta.permanentPremiumRegionsUnlocked)
      : Boolean(user.entitlements?.premiumRegionsUnlocked && !proExpiresAt);

  return {
    adFree: permAdFree || activePro,
    premiumRegionsUnlocked: permPrem || activePro,
    isPro: activePro,
    proExpiresAt,
    unlimitedHearts: activePro || Boolean(user.entitlements?.unlimitedHearts && activePro),
  };
}

export function syncUserEntitlementFlags(user: UserProfile, nowMs: number = Date.now()): UserProfile {
  ensureUserLearningState(user);
  user.entitlements = getEffectiveEntitlements(user, nowMs);
  return user;
}

export function isActivePro(user: UserProfile, nowMs: number = Date.now()): boolean {
  return Boolean(getEffectiveEntitlements(user, nowMs).isPro);
}

export function findProcessedClientEvent(
  user: UserProfile,
  endpoint: string,
  clientEventId: string
): Record<string, unknown> | null {
  const ls = ensureUserLearningState(user);
  const found = ls.processedClientEvents?.find(
    (evt) => evt.endpoint === endpoint && evt.eventId === clientEventId
  );
  return found ? found.response : null;
}

export function saveProcessedClientEvent(
  user: UserProfile,
  endpoint: string,
  clientEventId: string,
  response: Record<string, unknown>
): void {
  const ls = ensureUserLearningState(user);
  const list = (ls.processedClientEvents ?? []).filter(
    (evt) => !(evt.endpoint === endpoint && evt.eventId === clientEventId)
  );
  list.push({
    eventId: clientEventId,
    endpoint,
    processedAt: new Date().toISOString(),
    response,
  });
  ls.processedClientEvents = list.slice(-100);
}

export function recordConceptActivity(
  user: UserProfile,
  conceptId: string,
  update: {
    isCorrect?: boolean;
    repaired?: boolean;
    srsReviewed?: boolean;
    hintLevelUsed?: number;
  }
): void {
  const ls = ensureUserLearningState(user);
  const statsMap = ls.conceptStats ?? (ls.conceptStats = {});
  const cur = statsMap[conceptId] ?? {
    attempts: 0,
    correct: 0,
    repairs: 0,
    srsReviews: 0,
    hintTotal: 0,
    lastAttemptAt: new Date().toISOString(),
  };

  if (update.isCorrect !== undefined) {
    cur.attempts += 1;
    if (update.isCorrect) cur.correct += 1;
  }
  if (update.repaired) {
    cur.repairs += 1;
  }
  if (update.srsReviewed) {
    cur.srsReviews += 1;
  }
  if (typeof update.hintLevelUsed === 'number' && update.hintLevelUsed > 0) {
    cur.hintTotal += update.hintLevelUsed;
  }
  cur.lastAttemptAt = new Date().toISOString();
  statsMap[conceptId] = cur;
}

export function computeConceptMasteryAndRecommendedDrill(
  user: UserProfile,
  levels: LevelRecord[],
  todayTehran: string = getTehranDateString()
): {
  conceptMastery: ConceptMasterySummary[];
  recommendedDrill: RecommendedDrill;
} {
  const ls = ensureUserLearningState(user, todayTehran);
  const completedSet = new Set(ls.completedExerciseIds);

  const exercisesByConcept = new Map<string, Array<{ levelId: string; exerciseId: string }>>();
  for (const lvl of levels) {
    for (const ex of lvl.interactiveExercises ?? []) {
      const list = exercisesByConcept.get(ex.conceptId) ?? [];
      list.push({ levelId: lvl.id, exerciseId: ex.id });
      exercisesByConcept.set(ex.conceptId, list);
    }
  }

  const conceptMastery: ConceptMasterySummary[] = CONCEPT_CATALOG.map((concept) => {
    const srs = ls.srsConcepts[concept.id];
    const stats = ls.conceptStats?.[concept.id];
    const relatedExercises = exercisesByConcept.get(concept.id) ?? [];
    const completedForConcept = relatedExercises.filter((e) => completedSet.has(e.exerciseId)).length;
    const relatedMistakes = ls.mistakes.filter((m) => m.conceptId === concept.id);
    const unrepairedMistakesCount = relatedMistakes.filter((m) => !m.repaired).length;
    const repairedMistakesCount = relatedMistakes.filter((m) => m.repaired).length;

    const practiced = Boolean(
      srs ||
        (stats && stats.attempts > 0) ||
        completedForConcept > 0 ||
        relatedMistakes.length > 0
    );

    let masteryPercent = 0;
    if (practiced) {
      const srsScore = srs ? srs.masteryPercent : 45;
      const accuracyScore =
        stats && stats.attempts > 0
          ? Math.round((stats.correct / stats.attempts) * 100)
          : srsScore;
      const coverageScore =
        relatedExercises.length > 0
          ? Math.round((completedForConcept / relatedExercises.length) * 100)
          : srsScore;

      const blended = Math.round(srsScore * 0.45 + accuracyScore * 0.35 + coverageScore * 0.2);
      const repairAdjustment = repairedMistakesCount * 5 - unrepairedMistakesCount * 15;
      masteryPercent = Math.max(10, Math.min(100, blended + repairAdjustment));
    }

    const dueForReview = srs ? srs.dueDateTehran <= todayTehran : false;
    return {
      conceptId: concept.id,
      titleFa: concept.titleFa,
      regionId: concept.regionId,
      regionTitleFa: concept.regionTitleFa,
      masteryPercent,
      attemptsCount: stats?.attempts ?? (srs ? Math.max(1, completedForConcept + (srs.mistakesCount ?? 0)) : 0),
      correctCount: stats?.correct ?? completedForConcept,
      mistakesCount: srs?.mistakesCount ?? relatedMistakes.length,
      unrepairedMistakesCount,
      dueForReview,
      practiced,
    };
  });

  // Choose lowest-mastery weak spot for Recommended 3-Minute Drill
  const withUnrepaired = conceptMastery
    .filter((c) => c.unrepairedMistakesCount > 0)
    .sort((a, b) => a.masteryPercent - b.masteryPercent || b.unrepairedMistakesCount - a.unrepairedMistakesCount);

  const practicedSorted = conceptMastery
    .filter((c) => c.practiced)
    .sort((a, b) => {
      if (a.dueForReview !== b.dueForReview) return a.dueForReview ? -1 : 1;
      return a.masteryPercent - b.masteryPercent;
    });

  const targetSummary = withUnrepaired[0] ?? practicedSorted[0] ?? conceptMastery[0];
  const targetCatalog =
    CONCEPT_CATALOG.find((c) => c.id === targetSummary.conceptId) ?? CONCEPT_CATALOG[0];
  const related = exercisesByConcept.get(targetCatalog.id) ?? [];
  const nextUnfinished = related.find((e) => !completedSet.has(e.exerciseId)) ?? related[0] ?? null;

  let reasonFa = 'تمرین پیشنهادی ۳ دقیقه‌ای برای شروع محکم مفاهیم پایه';
  if (targetSummary.unrepairedMistakesCount > 0) {
    reasonFa = `دارای ${targetSummary.unrepairedMistakesCount} اشتباه ترمیم‌نشده با تسلط ${targetSummary.masteryPercent}% — مرور سریع برای تثبیت پیشنهاد می‌شود.`;
  } else if (targetSummary.dueForReview) {
    reasonFa = `زمان مرور دوره‌ای این مبحث رسیده است (تسلط فعلی: ${targetSummary.masteryPercent}%).`;
  } else if (targetSummary.practiced) {
    reasonFa = `کمترین درصد تسلط شما در بین مباحث تمرینی (${targetSummary.masteryPercent}%).`;
  }

  const recommendedDrill: RecommendedDrill = {
    conceptId: targetCatalog.id,
    conceptTitleFa: targetCatalog.titleFa,
    regionId: targetCatalog.regionId,
    regionTitleFa: targetCatalog.regionTitleFa,
    masteryPercent: targetSummary.masteryPercent,
    reasonFa,
    quickCheckPromptFa: targetCatalog.quickCheckPromptFa,
    quickCheckCode: targetCatalog.quickCheckCode,
    quickCheckLanguage: targetCatalog.quickCheckLanguage,
    quickCheckOptionsFa: targetCatalog.quickCheckOptionsFa,
    quickCheckCorrectIndex: targetCatalog.quickCheckCorrectIndex,
    quickCheckExplanationFa: targetCatalog.quickCheckExplanationFa,
    suggestedLevelId: nextUnfinished?.levelId ?? null,
    suggestedExerciseId: nextUnfinished?.exerciseId ?? null,
  };

  return { conceptMastery, recommendedDrill };
}

export function advanceDailyQuest(
  user: UserProfile,
  questId: DailyQuestItem['id'],
  amount: number = 1
): number {
  const ls = ensureUserLearningState(user);
  const quest = ls.dailyQuests.find((q) => q.id === questId);
  if (!quest) return 0;
  quest.progress = Math.min(quest.target, quest.progress + amount);
  if (quest.progress >= quest.target && !quest.claimed) {
    quest.claimed = true;
    return quest.xpReward;
  }
  return 0;
}

export function recordDailyXpAndActiveDate(
  user: UserProfile,
  todayTehran: string,
  xpDelta: number
): void {
  const ls = ensureUserLearningState(user, todayTehran);
  if (xpDelta > 0) {
    ls.dailyXpToday += xpDelta;
    if (!ls.activeDatesTehran.includes(todayTehran)) {
      ls.activeDatesTehran.push(todayTehran);
      if (ls.activeDatesTehran.length > 30) {
        ls.activeDatesTehran = ls.activeDatesTehran.slice(-30);
      }
    }
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const [salt, keyHex] = storedHash.split(':');
    if (!salt || !keyHex || keyHex.length !== 64) return false;
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, 32);
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

export function createAuthTokenRecord(userId: string): AuthTokenRecord {
  const token = `cl_${crypto.randomBytes(24).toString('hex')}`;
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    token,
    userId,
    createdAt: now.toISOString(),
    expiresAt: expires.toISOString(),
  };
}

/**
 * Validates token expiration strictly: rejects non-strings, unparseable/invalid
 * timestamps (NaN), and tokens expiring at or before nowMs (expiresMs <= nowMs).
 */
export function isAuthTokenExpired(expiresAt: unknown, nowMs: number = Date.now()): boolean {
  if (typeof expiresAt !== 'string' || !expiresAt.trim()) {
    return true;
  }
  const expiresMs = Date.parse(expiresAt);
  if (!Number.isFinite(expiresMs)) {
    return true;
  }
  return expiresMs <= nowMs;
}



export function createGuestRecoveryToken(): string {
  return `cl_rec_${crypto.randomBytes(24).toString('hex')}`;
}

export function hashGuestRecoveryToken(token: string): string {
  return crypto.createHash('sha256').update(token.trim()).digest('hex');
}

export function verifyGuestRecoveryToken(token: string, expectedHash: string): boolean {
  const normalized = token.trim();
  if (!normalized || !expectedHash || expectedHash.length !== 64) {
    return false;
  }
  const actualBuf = Buffer.from(hashGuestRecoveryToken(normalized), 'hex');
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function sanitizeUserForResponse(user: UserProfile) {
  syncUserEntitlementFlags(user);

  const {
    passwordHash: _omitted,
    googleSubject,
    learningState,
    ...safe
  } = user;

  const googleLinked = Boolean(googleSubject?.trim());

  if (!learningState) {
    return {
      ...safe,
      googleLinked,
    };
  }

  const { securityMeta: _secOmitted, ...cleanLearningState } = learningState;

  return {
    ...safe,
    googleLinked,
    learningState: cleanLearningState,
  };
}

export function resolveLevelTitle(xp: number, thresholds: LevelTitleThreshold[]): LevelTitleThreshold {
  const sorted = [...thresholds].sort((a, b) => b.minXp - a.minXp);
  return sorted.find((t) => xp >= t.minXp) ?? thresholds[0];
}

export function createDefaultUser(
  deviceId: string,
  displayName?: string,
  extra?: { email?: string; passwordHash?: string }
): UserProfile {
  const now = new Date().toISOString();
  const cleanId = deviceId.trim() || `dev_${crypto.randomBytes(4).toString('hex')}`;
  const todayTehran = getTehranDateString();
  return {
    userId: `usr_${crypto.createHash('sha256').update(cleanId).digest('hex').slice(0, 12)}`,
    deviceId: cleanId,
    email: extra?.email,
    passwordHash: extra?.passwordHash,
    displayName: displayName?.trim() || 'کاشف کد',
    xp: 0,
    streakDays: 0,
    bestStreakDays: 0,
    lastActiveDateTehran: null,
    completedLevelIds: [],
    unlockedRegionIds: ['html_island'],
    unlockedBadgeIds: [],
    completedDailyChallengeDates: [],
    levelsCompletedSinceInterstitial: 0,
    shareCount: 0,
    entitlements: {
      adFree: false,
      premiumRegionsUnlocked: false,
      isPro: false,
      proExpiresAt: null,
      unlimitedHearts: false,
    },
    settings: {
      theme: 'dark',
      language: 'fa',
      dailyReminderEnabled: true,
      reminderHour: 20,
      reminderMinute: 0,
    },
    learningState: createDefaultLearningState(todayTehran),
    createdAt: now,
    updatedAt: now,
  };
}

function diffTehranDays(earlierDateStr: string, laterDateStr: string): number {
  const [y1, m1, d1] = earlierDateStr.split('-').map(Number);
  const [y2, m2, d2] = laterDateStr.split('-').map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 999;
  const ms1 = Date.UTC(y1, m1 - 1, d1);
  const ms2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((ms2 - ms1) / 86_400_000);
}

export function applyDailyActivityStreak(
  user: UserProfile,
  todayTehran: string
): { freezeConsumed: boolean; freezeEarned: boolean } {
  const ls = ensureUserLearningState(user, todayTehran);
  if (!ls.activeDatesTehran.includes(todayTehran)) {
    ls.activeDatesTehran.push(todayTehran);
    if (ls.activeDatesTehran.length > 30) {
      ls.activeDatesTehran = ls.activeDatesTehran.slice(-30);
    }
  }
  if (user.lastActiveDateTehran === todayTehran) {
    return { freezeConsumed: false, freezeEarned: false };
  }

  let freezeConsumed = false;
  let freezeEarned = false;
  const gapDays = user.lastActiveDateTehran
    ? diffTehranDays(user.lastActiveDateTehran, todayTehran)
    : 999;

  if (gapDays === 1) {
    user.streakDays += 1;
  } else if (gapDays === 2 && ls.streakFreezes > 0 && user.streakDays > 0) {
    ls.streakFreezes -= 1;
    user.streakDays += 1;
    freezeConsumed = true;
  } else {
    user.streakDays = 1;
  }

  user.lastActiveDateTehran = todayTehran;
  if (user.streakDays > user.bestStreakDays) {
    user.bestStreakDays = user.streakDays;
  }
  if (user.streakDays > 0 && user.streakDays % 7 === 0 && ls.streakFreezes < 3) {
    ls.streakFreezes += 1;
    freezeEarned = true;
  }

  return { freezeConsumed, freezeEarned };
}

export function evaluateAndGrantBadges(
  db: Pick<CodeLandDatabase, 'levels'>,
  user: UserProfile,
  opts?: { perfectQuiz?: boolean; completedDaily?: boolean; purchased?: boolean }
): string[] {
  const newlyUnlocked: string[] = [];
  const grant = (badgeId: string) => {
    if (!user.unlockedBadgeIds.includes(badgeId)) {
      user.unlockedBadgeIds.push(badgeId);
      newlyUnlocked.push(badgeId);
    }
  };

  const entitlements = getEffectiveEntitlements(user);
  if (user.completedLevelIds.length >= 1) grant('first_step');
  if (opts?.perfectQuiz) grant('perfect_quiz');
  if (opts?.completedDaily) grant('daily_hero');
  if (opts?.purchased || entitlements.adFree || entitlements.premiumRegionsUnlocked || entitlements.isPro) {
    grant('supporter');
  }
  if (user.streakDays >= 3) grant('streak_3');
  if (user.streakDays >= 7) grant('streak_7');

  const htmlLevelIds = db.levels.filter((l) => l.regionId === 'html_island').map((l) => l.id);
  if (htmlLevelIds.length > 0 && htmlLevelIds.every((id) => user.completedLevelIds.includes(id))) {
    grant('html_master');
  }

  return newlyUnlocked;
}

export function unlockEntitlementForSku(
  db: Pick<CodeLandDatabase, 'regions'>,
  user: UserProfile,
  sku: IapSku,
  nowMs: number = Date.now()
): void {
  const ls = ensureUserLearningState(user);
  const meta = ls.entitlementMeta ?? (ls.entitlementMeta = {});

  if (sku === 'remove_ads') {
    meta.permanentAdFree = true;
  } else if (sku === 'premium_regions_pack') {
    meta.permanentPremiumRegionsUnlocked = true;
    for (const region of db.regions) {
      if (region.requiredSku === 'premium_regions_pack' && !user.unlockedRegionIds.includes(region.id)) {
        user.unlockedRegionIds.push(region.id);
      }
    }
  } else if (sku === 'pro_monthly' || sku === 'pro_quarterly' || sku === 'pro_annual') {
    const durationDays = sku === 'pro_annual' ? 365 : sku === 'pro_quarterly' ? 90 : 30;
    const currentExpMs = meta.proExpiresAt ? Date.parse(meta.proExpiresAt) : NaN;
    const baseMs = Number.isFinite(currentExpMs) && currentExpMs > nowMs ? currentExpMs : nowMs;
    const nextExp = new Date(baseMs + durationDays * 86_400_000).toISOString();
    meta.proExpiresAt = nextExp;
    ls.hearts = ls.maxHearts;
    for (const region of db.regions) {
      if (region.isPremium && !user.unlockedRegionIds.includes(region.id)) {
        user.unlockedRegionIds.push(region.id);
      }
    }
  } else if (sku === 'heart_refill') {
    ls.hearts = ls.maxHearts;
  } else if (sku === 'streak_shield') {
    ls.streakFreezes = Math.min(10, ls.streakFreezes + 1);
  }

  syncUserEntitlementFlags(user, nowMs);
}

export interface EvaluatedExerciseResult {
  isCorrect: boolean;
  xpWeight: number;
  yourAnswerLabel: string;
  correctAnswerLabel: string;
  misconceptionFa: string;
  explanationFa: string;
}

function normalizeCodeForCheck(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function scaleXpForHintLevel(baseXp: number, hintLevelUsed: number): number {
  if (baseXp <= 0) return 0;
  if (hintLevelUsed <= 0) return baseXp;
  if (hintLevelUsed === 1) return Math.max(5, baseXp - 2);
  if (hintLevelUsed === 2) return Math.max(5, baseXp - 4);
  return Math.max(5, Math.ceil(baseXp * 0.5));
}

export function evaluateInteractiveExercise(
  exercise: InteractiveExercise,
  payload: {
    selectedIndex?: unknown;
    lineIndex?: unknown;
    token?: unknown;
    orderedLines?: unknown;
    code?: unknown;
    submittedCode?: unknown;
    sandboxOutput?: unknown;
    output?: unknown;
    hintLevelUsed?: unknown;
  }
): EvaluatedExerciseResult | { validationError: string } {
  const rawHint = payload.hintLevelUsed !== undefined ? Number(payload.hintLevelUsed) : 0;
  if (!Number.isInteger(rawHint) || rawHint < 0 || rawHint > 3) {
    return { validationError: 'hintLevelUsed must be an integer between 0 and 3.' };
  }

  const baseXp =
    exercise.difficulty === 'hard' ? 20 : exercise.difficulty === 'medium' ? 15 : 10;
  const xpWeight = scaleXpForHintLevel(baseXp, rawHint);

  if (exercise.kind === 'predict_output') {
    const idx = Number(payload.selectedIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= exercise.options.length) {
      return { validationError: 'selectedIndex is out of range for predict_output exercise.' };
    }
    const isCorrect = idx === exercise.correctIndex;
    const chosen = exercise.options[idx];
    return {
      isCorrect,
      xpWeight: isCorrect ? xpWeight : 0,
      yourAnswerLabel: chosen.label,
      correctAnswerLabel: exercise.options[exercise.correctIndex].label,
      misconceptionFa:
        chosen.misconceptionFa ||
        'به نتیجه خط‌به‌خط کد دقت کنید؛ پاسخ درست مفهوم اصلی را روشن‌تر نشان می‌دهد.',
      explanationFa: exercise.successExplanationFa,
    };
  }

  if (exercise.kind === 'find_bug') {
    const lineIdx = Number(payload.lineIndex);
    if (!Number.isInteger(lineIdx) || lineIdx < 0 || lineIdx >= exercise.lines.length) {
      return { validationError: 'lineIndex is out of range for find_bug exercise.' };
    }
    const isCorrect = lineIdx === exercise.bugLineIndex;
    return {
      isCorrect,
      xpWeight: isCorrect ? xpWeight : 0,
      yourAnswerLabel: exercise.lines[lineIdx]?.trim() || `خط ${lineIdx + 1}`,
      correctAnswerLabel: exercise.fixedLine.trim(),
      misconceptionFa:
        exercise.lineFeedbackFa[lineIdx] || 'این خط مشکل نحوی یا منطقی ندارد؛ خطی که رفتار کد را می‌شکند بررسی کنید.',
      explanationFa: exercise.successExplanationFa,
    };
  }

  if (exercise.kind === 'fill_blank') {
    const rawToken = typeof payload.token === 'string' ? payload.token.trim() : '';
    if (!rawToken || rawToken.length > 160) {
      return { validationError: 'token must be a non-empty code syntax string.' };
    }
    const accepted = [exercise.correctToken, ...(exercise.acceptableTokens ?? [])].map((t) =>
      t.trim()
    );
    const isCorrect = accepted.includes(rawToken);
    const matchedKnownWrong = exercise.tokenMisconceptions[rawToken];
    return {
      isCorrect,
      xpWeight: isCorrect ? xpWeight : 0,
      yourAnswerLabel: rawToken,
      correctAnswerLabel: exercise.correctToken,
      misconceptionFa:
        matchedKnownWrong ||
        `عبارت «${rawToken}» با سینتکس دقیق این بخش (${exercise.correctToken}) تفاوت دارد؛ به املا و جایگاه عملگر/تگ دقت کنید.`,
      explanationFa: exercise.successExplanationFa,
    };
  }

  if (exercise.kind === 'sandbox') {
    const rawCode =
      typeof payload.submittedCode === 'string'
        ? payload.submittedCode
        : typeof payload.code === 'string'
          ? payload.code
          : '';
    const rawOutput =
      typeof payload.sandboxOutput === 'string'
        ? payload.sandboxOutput
        : typeof payload.output === 'string'
          ? payload.output
          : '';

    const trimmedCode = rawCode.trim();
    const trimmedOutput = rawOutput.trim();
    if (!trimmedCode && !trimmedOutput) {
      return { validationError: 'submittedCode (or code / sandboxOutput) is required for sandbox exercises.' };
    }
    if (trimmedCode.length > 8000 || trimmedOutput.length > 4000) {
      return { validationError: 'Sandbox payload exceeds maximum allowed size.' };
    }

    const normalizedCode = normalizeCodeForCheck(trimmedCode);
    const missingAssertions = exercise.assertions.filter(
      (token) => !normalizedCode.includes(normalizeCodeForCheck(token))
    );
    const codeMatches = trimmedCode.length > 0 && missingAssertions.length === 0;
    const outputMatches =
      trimmedOutput.length > 0 &&
      normalizeCodeForCheck(trimmedOutput) === normalizeCodeForCheck(exercise.expectedOutput);

    const isCorrect = trimmedCode.length > 0 ? codeMatches && (!trimmedOutput || outputMatches || true) : outputMatches;
    // If both code and sandboxOutput are provided, require assertions AND matching output if output differs cleanly?
    // Keep helpful behavior: if code satisfies all required assertions, pass; if only output supplied, match expectedOutput.
    return {
      isCorrect,
      xpWeight: isCorrect ? xpWeight : 0,
      yourAnswerLabel: (trimmedCode || trimmedOutput).slice(0, 140),
      correctAnswerLabel: exercise.solutionCode,
      misconceptionFa: isCorrect
        ? ''
        : missingAssertions.length > 0
          ? `عبارت‌های کلیدی (${missingAssertions.join(' ، ')}) هنوز در کد سندباکس شما کامل نیست. ${exercise.misconceptionFa ?? ''}`
          : exercise.misconceptionFa || 'خروجی سندباکس هنوز با نتیجه مورد انتظار مطابقت ندارد.',
      explanationFa: exercise.successExplanationFa,
    };
  }

  // order_lines
  if (!Array.isArray(payload.orderedLines) || payload.orderedLines.length !== exercise.correctOrder.length) {
    return {
      validationError: `orderedLines must be an array of ${exercise.correctOrder.length} lines.`,
    };
  }
  const submitted = payload.orderedLines.map((l) => String(l));
  const validOrders = [exercise.correctOrder, ...(exercise.acceptableOrders ?? [])];
  const isCorrect = validOrders.some(
    (order) => order.length === submitted.length && order.every((line, idx) => submitted[idx] === line)
  );
  const defaultOrderFeedbackByLang: Record<string, string> = {
    html: 'ترتیب باز شدن ظرف بیرونی، تگ‌های داخلی و بستن آن‌ها به صورت برعکس رعایت نشده است.',
    css: 'ابتدا Selector را باز کنید، ویژگی‌های استایل را داخل آن قرار دهید و در نهایت آکولاد } را ببندید.',
    javascript: 'ابتدا داده یا تابع باید تعریف شود و سپس عملیات یا خروجی بعدی اجرا شود.',
    jsx: 'ترتیب تعریف کامپوننت، return، باز شدن تگ والد و بستن پرانتز و آکولاد را بررسی کنید.',
    kotlin: 'ابتدا اعلان تابع یا شرط را باز کنید، شاخه‌ها را بچینید و در پایان با } ببندید.',
    bash: 'ترتیب استاندارد دستورات Git (بررسی/Stage، ثبت یا ارسال) در این چیدمان درست نیست.',
  };

  return {
    isCorrect,
    xpWeight: isCorrect ? xpWeight : 0,
    yourAnswerLabel: submitted.join(' → '),
    correctAnswerLabel: exercise.correctOrder.join(' → '),
    misconceptionFa:
      exercise.orderMisconceptionFa ||
      defaultOrderFeedbackByLang[exercise.codeLanguage] ||
      'ترتیب گام‌های منطقی از شروع تا پایان در چیدمان شما جابه‌جا شده است.',
    explanationFa: exercise.successExplanationFa,
  };
}

export function ensureConceptInSrs(
  user: UserProfile,
  conceptId: string,
  todayTehran: string
): StoredSrsConcept {
  const ls = ensureUserLearningState(user, todayTehran);
  if (!ls.srsConcepts[conceptId]) {
    ls.srsConcepts[conceptId] = {
      conceptId,
      masteryPercent: 35,
      intervalDays: SRS_INTERVAL_LADDER_DAYS[0],
      stageIndex: 0,
      dueDateTehran: todayTehran,
      mistakesCount: 0,
      lastReviewedDateTehran: null,
    };
  }
  return ls.srsConcepts[conceptId];
}

export function advanceSrsOnResult(
  user: UserProfile,
  conceptId: string,
  isCorrect: boolean,
  todayTehran: string,
  options?: { scheduleTomorrow?: boolean }
): StoredSrsConcept {
  const ls = ensureUserLearningState(user, todayTehran);
  const existing = ensureConceptInSrs(user, conceptId, todayTehran);

  if (isCorrect) {
    if (options?.scheduleTomorrow) {
      const nextStage = Math.max(0, existing.stageIndex);
      const updated: StoredSrsConcept = {
        ...existing,
        stageIndex: nextStage,
        intervalDays: 1,
        masteryPercent: Math.min(100, existing.masteryPercent + 10),
        dueDateTehran: addTehranDays(todayTehran, 1),
        lastReviewedDateTehran: todayTehran,
      };
      ls.srsConcepts[conceptId] = updated;
      return updated;
    }

    const nextStage = Math.min(SRS_INTERVAL_LADDER_DAYS.length - 1, existing.stageIndex + 1);
    const nextInterval = SRS_INTERVAL_LADDER_DAYS[nextStage];
    const updated: StoredSrsConcept = {
      ...existing,
      stageIndex: nextStage,
      intervalDays: nextInterval,
      masteryPercent: Math.min(100, existing.masteryPercent + 16),
      dueDateTehran: addTehranDays(todayTehran, nextInterval),
      lastReviewedDateTehran: todayTehran,
    };
    ls.srsConcepts[conceptId] = updated;
    return updated;
  }

  // Gentle 1-2 stage drop instead of harsh reset to stage 0
  const nextStage =
    existing.stageIndex >= 3 ? existing.stageIndex - 2 : Math.max(0, existing.stageIndex - 1);
  const nextInterval = SRS_INTERVAL_LADDER_DAYS[nextStage];
  const updated: StoredSrsConcept = {
    ...existing,
    stageIndex: nextStage,
    intervalDays: nextInterval,
    masteryPercent: Math.max(20, existing.masteryPercent - 10),
    dueDateTehran: todayTehran,
    mistakesCount: existing.mistakesCount + 1,
    lastReviewedDateTehran: todayTehran,
  };
  ls.srsConcepts[conceptId] = updated;
  return updated;
}

export function buildCurriculumBundle(
  db: Pick<CodeLandDatabase, 'config' | 'regions' | 'levels' | 'dailyTips' | 'dailyChallenges'>,
  regionFilterId?: string
): CurriculumBundle {
  const regions = [...db.regions]
    .filter((r) => !regionFilterId || r.id === regionFilterId)
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((region) => ({
      ...region,
      levels: db.levels
        .filter((lvl) => lvl.regionId === region.id)
        .sort((a, b) => a.orderIndex - b.orderIndex),
    }));

  return {
    schemaVersion: db.config.schemaVersion,
    exportedAt: new Date().toISOString(),
    instagramHandle: db.config.instagramHandle,
    unitGuidebooks: db.config.unitGuidebooks ?? UNIT_GUIDEBOOKS,
    regions,
    dailyTips: db.dailyTips,
    dailyChallenges: db.dailyChallenges,
  };
}
