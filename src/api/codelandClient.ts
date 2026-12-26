import type {
  AppRemoteConfig,
  ConceptCatalogItem,
  ConceptMasterySummary,
  CurriculumBundle,
  DailyChallengeRecord,
  DailyTipRecord,
  DifficultyTier,
  IapSku,
  IapStore,
  InteractiveExercise,
  LevelRecord,
  LevelTitleThreshold,
  PaymentGatewayProvider,
  PaymentOrderRecord,
  RecommendedDrill,
  RegionRecord,
  StoredMistakeItem,
  StoredSrsConcept,
  UnitGuidebook,
  UserEntitlements,
  UserLearningState,
  UserProfile,
} from '../shared/codelandTypes';

export type { ConceptMasterySummary, RecommendedDrill };

export interface HealthResponse {
  ok: boolean;
  service: string;
  schemaVersion: number;
  tehranDate: string;
  stats: {
    regionsCount: number;
    levelsCount: number;
    questionsCount: number;
    dailyTipsCount: number;
    usersCount: number;
  };
  timestamp: string;
}

export interface UserWithRank extends UserProfile {
  levelTitle: LevelTitleThreshold;
}

export interface DailyResponse {
  tehranDate: string;
  instagramHandle: string;
  tipOfTheDay: DailyTipRecord;
  dailyChallenge: DailyChallengeRecord;
  challengeCompletedToday: boolean;
}

export interface LearningPathLevel extends LevelRecord {
  regionTitleFa: string;
  difficulty: DifficultyTier;
  interactiveExercises: InteractiveExercise[];
  status: 'completed' | 'active' | 'locked';
  prerequisitesMet: boolean;
}

export interface LearningPathResponse {
  tehranDate: string;
  units: UnitGuidebook[];
  regions: RegionRecord[];
  levels: LearningPathLevel[];
  concepts: ConceptCatalogItem[];
  user: UserWithRank | null;
}

export interface LearningReviewSrsItem extends ConceptCatalogItem {
  masteryPercent: number;
  intervalDays: number;
  stageIndex: number;
  dueDateTehran: string;
  isDue: boolean;
  mistakesCount: number;
}

export interface LearningReviewCenterResponse {
  tehranDate: string;
  hearts: number;
  maxHearts: number;
  dailyCap?: number;
  totalDueCount?: number;
  mistakes: StoredMistakeItem[];
  srsConcepts: LearningReviewSrsItem[];
  conceptMastery?: ConceptMasterySummary[];
  recommendedDrill?: RecommendedDrill | null;
  user?: UserWithRank;
}

export interface AuthMeResponse {
  user: UserWithRank;
  conceptMastery: ConceptMasterySummary[];
  recommendedDrill: RecommendedDrill | null;
}

export interface ExerciseAttemptResponse {
  isCorrect: boolean;
  idempotentReplay?: boolean;
  exerciseType?: string;
  difficulty: DifficultyTier;
  hintLevelUsed?: number;
  xpEarned: number;
  questBonusXp: number;
  explanationFa: string;
  misconceptionFa: string;
  yourAnswerLabel: string;
  correctAnswerLabel: string;
  simplerExampleCode: string;
  hearts: number;
  maxHearts: number;
  unlimitedHearts?: boolean;
  mistakeId: string | null;
  mistakeRecorded: StoredMistakeItem | null;
  srsConcept: StoredSrsConcept;
  user: UserWithRank;
}

export interface CompleteLearningLessonResponse {
  ok: boolean;
  idempotentReplay?: boolean;
  levelId: string;
  isCapstone?: boolean;
  alreadyCompleted: boolean;
  perfectQuiz: boolean;
  verifiedCorrectCount?: number;
  totalExercises?: number;
  xpEarned: number;
  questBonus: number;
  newlyUnlockedBadges: string[];
  newlyUnlockedRegionId: string | null;
  user: UserWithRank;
}

export interface CreatePaymentResponse {
  ok: boolean;
  orderId: string;
  skuId: IapSku;
  amountToman: number;
  currency: 'IRT';
  gateway: PaymentGatewayProvider;
  authority: string;
  checkoutUrl: string;
  sandbox: boolean;
  status: 'pending' | 'verified' | 'failed';
  expiresAt?: string;
}

export interface VerifyPaymentResponse {
  verified: boolean;
  idempotentReplay?: boolean;
  sandbox?: boolean;
  entitlementsGranted?: boolean;
  detail?: string;
  order: PaymentOrderRecord;
  entitlements?: UserEntitlements;
  newlyUnlockedBadges?: string[];
  user?: UserWithRank;
}

