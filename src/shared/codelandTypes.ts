export type CodeLanguage = 'html' | 'css' | 'javascript' | 'jsx' | 'kotlin' | 'bash';

export type AppLanguage = 'fa' | 'en';
export type ThemePreference = 'dark' | 'light';
export type IapStore = 'cafebazaar' | 'myket';
export type IapSku =
  | 'remove_ads'
  | 'premium_regions_pack'
  | 'pro_monthly'
  | 'pro_quarterly'
  | 'pro_annual'
  | 'heart_refill'
  | 'streak_shield';

export type PaymentGatewayProvider = 'zarinpal' | 'zibal' | 'sandbox';
export type PaymentOrderStatus = 'initializing' | 'pending' | 'granting_entitlements' | 'verified' | 'failed';

export interface QuizQuestion {
  id: string;
  questionFa: string;
  questionEn?: string;
  optionsFa: [string, string, string, string];
  optionsEn?: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationFa: string;
  hintFa: string;
}

export type DifficultyTier = 'easy' | 'medium' | 'hard';

export type NodeKind = 'lesson' | 'review' | 'milestone';

export type ExerciseKind = 'predict_output' | 'find_bug' | 'fill_blank' | 'order_lines' | 'sandbox';

export type SandboxPreviewMode = 'html_css' | 'react' | 'kotlin' | 'js' | 'git';

export interface InteractivePredictExercise {
  kind: 'predict_output';
  exerciseType?: ExerciseKind;
  id: string;
  difficulty: DifficultyTier;
  conceptId: string;
  conceptTitleFa: string;
  promptFa: string;
  hintFa: string;
  hintsFa?: [string, string, string];
  codeLanguage: CodeLanguage;
  code: string;
  options: Array<{
    label: string;
    isCode?: boolean;
    misconceptionFa?: string;
  }>;
  correctIndex: number;
  successExplanationFa: string;
  repairQuestionFa: string;
  repairOptionsFa: [string, string, string];
  repairCorrectIndex: 0 | 1 | 2;
  simplerExampleCode: string;
}

export interface InteractiveFindBugExercise {
  kind: 'find_bug';
  exerciseType?: ExerciseKind;
  id: string;
  difficulty: DifficultyTier;
  conceptId: string;
  conceptTitleFa: string;
  promptFa: string;
  hintFa: string;
  hintsFa?: [string, string, string];
  codeLanguage: CodeLanguage;
  lines: string[];
  bugLineIndex: number;
  lineFeedbackFa: string[];
  fixedLine: string;
  successExplanationFa: string;
  repairQuestionFa: string;
  repairOptionsFa: [string, string, string];
  repairCorrectIndex: 0 | 1 | 2;
  simplerExampleCode: string;
}

export interface InteractiveFillBlankExercise {
  kind: 'fill_blank';
  exerciseType?: ExerciseKind;
  id: string;
  difficulty: DifficultyTier;
  conceptId: string;
  conceptTitleFa: string;
  promptFa: string;
  hintFa: string;
  hintsFa?: [string, string, string];
  codeLanguage: CodeLanguage;
  beforeBlank: string;
  afterBlank: string;
  tokens: string[];
  correctToken: string;
  acceptableTokens?: string[];
  allowTypedInput?: boolean;
  tokenMisconceptions: Record<string, string>;
  successExplanationFa: string;
  repairQuestionFa: string;
  repairOptionsFa: [string, string, string];
  repairCorrectIndex: 0 | 1 | 2;
  simplerExampleCode: string;
}

export interface InteractiveOrderLinesExercise {
  kind: 'order_lines';
  exerciseType?: ExerciseKind;
  id: string;
  difficulty: DifficultyTier;
  conceptId: string;
  conceptTitleFa: string;
  promptFa: string;
  hintFa: string;
  hintsFa?: [string, string, string];
  codeLanguage: CodeLanguage;
  correctOrder: string[];
  acceptableOrders?: string[][];
  orderMisconceptionFa?: string;
  initialScrambled: string[];
  successExplanationFa: string;
  repairQuestionFa: string;
  repairOptionsFa: [string, string, string];
  repairCorrectIndex: 0 | 1 | 2;
  simplerExampleCode: string;
}

