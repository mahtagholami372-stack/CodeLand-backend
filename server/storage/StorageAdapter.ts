import type {
  AppRemoteConfig,
  AuthTokenRecord,
  CodeLandDatabase,
  CurriculumBundle,
  DailyChallengeRecord,
  DailyTipRecord,
  LevelRecord,
  PaymentOrderRecord,
  PurchaseVerificationRecord,
  RegionRecord,
  ShareEventRecord,
  UserProfile,
} from '../../src/shared/codelandTypes.ts';

export type StorageDriverName = 'postgres';

export interface VerifyConnectionOptions {
  expectedDatabase?: string;
  expectedUser?: string;
}

export interface StorageConnectionInfo {
  driver: StorageDriverName;
  databaseName: string;
  currentUser: string;
  host: string;
  schemaVerified: boolean;
  schemaVersion: number;
}

export interface StorageHealthStats {
  schemaVersion: number;
  regionsCount: number;
  levelsCount: number;
  questionsCount: number;
  dailyTipsCount: number;
  usersCount: number;
}

export interface SnapshotImportStats {
  regionsUpserted: number;
  levelsUpserted: number;
  questionsUpserted: number;
  dailyTipsUpserted: number;
  dailyChallengesUpserted: number;
  usersUpserted: number;
  tokensUpserted: number;
  completedLevelsUpserted: number;
  unlockedRegionsUpserted: number;
  badgesUpserted: number;
  dailyChallengeCompletionsUpserted: number;
  purchasesUpserted: number;
  sharesUpserted: number;
  skippedOrphanedLevelIds: Array<{ userId: string; levelId: string }>;
  skippedOrphanedRegionIds: Array<{ userId: string; regionId: string }>;
  skippedOrphanedTokens: Array<{ token: string; userId: string }>;
  skippedOrphanedPurchases: Array<{ id: string; userId: string }>;
}

export interface StorageAdapter {
  readonly driverName: StorageDriverName;

  // Connectivity & Schema Verification
  verifyConnection(options?: VerifyConnectionOptions): Promise<StorageConnectionInfo>;

  // Health & Config
  getHealthStats(): Promise<StorageHealthStats>;
  getConfig(): Promise<AppRemoteConfig>;
  saveConfig(config: AppRemoteConfig): Promise<AppRemoteConfig>;

  // Curriculum
  getRegions(): Promise<RegionRecord[]>;
  getRegionById(regionId: string): Promise<RegionRecord | null>;
  getLevels(regionId?: string): Promise<LevelRecord[]>;
  getLevelById(levelId: string): Promise<LevelRecord | null>;
  createLevel(level: LevelRecord): Promise<LevelRecord>;
  updateLevel(level: LevelRecord): Promise<LevelRecord>;
  deleteLevel(levelId: string): Promise<boolean>;
  getDailyTips(): Promise<DailyTipRecord[]>;
  createDailyTip(tip: DailyTipRecord): Promise<DailyTipRecord>;
  getDailyChallenges(): Promise<DailyChallengeRecord[]>;
  getCurriculumBundle(regionId?: string): Promise<CurriculumBundle>;

  // Users
  listUsers(): Promise<UserProfile[]>;
  getUserById(userId: string): Promise<UserProfile | null>;
  getUserByEmail(email: string): Promise<UserProfile | null>;
  getUserByGoogleSubject(googleSubject: string): Promise<UserProfile | null>;
  linkGoogleAccount(userId: string, googleSubject: string, email: string, displayName?: string): Promise<UserProfile>;
  getUserByDeviceId(deviceId: string): Promise<UserProfile | null>;
  saveUser(user: UserProfile): Promise<UserProfile>;

  // Auth Tokens
  createAuthToken(record: AuthTokenRecord): Promise<AuthTokenRecord>;
  getAuthToken(token: string): Promise<AuthTokenRecord | null>;
  deleteAuthToken(token: string): Promise<void>;
  rotateAuthToken(
    oldToken: string,
    expectedUserId: string,
    nextToken: AuthTokenRecord
  ): Promise<AuthTokenRecord | null>;
  revokeAdminSessionJti(jti: string, expiresAt: string): Promise<void>;
  isAdminSessionJtiRevoked(jti: string): Promise<boolean>;

  // Purchases, Payment Orders & Shares
  addPurchase(record: PurchaseVerificationRecord): Promise<PurchaseVerificationRecord>;
  listPurchases(userId?: string): Promise<PurchaseVerificationRecord[]>;
  createPaymentOrder(record: PaymentOrderRecord): Promise<PaymentOrderRecord>;
  getPaymentOrderById(orderId: string): Promise<PaymentOrderRecord | null>;
  getPaymentOrderByAuthority(authority: string): Promise<PaymentOrderRecord | null>;
  updatePaymentOrder(record: PaymentOrderRecord): Promise<PaymentOrderRecord>;
  claimPendingPaymentOrderStatus(params: {
    orderId: string;
    expectedAuthority?: string;
    nextStatus: 'verified' | 'failed';
    refId?: string | null;
    verifiedAt?: string | null;
  }): Promise<PaymentOrderRecord | null>;
  completePaymentOrderWithUser(params: {
    orderId: string;
    expectedAuthority: string;
    userId: string;
    refId: string;
    verifiedAt: string;
    applyEntitlements: (user: UserProfile) => void;
  }): Promise<{ order: PaymentOrderRecord; user: UserProfile } | null>;
  listPaymentOrders(userId?: string): Promise<PaymentOrderRecord[]>;
  addShare(record: ShareEventRecord): Promise<ShareEventRecord>;
  listShares(userId?: string): Promise<ShareEventRecord[]>;

  // Snapshot / Migration Utilities
  exportSnapshot(): Promise<CodeLandDatabase>;
  importSnapshot(snapshot: CodeLandDatabase): Promise<SnapshotImportStats>;
}
