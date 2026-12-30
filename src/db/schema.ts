import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type {
  AppRemoteConfig,
  BadgeDefinition,
  DifficultyTier,
  InteractiveExercise,
  LessonContent,
  LevelTitleThreshold,
  NodeKind,
  UnitGuidebook,
  UserLearningState,
  UserSettings,
} from '../shared/codelandTypes.ts';

export interface LevelLearningMetadata {
  contentVersion?: number;
  isCapstone?: boolean;
  difficulty?: DifficultyTier;
  unitNumber?: number;
  unitTitleFa?: string;
  seasonNumber?: number;
  seasonTitleFa?: string;
  nodeType?: NodeKind;
  prerequisiteLevelIds?: string[];
  whyLearnFa?: string;
  unlocksNextFa?: string;
  interactiveExercises?: InteractiveExercise[];
}

export const appConfig = pgTable('app_config', {
  id: integer('id').primaryKey(),
  schemaVersion: integer('schema_version').notNull(),
  instagramHandle: text('instagram_handle').notNull(),
  instagramUrl: text('instagram_url').notNull(),
  packageName: text('package_name').notNull(),
  ads: jsonb('ads').$type<AppRemoteConfig['ads']>().notNull(),
  iap: jsonb('iap').$type<AppRemoteConfig['iap']>().notNull(),
  levelTitles: jsonb('level_titles').$type<LevelTitleThreshold[]>().notNull(),
  badges: jsonb('badges').$type<BadgeDefinition[]>().notNull(),
  unitGuidebooks: jsonb('unit_guidebooks').$type<UnitGuidebook[] | null>(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const regions = pgTable('regions', {
  id: text('id').primaryKey(),
  orderIndex: integer('order_index').notNull(),
  titleFa: text('title_fa').notNull(),
  titleEn: text('title_en').notNull(),
  subtitleFa: text('subtitle_fa').notNull(),
  descriptionFa: text('description_fa').notNull(),
  accentHex: text('accent_hex').notNull(),
  mapNodeKey: text('map_node_key').notNull(),
  isPremium: boolean('is_premium').notNull().default(false),
  requiredSku: text('required_sku'),
});

export const levels = pgTable(
  'levels',
  {
    id: text('id').primaryKey(),
    regionId: text('region_id')
      .notNull()
      .references(() => regions.id, { onDelete: 'cascade' }),
    orderIndex: integer('order_index').notNull(),
    titleFa: text('title_fa').notNull(),
    titleEn: text('title_en').notNull(),
    xpReward: integer('xp_reward').notNull(),
    estimatedMinutes: integer('estimated_minutes').notNull(),
    lesson: jsonb('lesson').$type<LessonContent>().notNull(),
    learningMeta: jsonb('learning_meta').$type<LevelLearningMetadata | null>(),
  },
  (table) => [index('levels_region_id_idx').on(table.regionId)]
);

export const quizQuestions = pgTable(
  'quiz_questions',
  {
    id: text('id').primaryKey(),
    levelId: text('level_id')
      .notNull()
      .references(() => levels.id, { onDelete: 'cascade' }),
    orderIndex: integer('order_index').notNull(),
    questionFa: text('question_fa').notNull(),
    questionEn: text('question_en'),
    optionsFa: jsonb('options_fa').$type<[string, string, string, string]>().notNull(),
    optionsEn: jsonb('options_en').$type<[string, string, string, string] | null>(),
    correctIndex: integer('correct_index').notNull(),
    explanationFa: text('explanation_fa').notNull(),
    hintFa: text('hint_fa').notNull(),
  },
  (table) => [index('quiz_questions_level_id_idx').on(table.levelId)]
);

export const dailyTips = pgTable('daily_tips', {
  id: text('id').primaryKey(),
  orderIndex: integer('order_index').notNull().default(0),
  titleFa: text('title_fa').notNull(),
  tipFa: text('tip_fa').notNull(),
  codeLanguage: text('code_language').notNull(),
  codeSnippet: text('code_snippet').notNull(),
  shareCaptionFa: text('share_caption_fa').notNull(),
});

export const dailyChallenges = pgTable(
  'daily_challenges',
  {
    id: text('id').primaryKey(),
    orderIndex: integer('order_index').notNull().default(0),
    regionId: text('region_id')
      .notNull()
      .references(() => regions.id, { onDelete: 'cascade' }),
    xpBonus: integer('xp_bonus').notNull(),
    questionFa: text('question_fa').notNull(),
    codeSnippet: text('code_snippet').notNull(),
    codeLanguage: text('code_language').notNull(),
    optionsFa: jsonb('options_fa').$type<[string, string, string, string]>().notNull(),
    correctIndex: integer('correct_index').notNull(),
    explanationFa: text('explanation_fa').notNull(),
  },
  (table) => [index('daily_challenges_region_id_idx').on(table.regionId)]
);

export const users = pgTable('users', {
  userId: text('user_id').primaryKey(),
  deviceId: text('device_id').notNull().unique(),
  email: text('email').unique(),
  googleSubject: text('google_subject').unique(),
  passwordHash: text('password_hash'),
  displayName: text('display_name').notNull(),
  xp: integer('xp').notNull().default(0),
  streakDays: integer('streak_days').notNull().default(0),
  bestStreakDays: integer('best_streak_days').notNull().default(0),
  lastActiveDateTehran: text('last_active_date_tehran'),
  levelsCompletedSinceInterstitial: integer('levels_completed_since_interstitial')
    .notNull()
    .default(0),
  shareCount: integer('share_count').notNull().default(0),
  adFree: boolean('ad_free').notNull().default(false),
  premiumRegionsUnlocked: boolean('premium_regions_unlocked').notNull().default(false),
  settings: jsonb('settings').$type<UserSettings>().notNull(),
  learningState: jsonb('learning_state').$type<UserLearningState | null>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
});

export const authTokens = pgTable(
  'auth_tokens',
  {
    token: text('token').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    index('auth_tokens_user_id_idx').on(table.userId),
    index('auth_tokens_expires_at_idx').on(table.expiresAt),
  ]
);

// Shared across Cloud Run instances so admin logout revocation is not process-local.
export const adminSessionRevocations = pgTable(
  'admin_session_revocations',
  {
    jti: text('jti').primaryKey(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('admin_session_revocations_expires_at_idx').on(table.expiresAt)]
);

export const userCompletedLevels = pgTable(
  'user_completed_levels',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    levelId: text('level_id')
      .notNull()
      .references(() => levels.id, { onDelete: 'cascade' }),
    orderIndex: integer('order_index').notNull().default(0),
    completedAt: timestamp('completed_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.levelId] })]
);

export const userUnlockedRegions = pgTable(
  'user_unlocked_regions',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    regionId: text('region_id')
      .notNull()
      .references(() => regions.id, { onDelete: 'cascade' }),
    orderIndex: integer('order_index').notNull().default(0),
    unlockedAt: timestamp('unlocked_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.regionId] })]
);

export const userBadges = pgTable(
  'user_badges',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    badgeId: text('badge_id').notNull(),
    orderIndex: integer('order_index').notNull().default(0),
    unlockedAt: timestamp('unlocked_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.badgeId] })]
);

export const userDailyChallenges = pgTable(
  'user_daily_challenges',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    tehranDate: text('tehran_date').notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.tehranDate] })]
);

export const purchases = pgTable(
  'purchases',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    store: text('store').notNull(),
    sku: text('sku').notNull(),
    purchaseToken: text('purchase_token').notNull(),
    verified: boolean('verified').notNull(),
    sandbox: boolean('sandbox').notNull(),
    verifiedAt: timestamp('verified_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('purchases_user_id_idx').on(table.userId)]
);

export const paymentOrders = pgTable(
  'payment_orders',
  {
    orderId: text('order_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    skuId: text('sku_id').notNull(),
    amountToman: integer('amount_toman').notNull(),
    currency: text('currency').notNull().default('IRT'),
    gateway: text('gateway').notNull(),
    authority: text('authority').notNull().unique(),
    checkoutUrl: text('checkout_url').notNull(),
    status: text('status').notNull().default('pending'),
    sandbox: boolean('sandbox').notNull().default(true),
    refId: text('ref_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
  },
  (table) => [
    index('payment_orders_user_id_idx').on(table.userId),
    index('payment_orders_status_idx').on(table.status),
  ]
);

export const shares = pgTable(
  'shares',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => users.userId, { onDelete: 'set null' }),
    cardType: text('card_type').notNull(),
    referenceId: text('reference_id').notNull(),
    instagramHandle: text('instagram_handle').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('shares_user_id_idx').on(table.userId)]
);

// Drizzle relational definitions
export const regionsRelations = relations(regions, ({ many }) => ({
  levels: many(levels),
  dailyChallenges: many(dailyChallenges),
  unlockedByUsers: many(userUnlockedRegions),
}));

export const levelsRelations = relations(levels, ({ one, many }) => ({
  region: one(regions, {
    fields: [levels.regionId],
    references: [regions.id],
  }),
  questions: many(quizQuestions),
  completedByUsers: many(userCompletedLevels),
}));

export const quizQuestionsRelations = relations(quizQuestions, ({ one }) => ({
  level: one(levels, {
    fields: [quizQuestions.levelId],
    references: [levels.id],
  }),
}));

export const dailyChallengesRelations = relations(dailyChallenges, ({ one }) => ({
  region: one(regions, {
    fields: [dailyChallenges.regionId],
    references: [regions.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  tokens: many(authTokens),
  completedLevels: many(userCompletedLevels),
  unlockedRegions: many(userUnlockedRegions),
  badges: many(userBadges),
  dailyChallenges: many(userDailyChallenges),
  purchases: many(purchases),
  paymentOrders: many(paymentOrders),
  shares: many(shares),
}));

export const authTokensRelations = relations(authTokens, ({ one }) => ({
  user: one(users, {
    fields: [authTokens.userId],
    references: [users.userId],
  }),
}));

export const userCompletedLevelsRelations = relations(userCompletedLevels, ({ one }) => ({
  user: one(users, {
    fields: [userCompletedLevels.userId],
    references: [users.userId],
  }),
  level: one(levels, {
    fields: [userCompletedLevels.levelId],
    references: [levels.id],
  }),
}));

export const userUnlockedRegionsRelations = relations(userUnlockedRegions, ({ one }) => ({
  user: one(users, {
    fields: [userUnlockedRegions.userId],
    references: [users.userId],
  }),
  region: one(regions, {
    fields: [userUnlockedRegions.regionId],
    references: [regions.id],
  }),
}));

export const userBadgesRelations = relations(userBadges, ({ one }) => ({
  user: one(users, {
    fields: [userBadges.userId],
    references: [users.userId],
  }),
}));

export const userDailyChallengesRelations = relations(userDailyChallenges, ({ one }) => ({
  user: one(users, {
    fields: [userDailyChallenges.userId],
    references: [users.userId],
  }),
}));

export const purchasesRelations = relations(purchases, ({ one }) => ({
  user: one(users, {
    fields: [purchases.userId],
    references: [users.userId],
  }),
}));

export const paymentOrdersRelations = relations(paymentOrders, ({ one }) => ({
  user: one(users, {
    fields: [paymentOrders.userId],
    references: [users.userId],
  }),
}));

export const sharesRelations = relations(shares, ({ one }) => ({
  user: one(users, {
    fields: [shares.userId],
    references: [users.userId],
  }),
}));