export interface InteractiveSandboxExercise {
  kind: 'sandbox';
  exerciseType?: ExerciseKind;
  id: string;
  difficulty: DifficultyTier;
  conceptId: string;
  conceptTitleFa: string;
  promptFa: string;
  hintFa: string;
  hintsFa?: [string, string, string];
  codeLanguage: CodeLanguage;
  previewMode: SandboxPreviewMode;
  starterCode: string;
  solutionCode: string;
  expectedOutput: string;
  assertions: string[];
  misconceptionFa?: string;
  successExplanationFa: string;
  repairQuestionFa: string;
  repairOptionsFa: [string, string, string];
  repairCorrectIndex: 0 | 1 | 2;
  simplerExampleCode: string;
}

export type InteractiveExercise =
  | InteractivePredictExercise
  | InteractiveFindBugExercise
  | InteractiveFillBlankExercise
  | InteractiveOrderLinesExercise
  | InteractiveSandboxExercise;

export interface UnitGuidebook {
  unitNumber: number;
  regionId: string;
  titleFa: string;
  subtitleFa: string;
  bgClass: string;
  borderClass: string;
  guidebookSummaryFa: string;
  guidebookBulletsFa: string[];
}

export interface ConceptCatalogItem {
  id: string;
  titleFa: string;
  regionId: string;
  regionTitleFa: string;
  quickCheckPromptFa: string;
  quickCheckCode: string;
  quickCheckLanguage: CodeLanguage;
  quickCheckOptionsFa: [string, string, string];
  quickCheckCorrectIndex: 0 | 1 | 2;
  quickCheckExplanationFa: string;
}

export type MentalModelKey =
  | 'html_dom'
  | 'css_box_flex'
  | 'js_array_scope'
  | 'react_tree_state'
  | 'kotlin_null_compose'
  | 'git_pipeline';

export interface VisualDiagramNode {
  id: string;
  labelFa: string;
  detailFa: string;
  codeSample?: string;
}

export interface VisualDiagramData {
  type: MentalModelKey;
  titleFa: string;
  summaryFa: string;
  nodes: VisualDiagramNode[];
}

export interface CodeLineAnnotation {
  line: number;
  noteFa: string;
}

export interface LessonContent {
  titleFa: string;
  titleEn: string;
  summaryFa: string;
  bodyFa: string;
  keyTakeawayFa: string;
  codeLanguage: CodeLanguage;
  codeSnippet: string;
  commonMistakeTitleFa?: string;
  commonMistakeExplainFa?: string;
  liveSandboxHtml?: string;
  mentalModelKey?: MentalModelKey;
  visualDiagram?: VisualDiagramData;
  codeAnnotationsFa?: CodeLineAnnotation[];
  simulatedOutput?: string[];
  capstoneTitleFa?: string;
  capstoneBriefFa?: string;
  capstoneStarterCode?: string;
  capstoneChecklistFa?: string[];
}

export interface LevelRecord {
  id: string;
  regionId: string;
  orderIndex: number;
  contentVersion?: number;
  isCapstone?: boolean;
  titleFa: string;
  titleEn: string;
  xpReward: number;
  estimatedMinutes: number;
  difficulty?: DifficultyTier;
  unitNumber?: number;
  unitTitleFa?: string;
  seasonNumber?: number;
  seasonTitleFa?: string;
  nodeType?: NodeKind;
  prerequisiteLevelIds?: string[];
  whyLearnFa?: string;
  unlocksNextFa?: string;
  lesson: LessonContent;
  questions: QuizQuestion[];
  interactiveExercises?: InteractiveExercise[];
}