export interface RepairMistakeResponse {
  isCorrect: boolean;
  heartRestored: boolean;
  hearts: number;
  maxHearts: number;
  xpEarned: number;
  mistake: StoredMistakeItem;
  user: UserWithRank;
}

export interface SrsReviewResponse {
  isCorrect: boolean;
  explanationFa: string;
  xpEarned: number;
  heartRestored?: boolean;
  hearts?: number;
  maxHearts?: number;
  srsConcept: StoredSrsConcept;
  user: UserWithRank;
}

export interface UpdateGoalsResponse {
  ok: boolean;
  learningState: UserLearningState;
  user: UserWithRank;
}

export interface KotlinKitFile {
  id: string;
  fileName: string;
  targetPath: string;
  language: 'kotlin' | 'toml';
  descriptionFa: string;
  descriptionEn: string;
  code: string;
}

// Keep learner Bearer tokens and admin CSRF tokens strictly in memory (never localStorage/sessionStorage)
let inMemoryAuthToken: string | null = null;
let inMemoryAdminCsrfToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token && token.trim() ? token.trim() : null;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setAdminCsrfToken(token: string | null): void {
  inMemoryAdminCsrfToken = token && token.trim() ? token.trim() : null;
}

export function getAdminCsrfToken(): string | null {
  return inMemoryAdminCsrfToken;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const authHeaders: Record<string, string> = {};
  if (inMemoryAuthToken) {
    authHeaders.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  if (inMemoryAdminCsrfToken) {
    authHeaders['X-CSRF-Token'] = inMemoryAdminCsrfToken;
  }

  const res = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(init?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `HTTP ${res.status}`);
  }
  return data as T;
}