export interface RegionRecord {
  id: string;
  orderIndex: number;
  titleFa: string;
  titleEn: string;
  subtitleFa: string;
  descriptionFa: string;
  accentHex: string;
  mapNodeKey: string;
  isPremium: boolean;
  requiredSku: IapSku | null;
}

export interface DailyTipRecord {
  id: string;
  titleFa: string;
  tipFa: string;
  codeLanguage: CodeLanguage;
  codeSnippet: string;
  shareCaptionFa: string;
}

export interface DailyChallengeRecord {
  id: string;
  regionId: string;
  xpBonus: number;
  questionFa: string;
  codeSnippet: string;
  codeLanguage: CodeLanguage;
  optionsFa: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationFa: string;
}

export interface BadgeDefinition {
  id: string;
  titleFa: string;
  titleEn: string;
  descriptionFa: string;
  iconKey: string;
}

export interface LevelTitleThreshold {
  minXp: number;
  titleFa: string;
  titleEn: string;
  rank: number;
}

export interface AppRemoteConfig {
  schemaVersion: number;
  instagramHandle: string;
  instagramUrl: string;
  packageName: string;
  ads: {
    provider: 'adivery' | 'tapsell';
    homeBannerEnabled: boolean;
    interstitialEveryNLevels: number;
    rewardedHintEnabled: boolean;
    rewardedBonusChallengeEnabled: boolean;
    neverShowDuringActiveQuestion: true;
  };
  iap: {
    supportedStores: IapStore[];
    skus: Array<{
      sku: IapSku;
      titleFa: string;
      descriptionFa: string;
      priceToman: number;
    }>;
  };
  levelTitles: LevelTitleThreshold[];
  badges: BadgeDefinition[];
  unitGuidebooks?: UnitGuidebook[];
}

export interface UserEntitlements {
  adFree: boolean;
  premiumRegionsUnlocked: boolean;
  isPro?: boolean;
  proExpiresAt?: string | null;
  unlimitedHearts?: boolean;
}

export interface UserSettings {
  theme: ThemePreference;
  language: AppLanguage;
  dailyReminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
}

export interface StoredMistakeItem {
  id: string;
  levelId: string;
  exerciseId: string;
  conceptId: string;
  conceptTitleFa: string;
  regionTitleFa: string;
  codeLanguage: CodeLanguage;
  yourAnswerLabel: string;
  correctAnswerLabel: string;
  misconceptionFa: string;
  simplerExampleCode: string;
  repairQuestionFa: string;
  repairOptionsFa: [string, string, string];
  repairCorrectIndex: 0 | 1 | 2;
  repaired: boolean;
  createdAt: string;
}

export interface StoredSrsConcept {
  conceptId: string;
  masteryPercent: number;
  intervalDays: number;
  stageIndex: number; // 0..4 -> [1, 3, 7, 14, 30]
  dueDateTehran: string;
  mistakesCount: number;
  lastReviewedDateTehran: string | null;
}

export interface ConceptAttemptStats {
  attempts: number;
  correct: number;
  repairs: number;
  srsReviews: number;
  hintTotal: number;
  lastAttemptAt: string;
}

export interface ConceptMasterySummary {
  conceptId: string;
  titleFa: string;
  regionId: string;
  regionTitleFa: string;
  masteryPercent: number;
  attemptsCount: number;
  correctCount: number;
  mistakesCount: number;
  unrepairedMistakesCount: number;
  dueForReview: boolean;
  practiced: boolean;
}

export interface RecommendedDrill {
  conceptId: string;
  conceptTitleFa: string;
  regionId: string;
  regionTitleFa: string;
  masteryPercent: number;
  reasonFa: string;
  quickCheckPromptFa: string;
  quickCheckCode: string;
  quickCheckLanguage: CodeLanguage;
  quickCheckOptionsFa: [string, string, string];
  quickCheckCorrectIndex: 0 | 1 | 2;
  quickCheckExplanationFa: string;
  suggestedLevelId?: string | null;
  suggestedExerciseId?: string | null;
}

export interface DailyQuestItem {
  id: 'quest_lesson' | 'quest_exercises' | 'quest_repair';
  titleFa: string;
  target: number;
  progress: number;
  xpReward: number;
  claimed: boolean;
}

export interface ProcessedClientEventRecord {
  eventId: string;
  endpoint: string;
  processedAt: string;
  response: Record<string, unknown>;
}

export interface StoredEntitlementMeta {
  permanentAdFree?: boolean;
  permanentPremiumRegionsUnlocked?: boolean;
  proExpiresAt?: string | null;
}

export interface GuestSecurityMeta {
  guestRecoveryHash?: string;
  guestRecoveryBoundByClient?: boolean;
  recoveryIssuedAt?: string;
}

export interface UserLearningState {
  hearts: number;
  maxHearts: number;
  dailyXpGoal: 30 | 50 | 100;
  dailyXpToday: number;
  dailyXpDateTehran: string | null;
  streakFreezes: number;
  activeDatesTehran: string[];
  dailyQuests: DailyQuestItem[];
  mistakes: StoredMistakeItem[];
  srsConcepts: Record<string, StoredSrsConcept>;
  completedExerciseIds: string[];
  conceptStats?: Record<string, ConceptAttemptStats>;
  processedClientEvents?: ProcessedClientEventRecord[];
  entitlementMeta?: StoredEntitlementMeta;
  securityMeta?: GuestSecurityMeta;
}

export interface UserProfile {
  userId: string;
  deviceId: string;
  email?: string;
  googleSubject?: string;
  passwordHash?: string;
  displayName: string;
  xp: number;
  streakDays: number;
  bestStreakDays: number;
  lastActiveDateTehran: string | null;
  completedLevelIds: string[];
  unlockedRegionIds: string[];
  unlockedBadgeIds: string[];
  completedDailyChallengeDates: string[];
  levelsCompletedSinceInterstitial: number;
  shareCount: number;
  entitlements: UserEntitlements;
  settings: UserSettings;
  learningState?: UserLearningState;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokenRecord {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface PurchaseVerificationRecord {
  id: string;
  userId: string;
  store: IapStore;
  sku: IapSku;
  purchaseToken: string;
  verified: boolean;
  sandbox: boolean;
  verifiedAt: string;
}

export interface PaymentOrderRecord {
  orderId: string;
  userId: string;
  skuId: IapSku;
  amountToman: number;
  currency: 'IRT';
  gateway: PaymentGatewayProvider;
  authority: string;
  checkoutUrl: string;
  status: PaymentOrderStatus;
  sandbox: boolean;
  refId?: string | null;
  createdAt: string;
  verifiedAt?: string | null;
}

export interface ShareEventRecord {
  id: string;
  userId: string;
  cardType: 'tip' | 'quiz_result';
  referenceId: string;
  instagramHandle: string;
  createdAt: string;
}

export interface CodeLandDatabase {
  config: AppRemoteConfig;
  regions: RegionRecord[];
  levels: LevelRecord[];
  dailyTips: DailyTipRecord[];
  dailyChallenges: DailyChallengeRecord[];
  users: Record<string, UserProfile>;
  tokens: Record<string, AuthTokenRecord>;
  purchases: PurchaseVerificationRecord[];
  payments: PaymentOrderRecord[];
  shares: ShareEventRecord[];
}

export interface CurriculumBundle {
  schemaVersion: number;
  exportedAt: string;
  instagramHandle: string;
  unitGuidebooks?: UnitGuidebook[];
  regions: Array<
    RegionRecord & {
      levels: LevelRecord[];
    }
  >;
  dailyTips: DailyTipRecord[];
  dailyChallenges: DailyChallengeRecord[];
}