export const codelandApi = {
  getHealth: () => apiJson<HealthResponse>('/api/v1/health'),
  getConfig: () => apiJson<AppRemoteConfig>('/api/v1/config'),
  updateConfig: (payload: {
    instagramHandle?: string;
    instagramUrl?: string;
    packageName?: string;
    ads?: Partial<AppRemoteConfig['ads']>;
  }) =>
    apiJson<{ ok: boolean; config: AppRemoteConfig }>('/api/v1/config', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getCurriculum: (regionId?: string) =>
    apiJson<CurriculumBundle>(
      regionId ? `/api/v1/curriculum?regionId=${encodeURIComponent(regionId)}` : '/api/v1/curriculum'
    ),
  getRegions: () => apiJson<{ regions: Array<RegionRecord & { levelCount: number }> }>('/api/v1/regions'),
  getDaily: () => apiJson<DailyResponse>('/api/v1/daily'),
  getAdminSession: async () => {
    const res = await apiJson<{
      configured: boolean;
      authenticated: boolean;
      csrfToken: string | null;
      expiresAt: string | null;
    }>('/api/v1/admin/auth/session');
    setAdminCsrfToken(res.authenticated ? res.csrfToken : null);
    return res;
  },
  adminLogin: async (adminKey: string) => {
    const res = await apiJson<{
      ok: boolean;
      authenticated: boolean;
      csrfToken: string;
      expiresAt: string;
    }>('/api/v1/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ adminKey }),
    });
    setAdminCsrfToken(res.csrfToken);
    return res;
  },
  adminLogout: async () => {
    const res = await apiJson<{ ok: boolean; authenticated: boolean }>('/api/v1/admin/auth/logout', {
      method: 'POST',
    });
    setAdminCsrfToken(null);
    return res;
  },
  getUsers: () => apiJson<{ users: UserWithRank[] }>('/api/v1/users'),
  createSession: (
    deviceId: string,
    displayName?: string,
    options?: { recoveryToken?: string; bindRecovery?: boolean }
  ) =>
    apiJson<{
      created: boolean;
      recoveryToken?: string;
      recoveryBound?: boolean;
      recoveryMode?: string;
      token: string;
      tokenType: 'Bearer';
      expiresAt: string;
      user: UserWithRank;
    }>('/api/v1/users/session', {
      method: 'POST',
      body: JSON.stringify({
        deviceId,
        displayName,
        ...(options?.recoveryToken ? { recoveryToken: options.recoveryToken } : {}),
        ...(options?.bindRecovery !== undefined ? { bindRecovery: options.bindRecovery } : {}),
      }),
    }),
  bindGuestRecovery: (rotate: boolean = false) =>
    apiJson<{
      ok: boolean;
      recoveryBound: boolean;
      recoveryMode: string;
      recoveryToken?: string;
      user: UserWithRank;
    }>('/api/v1/users/session/recovery/bind', {
      method: 'POST',
      body: JSON.stringify({ rotate }),
    }),
  completeLevel: (payload: { userId: string; levelId: string; answers: number[]; usedHint?: boolean }) =>
    apiJson<Record<string, unknown>>('/api/v1/progress/complete-level', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitDailyChallenge: (payload: { userId: string; selectedIndex: number }) =>
    apiJson<{
      isCorrect: boolean;
      correctIndex: number;
      explanationFa: string;
      alreadyCompletedToday: boolean;
      xpEarned: number;
      newlyUnlockedBadges: string[];
      user: UserWithRank;
    }>('/api/v1/progress/daily-challenge', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  trackShare: (payload: { userId?: string; cardType: 'tip' | 'quiz_result'; referenceId: string }) =>
    apiJson<Record<string, unknown>>('/api/v1/share/track', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMe: () => apiJson<AuthMeResponse>('/api/v1/auth/me'),
  verifyIap: (payload: { userId: string; store: IapStore; sku: IapSku; purchaseToken: string }) =>
    apiJson<Record<string, unknown>>('/api/v1/iap/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createPayment: (payload: {
    userId: string;
    skuId: IapSku;
    gateway?: PaymentGatewayProvider;
    callbackUrl?: string;
  }) =>
    apiJson<CreatePaymentResponse>('/api/v1/payments/create', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  verifyPayment: (payload: {
    userId: string;
    orderId?: string;
    authority?: string;
    status?: string;
  }) =>
    apiJson<VerifyPaymentResponse>('/api/v1/payments/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getPaymentOrder: (orderId: string) =>
    apiJson<{
      ok: boolean;
      order: PaymentOrderRecord;
      expired: boolean;
      ttlMinutes: number;
      sandbox: boolean;
    }>(`/api/v1/payments/${encodeURIComponent(orderId)}`),
  createLevel: (payload: Partial<LevelRecord>) =>
    apiJson<{ ok: boolean; level: LevelRecord }>('/api/v1/admin/levels', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateLevel: (levelId: string, payload: Partial<LevelRecord>) =>
    apiJson<{ ok: boolean; level: LevelRecord }>(`/api/v1/admin/levels/${encodeURIComponent(levelId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteLevel: (levelId: string) =>
    apiJson<{ ok: boolean }>(`/api/v1/admin/levels/${encodeURIComponent(levelId)}`, {
      method: 'DELETE',
    }),
  createDailyTip: (payload: Partial<DailyTipRecord>) =>
    apiJson<{ ok: boolean; tip: DailyTipRecord }>('/api/v1/admin/daily-tips', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getKotlinKit: () => apiJson<{ baseUrl: string; files: KotlinKitFile[] }>('/api/v1/kotlin-kit'),

  // Duolingo-inspired Server Learning Engine
  getLearningPath: (userId?: string) =>
    apiJson<LearningPathResponse>(
      userId ? `/api/v1/learning/path?userId=${encodeURIComponent(userId)}` : '/api/v1/learning/path'
    ),
  submitExerciseAttempt: (payload: {
    userId: string;
    levelId: string;
    exerciseId: string;
    selectedIndex?: number;
    lineIndex?: number;
    token?: string;
    orderedLines?: string[];
    submittedCode?: string;
    sandboxOutput?: string;
    hintLevelUsed?: number;
    clientEventId?: string;
  }) =>
    apiJson<ExerciseAttemptResponse>('/api/v1/learning/exercise-attempt', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  completeLearningLesson: (payload: {
    userId: string;
    levelId: string;
    correctCount?: number;
    totalExercises?: number;
    clientEventId?: string;
  }) =>
    apiJson<CompleteLearningLessonResponse>('/api/v1/learning/complete-lesson', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getReviewCenter: () => apiJson<LearningReviewCenterResponse>('/api/v1/learning/review-center'),
  repairMistake: (mistakeId: string, payload: { userId: string; selectedIndex: number }) =>
    apiJson<RepairMistakeResponse>(
      `/api/v1/learning/mistakes/${encodeURIComponent(mistakeId)}/repair`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  reviewSrsConcept: (conceptId: string, payload: { userId: string; selectedIndex: number }) =>
    apiJson<SrsReviewResponse>(
      `/api/v1/learning/srs/${encodeURIComponent(conceptId)}/review`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  updateLearningGoals: (payload: {
    userId: string;
    dailyXpGoal?: 30 | 50 | 100;
    useStreakFreeze?: boolean;
    practiceRefillHeart?: boolean;
  }) =>
    apiJson<UpdateGoalsResponse>('/api/v1/learning/goals', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
