export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface EndpointParamSpec {
  name: string;
  in: 'path' | 'query';
  type: string;
  required: boolean;
  description: string;
  example: string;
}

export interface ApiEndpointDoc {
  id: string;
  group: string;
  title: string;
  method: HttpMethod;
  path: string;
  requiresAuth: boolean;
  optionalAuth?: boolean;
  requiresAdmin?: boolean;
  summary: string;
  description: string;
  params?: EndpointParamSpec[];
  requestBodyExample?: Record<string, unknown>;
  responseExample: Record<string, unknown>;
}

export const API_ENDPOINT_DOCS: ApiEndpointDoc[] = [
  // Auth
  {
    id: 'auth_register',
    group: 'Auth',
    title: 'Register New User',
    method: 'POST',
    path: '/api/v1/auth/register',
    requiresAuth: false,
    summary: 'Register a new Code Land learner account and issue a Bearer token.',
    description:
      'Creates a user profile with XP, streak, unlocked HTML Island region, and returns a Bearer token for protected endpoints.',
    requestBodyExample: {
      email: 'dev@codeland.ir',
      password: 'password123',
      displayName: 'مهدی رضایی',
      deviceId: 'android_pixel_01',
    },
    responseExample: {
      token: 'cl_9f8a7b6c5d4e3f2a1b0c...',
      tokenType: 'Bearer',
      user: {
        userId: 'usr_a1b2c3d4e5f6',
        email: 'dev@codeland.ir',
        displayName: 'مهدی رضایی',
        xp: 0,
        streakDays: 0,
        unlockedRegionIds: ['html_island'],
      },
    },
  },
  {
    id: 'auth_login',
    group: 'Auth',
    title: 'Login',
    method: 'POST',
    path: '/api/v1/auth/login',
    requiresAuth: false,
    summary: 'Authenticate with email and password to receive a Bearer token.',
    description:
      'Verifies user credentials and issues a new Bearer token to use in the Authorization header.',
    requestBodyExample: {
      email: 'dev@codeland.ir',
      password: 'password123',
    },
    responseExample: {
      token: 'cl_9f8a7b6c5d4e3f2a1b0c...',
      tokenType: 'Bearer',
      expiresAt: '2026-12-17T12:00:00.000Z',
    },
  },
  {
    id: 'auth_logout',
    group: 'Auth',
    title: 'Logout',
    method: 'POST',
    path: '/api/v1/auth/logout',
    requiresAuth: true,
    summary: 'Revoke the current Bearer token.',
    description: 'Invalidates the token provided in the Authorization: Bearer <token> header.',
    responseExample: {
      ok: true,
      message: 'Logged out successfully.',
    },
  },
  {
    id: 'auth_refresh',
    group: 'Auth',
    title: 'Refresh',
    method: 'POST',
    path: '/api/v1/auth/refresh',
    requiresAuth: true,
    summary: 'Rotate and extend the active Bearer token.',
    description: 'Replaces the current Bearer token with a fresh 30-day token.',
    responseExample: {
      token: 'cl_new_token_hex...',
      tokenType: 'Bearer',
      expiresAt: '2026-12-17T12:00:00.000Z',
    },
  },

  // User
  {
    id: 'user_session',
    group: 'User',
    title: 'Device Session (Anonymous Guest)',
    method: 'POST',
    path: '/api/v1/users/session',
    requiresAuth: false,
    optionalAuth: true,
    summary: 'Create or resume an Android device-based learner session.',
    description:
      'Creates a guest learner profile on first launch (issuing a one-time recoveryToken and Bearer token). Resuming bound or strict-policy guest accounts requires either a valid Bearer token or the matching recoveryToken.',
    requestBodyExample: {
      deviceId: 'android_device_01',
      displayName: 'سارا محمدی',
      bindRecovery: false,
    },
    responseExample: {
      created: true,
      recoveryToken: 'cl_rec_9f8a7b6c5d4e3f2a...',
      recoveryBound: false,
      recoveryMode: 'compatible',
      token: 'cl_9f8a7b6c5d4e3f2a1b0c...',
      tokenType: 'Bearer',
      expiresAt: '2026-12-29T12:00:00.000Z',
      user: {
        userId: 'usr_69253c41ae48',
        deviceId: 'android_device_01',
        displayName: 'سارا محمدی',
        xp: 0,
        streakDays: 0,
        unlockedRegionIds: ['html_island'],
      },
    },
  },
  {
    id: 'user_session_bind_recovery',
    group: 'User',
    title: 'Bind Guest Recovery Secret',
    method: 'POST',
    path: '/api/v1/users/session/recovery/bind',
    requiresAuth: true,
    summary: 'Bind or rotate a Keystore-backed recoveryToken for an authenticated guest session.',
    description:
      'Requires an active Bearer token. Enables strict recovery enforcement for this account and returns a recoveryToken to persist in Android Keystore.',
    requestBodyExample: {
      rotate: false,
    },
    responseExample: {
      ok: true,
      recoveryBound: true,
      recoveryMode: 'strict',
      recoveryToken: 'cl_rec_9f8a7b6c5d4e3f2a...',
    },
  },
  {
    id: 'user_me',
    group: 'User',
    title: 'Current User Info',
    method: 'GET',
    path: '/api/v1/auth/me',
    requiresAuth: true,
    summary: 'Fetch the authenticated user profile, entitlements, concept mastery, and recommended weak-spot drill.',
    description: 'Returns XP, Tehran streak, level title, unlocked badges, Pro/IAP entitlements, per-concept masteryPercent, and recommendedDrill.',
    responseExample: {
      user: {
        userId: 'usr_a1b2c3d4e5f6',
        displayName: 'مهدی رضایی',
        xp: 70,
        streakDays: 1,
        entitlements: {
          adFree: false,
          premiumRegionsUnlocked: false,
          isPro: false,
          proExpiresAt: null,
          unlimitedHearts: false,
        },
        levelTitle: { rank: 1, minXp: 0, titleFa: 'کاشف تازه‌کار', titleEn: 'Newbie Explorer' },
      },
      conceptMastery: [
        {
          conceptId: 'concept_html_headings',
          titleFa: 'تیترهای HTML و سلسله‌مراتب',
          regionId: 'html_island',
          regionTitleFa: 'جزیره HTML',
          masteryPercent: 45,
          attemptsCount: 2,
          correctCount: 1,
          mistakesCount: 1,
          unrepairedMistakesCount: 1,
          dueForReview: true,
          practiced: true,
        },
      ],
      recommendedDrill: {
        conceptId: 'concept_html_headings',
        conceptTitleFa: 'تیترهای HTML و سلسله‌مراتب',
        masteryPercent: 45,
        reasonFa: '۱ اشتباه اصلاح‌نشده در این مبحث دارید — با یک مرور ۳ دقیقه‌ای جان بگیرید.',
        suggestedLevelId: 'html_lvl_1',
      },
    },
  },
  {
    id: 'user_list',
    group: 'User',
    title: 'Fetch Users',
    method: 'GET',
    path: '/api/v1/users',
    requiresAuth: true,
    requiresAdmin: true,
    summary: 'List all registered learners and their XP/streak summaries (Admin Auth required).',
    description:
      'Returns learner profiles stored in the backend database. Protected by X-Admin-Key (CODELAND_ADMIN_API_KEY) or signed Admin Session cookie + X-CSRF-Token.',
    responseExample: {
      users: [],
    },
  },
  {
    id: 'user_show',
    group: 'User',
    title: 'Show User',
    method: 'GET',
    path: '/api/v1/users/{userId}',
    requiresAuth: true,
    summary: 'Fetch a single learner profile by userId.',
    description: 'Returns complete XP, rank title, streak, badges, and entitlements for the authenticated learner.',
    params: [
      {
        name: 'userId',
        in: 'path',
        type: 'string',
        required: true,
        description: 'Unique learner ID (e.g. usr_69253c41ae48)',
        example: 'usr_69253c41ae48',
      },
    ],
    responseExample: {
      user: {
        userId: 'usr_69253c41ae48',
        xp: 70,
        streakDays: 1,
      },
    },
  },
  {
    id: 'user_settings',
    group: 'User',
    title: 'Update Settings',
    method: 'PATCH',
    path: '/api/v1/users/{userId}/settings',
    requiresAuth: true,
    summary: 'Update dark/light theme, FA/EN language, and daily reminder schedule.',
    description: 'Persists learner preferences synced with DataStore on Android.',
    params: [
      {
        name: 'userId',
        in: 'path',
        type: 'string',
        required: true,
        description: 'Learner ID',
        example: 'usr_69253c41ae48',
      },
    ],
    requestBodyExample: {
      theme: 'dark',
      language: 'fa',
      dailyReminderEnabled: true,
      reminderHour: 20,
      reminderMinute: 0,
    },
    responseExample: {
      ok: true,
      user: { userId: 'usr_69253c41ae48', settings: { theme: 'dark', language: 'fa' } },
    },
  },

  // Curriculum
  {
    id: 'curriculum_bundle',
    group: 'Curriculum',
    title: 'Fetch Full Curriculum Bundle',
    method: 'GET',
    path: '/api/v1/curriculum',
    requiresAuth: false,
    summary: 'Download the complete offline-compatible Schema v5 JSON bundle (regions, visualDiagrams, capstone levels, sandbox exercises, 3-tier hintsFa, daily tips).',
    description:
      'Matches the exact Kotlinx Serialization schema used in Android app/src/main/assets/curriculum.json.',
    params: [
      {
        name: 'regionId',
        in: 'query',
        type: 'string',
        required: false,
        description: 'Optional region filter (e.g. html_island)',
        example: 'html_island',
      },
    ],
    responseExample: {
      schemaVersion: 5,
      instagramHandle: '@codeland.ir',
      regions: [{ id: 'html_island', titleFa: 'جزیره HTML', levels: [{ id: 'html_lvl_5', isCapstone: true }] }],
    },
  },
  {
    id: 'curriculum_regions',
    group: 'Curriculum',
    title: 'Fetch Regions',
    method: 'GET',
    path: '/api/v1/regions',
    requiresAuth: false,
    summary: 'List all 6 Code Land regions in unlock order with level counts.',
    description: 'Returns HTML Island, CSS Plains, JavaScript Mountains, React Forest, Kotlin & Android Valley, and Git & Tools Harbor.',
    responseExample: {
      regions: [
        { id: 'html_island', orderIndex: 1, titleFa: 'جزیره HTML', levelCount: 5, isPremium: false },
      ],
    },
  },
  {
    id: 'curriculum_region_levels',
    group: 'Curriculum',
    title: 'Show Region Levels',
    method: 'GET',
    path: '/api/v1/regions/{regionId}/levels',
    requiresAuth: false,
    summary: 'Fetch all levels, lessons, code snippets, and 5-question quizzes for a region.',
    description: 'Returns ordered levels belonging to the specified regionId.',
    params: [
      {
        name: 'regionId',
        in: 'path',
        type: 'string',
        required: true,
        description: 'Region identifier',
        example: 'html_island',
      },
    ],
    responseExample: {
      region: { id: 'html_island', titleFa: 'جزیره HTML' },
      levels: [],
    },
  },

  // Daily
  {
    id: 'daily_today',
    group: 'Daily',
    title: 'Fetch Tip & Challenge of the Day',
    method: 'GET',
    path: '/api/v1/daily',
    requiresAuth: false,
    optionalAuth: true,
    summary: 'Get today’s Code Tip of the Day and Daily Challenge (Asia/Tehran calendar).',
    description:
      'Rotates daily based on Tehran timezone and checks if the authenticated learner already solved today’s challenge (public when anonymous; supplying ?userId= requires a matching Bearer token).',
    params: [
      {
        name: 'userId',
        in: 'query',
        type: 'string',
        required: false,
        description: 'Optional learner userId filter (requires matching Authorization: Bearer token).',
        example: 'usr_69253c41ae48',
      },
    ],
    responseExample: {
      tehranDate: '2026-11-29',
      instagramHandle: '@codeland.ir',
      tipOfTheDay: { id: 'tip_01', titleFa: 'جادوی alt روی تصاویر' },
      challengeCompletedToday: false,
    },
  },
  {
    id: 'daily_submit',
    group: 'Daily',
    title: 'Submit Daily Challenge',
    method: 'POST',
    path: '/api/v1/progress/daily-challenge',
    requiresAuth: true,
    summary: 'Grade today’s daily coding challenge and award bonus XP + streak.',
    description: 'Awards bonus XP once per Tehran calendar day and unlocks the daily_hero badge.',
    requestBodyExample: {
      userId: 'usr_69253c41ae48',
      selectedIndex: 1,
    },
    responseExample: {
      isCorrect: true,
      xpEarned: 30,
      newlyUnlockedBadges: ['daily_hero'],
    },
  },

  // Progress
  {
    id: 'progress_complete_level',
    group: 'Progress',
    title: 'Complete Level Quiz',
    method: 'POST',
    path: '/api/v1/progress/complete-level',
    requiresAuth: true,
    summary: 'Submit 5 quiz answers, calculate XP, update streak, unlock next region & check interstitial ad pacing.',
    description:
      'Grades answers server-side (60%+ passes), awards base XP + 20 perfect-quiz bonus, evaluates badges, and sets showInterstitialAd every 2 completed levels (unless adFree).',
    requestBodyExample: {
      userId: 'usr_69253c41ae48',
      levelId: 'html_lvl_1',
      answers: [1, 2, 0, 3, 1],
      usedHint: false,
    },
    responseExample: {
      passed: true,
      perfectQuiz: true,
      correctCount: 5,
      xpEarned: 70,
      showInterstitialAd: false,
      newlyUnlockedBadges: ['first_step', 'perfect_quiz'],
    },
  },
  {
    id: 'leaderboard_list',
    group: 'Progress',
    title: 'Fetch XP Leaderboard',
    method: 'GET',
    path: '/api/v1/leaderboard',
    requiresAuth: false,
    summary: 'Get top learners ranked by XP and streak (privacy-safe public projection).',
    description: 'Returns sorted learner rankings with displayName, xp, streakDays, and levelTitle without exposing emails or internal IDs.',
    params: [
      {
        name: 'limit',
        in: 'query',
        type: 'integer',
        required: false,
        description: 'Maximum entries to return (1-50, default 20)',
        example: '20',
      },
    ],
    responseExample: {
      leaderboard: [
        {
          rank: 1,
          displayName: 'سارا محمدی',
          xp: 420,
          streakDays: 6,
          levelTitle: { rank: 3, minXp: 400, titleFa: 'معمار وب', titleEn: 'Web Builder' },
        },
      ],
    },
  },

  // Monetization & Config
  {
    id: 'config_get',
    group: 'Monetization & Config',
    title: 'Fetch Remote Config',
    method: 'GET',
    path: '/api/v1/config',
    requiresAuth: false,
    summary: 'Get Instagram handle, Adivery/Tapsell ad rules, IAP SKUs, level titles, and badge catalog.',
    description: 'Allows updating watermark handle and ad placement intervals without releasing a new APK.',
    responseExample: {
      instagramHandle: '@codeland.ir',
      ads: { provider: 'adivery', interstitialEveryNLevels: 2, neverShowDuringActiveQuestion: true },
    },
  },
  {
    id: 'config_update',
    group: 'Monetization & Config',
    title: 'Update Remote Config',
    method: 'PATCH',
    path: '/api/v1/config',
    requiresAuth: true,
    requiresAdmin: true,
    summary: 'Update Instagram handle, Android package ID, or Adivery/Tapsell settings (Admin Auth required).',
    description:
      'Persists remote configuration returned to Android clients. Protected by X-Admin-Key (CODELAND_ADMIN_API_KEY) or signed Admin Session cookie + X-CSRF-Token.',
    requestBodyExample: {
      instagramHandle: '@codeland.ir',
      packageName: 'ir.codeland.app',
      ads: {
        provider: 'adivery',
        homeBannerEnabled: true,
        interstitialEveryNLevels: 2,
      },
    },
    responseExample: {
      ok: true,
      config: { instagramHandle: '@codeland.ir' },
    },
  },
  {
    id: 'iap_verify',
    group: 'Monetization & Config',
    title: 'Verify Cafe Bazaar / Myket IAP',
    method: 'POST',
    path: '/api/v1/iap/verify',
    requiresAuth: true,
    summary: 'Verify a store purchase or subscription token from Cafe Bazaar or Myket and grant entitlements.',
    description:
      'Supports remove_ads, premium_regions_pack, pro_monthly, pro_quarterly, pro_annual, heart_refill, and streak_shield SKUs with cross-account replay protection and idempotency.',
    requestBodyExample: {
      userId: 'usr_69253c41ae48',
      store: 'cafebazaar',
      sku: 'pro_monthly',
      purchaseToken: 'bazaar_sandbox_token_987654',
    },
    responseExample: {
      verified: true,
      idempotentReplay: false,
      sandbox: true,
      adFree: true,
      premiumRegionsUnlocked: true,
      isPro: true,
      proExpiresAt: '2026-12-31T12:00:00.000Z',
      unlimitedHearts: true,
      hearts: 5,
      streakFreezes: 1,
      newlyUnlockedBadges: ['supporter'],
    },
  },
  {
    id: 'payments_create',
    group: 'Payments',
    title: 'Create Gateway Checkout Order',
    method: 'POST',
    path: '/api/v1/payments/create',
    requiresAuth: true,
    summary: 'Create a pending payment order (Zarinpal/Zibal or Sandbox) using server-side SKU pricing.',
    description:
      'Looks up SKU pricing exclusively on the server, initiates a Zarinpal (/request.json) or Zibal (/v1/request) session when live mode is configured (or sandbox checkout otherwise), and persists a pending PaymentOrderRecord with an expiration timestamp.',
    requestBodyExample: {
      userId: 'usr_69253c41ae48',
      skuId: 'pro_monthly',
      gateway: 'zarinpal',
      callbackUrl: 'codeland://payment-result',
    },
    responseExample: {
      ok: true,
      orderId: 'ord_a1b2c3d4e5f6',
      skuId: 'pro_monthly',
      amountToman: 99000,
      currency: 'IRT',
      gateway: 'sandbox',
      authority: 'auth_9f8e7d6c5b4a',
      checkoutUrl: 'https://.../api/v1/payments/sandbox-checkout?orderId=ord_a1b2c3d4e5f6&authority=auth_9f8e7d6c5b4a',
      sandbox: true,
      status: 'pending',
      expiresAt: '2026-12-05T12:15:00.000Z',
    },
  },
  {
    id: 'payments_sandbox_checkout',
    group: 'Payments',
    title: 'Open Sandbox Checkout',
    method: 'GET',
    path: '/api/v1/payments/sandbox-checkout',
    requiresAuth: false,
    summary: 'Return sandbox checkout details for a pending test order.',
    description:
      'Development/test helper only. Returns the orderId and authority supplied in the query string. It never verifies a live provider payment and never grants production entitlements.',
    params: [
      {
        name: 'orderId',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Sandbox payment order ID returned by POST /api/v1/payments/create.',
        example: 'ord_a1b2c3d4e5f6',
      },
      {
        name: 'authority',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Sandbox authority returned by POST /api/v1/payments/create.',
        example: 'auth_9f8e7d6c5b4a',
      },
    ],
    responseExample: {
      ok: true,
      mode: 'sandbox',
      sandbox: true,
      entitlementsGranted: false,
      message: 'Sandbox payment gateway checkout page. Sandbox orders can be verified for test status tracking, but NEVER grant production entitlements.',
      orderId: 'ord_a1b2c3d4e5f6',
      authority: 'auth_9f8e7d6c5b4a',
    },
  },
  {
    id: 'payments_callback',
    group: 'Payments',
    title: 'Handle Gateway Redirect Callback',
    method: 'GET',
    path: '/api/v1/payments/callback',
    requiresAuth: false,
    summary: 'Process PSP browser redirect callbacks, run server-to-server verification, and optionally deep-link back to Android.',
    description:
      'Handles Zarinpal (?Authority=...&Status=OK) and Zibal (?trackId=...&success=1) callbacks. Enforces order expiration, atomically transitions pending -> verified/failed, grants entitlements only for live non-sandbox orders, and optionally 302 redirects to a validated codeland:// deep link or same-origin URL.',
    params: [
      { name: 'orderId', in: 'query', type: 'string', required: false, description: 'CodeLand payment orderId', example: 'ord_a1b2c3d4e5f6' },
      { name: 'Authority', in: 'query', type: 'string', required: false, description: 'Zarinpal authority', example: 'A00000000000000000000000000123456789' },
      { name: 'Status', in: 'query', type: 'string', required: false, description: 'Zarinpal OK or NOK status', example: 'OK' },
      { name: 'returnUrl', in: 'query', type: 'string', required: false, description: 'Validated codeland:// deep-link or same-origin URL', example: 'codeland://payment-result' },
    ],
    responseExample: {
      ok: true,
      verified: true,
      status: 'verified',
      entitlementsGranted: false,
    },
  },
  {
    id: 'payments_webhook',
    group: 'Payments',
    title: 'Verify Signed Gateway Webhook',
    method: 'POST',
    path: '/api/v1/payments/webhook',
    requiresAuth: false,
    summary: 'Process HMAC-SHA256 signed payment notifications (fails closed when PAYMENT_WEBHOOK_SECRET is unset).',
    description:
      'Verifies X-Payment-Signature against raw request bytes, performs live gateway confirmation for non-sandbox orders, transitions order atomically, and isolates sandbox orders from production entitlements.',
    requestBodyExample: {
      orderId: 'ord_a1b2c3d4e5f6',
      authority: 'auth_9f8e7d6c5b4a',
      status: 'OK',
    },
    responseExample: {
      ok: true,
      verified: true,
      sandbox: false,
      entitlementsGranted: true,
    },
  },
  {
    id: 'payments_status',
    group: 'Payments',
    title: 'Get Payment Order Status',
    method: 'GET',
    path: '/api/v1/payments/{orderId}',
    requiresAuth: true,
    summary: 'Poll a learner payment order with ownership and TTL expiration enforcement.',
    description:
      'Requires a matching Bearer token. Automatically marks expired pending orders as failed.',
    params: [
      {
        name: 'orderId',
        in: 'path',
        type: 'string',
        required: true,
        description: 'Payment order ID',
        example: 'ord_a1b2c3d4e5f6',
      },
    ],
    responseExample: {
      ok: true,
      expired: false,
      ttlMinutes: 15,
      sandbox: true,
      order: { orderId: 'ord_a1b2c3d4e5f6', status: 'pending' },
    },
  },
  {
    id: 'payments_verify',
    group: 'Payments',
    title: 'Verify Gateway Payment Order',
    method: 'POST',
    path: '/api/v1/payments/verify',
    requiresAuth: true,
    summary: 'Verify a PSP gateway payment server-to-server, grant production entitlements for live orders, and prevent replay.',
    description:
      'Verifies order ownership, enforces expiration, queries the live PSP (/verify.json or /v1/verify), atomically claims pending -> verified, and blocks sandbox orders from granting production entitlements.',
    requestBodyExample: {
      userId: 'usr_69253c41ae48',
      orderId: 'ord_a1b2c3d4e5f6',
      authority: 'auth_9f8e7d6c5b4a',
      status: 'OK',
    },
    responseExample: {
      verified: true,
      idempotentReplay: false,
      sandbox: false,
      entitlementsGranted: true,
      order: {
        orderId: 'ord_a1b2c3d4e5f6',
        skuId: 'pro_monthly',
        amountToman: 99000,
        status: 'verified',
        refId: 'ref_1234567890',
      },
      entitlements: {
        adFree: true,
        premiumRegionsUnlocked: true,
        isPro: true,
        proExpiresAt: '2026-12-31T12:00:00.000Z',
        unlimitedHearts: true,
      },
      newlyUnlockedBadges: ['supporter'],
    },
  },
  {
    id: 'share_track',
    group: 'Monetization & Config',
    title: 'Track Instagram Share Card',
    method: 'POST',
    path: '/api/v1/share/track',
    requiresAuth: false,
    optionalAuth: true,
    summary: 'Log a generated tip/quiz share card and retrieve the watermark handle.',
    description:
      'Tracks Instagram growth shares. Anonymous calls (no Bearer token and no userId) record userId="anonymous" without mutating any learner record. Attributing a share to a specific userId or authenticated learner requires a matching Bearer token.',
    requestBodyExample: {
      cardType: 'tip',
      referenceId: 'tip_01',
    },
    responseExample: {
      ok: true,
      watermarkHandle: '@codeland.ir',
      instagramUrl: 'https://instagram.com/codeland.ir',
    },
  },

  // Admin CMS & Admin Session
  {
    id: 'admin_auth_login',
    group: 'Admin CMS',
    title: 'Admin Session Login',
    method: 'POST',
    path: '/api/v1/admin/auth/login',
    requiresAuth: false,
    summary: 'Exchange CODELAND_ADMIN_API_KEY for a browser HttpOnly Admin Session cookie and CSRF token.',
    description:
      'Sets an HttpOnly signed session cookie (SameSite=None; Secure; Partitioned on HTTPS) and returns a csrfToken for X-CSRF-Token.',
    requestBodyExample: {
      adminKey: '<CODELAND_ADMIN_API_KEY>',
    },
    responseExample: {
      ok: true,
      authenticated: true,
      csrfToken: '9f8a7b6c5d4e3f2a...',
      expiresAt: '2026-12-05T16:00:00.000Z',
    },
  },
  {
    id: 'admin_auth_session',
    group: 'Admin CMS',
    title: 'Check Admin Session',
    method: 'GET',
    path: '/api/v1/admin/auth/session',
    requiresAuth: false,
    summary: 'Check whether a valid browser Admin Session cookie is active.',
    description: 'Reports admin configuration and cookie session status without exposing the server admin key.',
    responseExample: {
      configured: true,
      authenticated: false,
      csrfToken: null,
      expiresAt: null,
    },
  },
  {
    id: 'admin_auth_logout',
    group: 'Admin CMS',
    title: 'Admin Session Logout',
    method: 'POST',
    path: '/api/v1/admin/auth/logout',
    requiresAuth: false,
    summary: 'Clear the browser Admin Session cookie.',
    description: 'Clears the HttpOnly admin session cookie (requires X-CSRF-Token when a cookie session is active).',
    responseExample: {
      ok: true,
      authenticated: false,
    },
  },
  {
    id: 'admin_create_level',
    group: 'Admin CMS',
    title: 'Store Level & Quiz',
    method: 'POST',
    path: '/api/v1/admin/levels',
    requiresAuth: true,
    requiresAdmin: true,
    summary: 'Add a new lesson and 5-question quiz to any region without code changes (Admin Key required).',
    description: 'Appends a new level to the specified region and persists it immediately. Protected by X-Admin-Key.',
    requestBodyExample: {
      regionId: 'css_plains',
      titleFa: 'چیدمان با Flexbox',
      titleEn: 'Flexbox Layout',
      xpReward: 65,
      lesson: {
        titleFa: 'آشنایی با display: flex',
        bodyFa: 'با Flexbox می‌توانیم آیتم‌ها را در سطر یا ستون تراز کنیم.',
        codeLanguage: 'css',
        codeSnippet: '.row {\n  display: flex;\n  gap: 12px;\n}',
      },
      questions: [
        {
          questionFa: 'کدام ویژگی فاصله بین فرزندان Flex را تنظیم می‌کند؟',
          optionsFa: ['float', 'gap', 'z-index', 'font-size'],
          correctIndex: 1,
          explanationFa: 'ویژگی gap فاصله بین آیتم‌های Flex را مشخص می‌کند.',
          hintFa: 'به معنی «فاصله/شکاف» در انگلیسی.',
        },
      ],
    },
    responseExample: {
      ok: true,
      level: { id: 'css_plains_lvl_2_ab12', regionId: 'css_plains' },
    },
  },
  {
    id: 'admin_update_level',
    group: 'Admin CMS',
    title: 'Update Level',
    method: 'PUT',
    path: '/api/v1/admin/levels/{levelId}',
    requiresAuth: true,
    requiresAdmin: true,
    summary: 'Update an existing level’s lesson text, code snippet, or quiz questions (Admin Key required).',
    description: 'Modifies an existing level by ID. Protected by X-Admin-Key.',
    params: [
      {
        name: 'levelId',
        in: 'path',
        type: 'string',
        required: true,
        description: 'Level ID (e.g. html_lvl_1)',
        example: 'html_lvl_1',
      },
    ],
    requestBodyExample: {
      xpReward: 55,
    },
    responseExample: {
      ok: true,
      level: { id: 'html_lvl_1', xpReward: 55 },
    },
  },
  {
    id: 'admin_delete_level',
    group: 'Admin CMS',
    title: 'Destroy Level',
    method: 'DELETE',
    path: '/api/v1/admin/levels/{levelId}',
    requiresAuth: true,
    requiresAdmin: true,
    summary: 'Delete a level by ID (regions always keep at least 1 level; Admin Key required).',
    description: 'Removes the specified level from the database. Protected by X-Admin-Key.',
    params: [
      {
        name: 'levelId',
        in: 'path',
        type: 'string',
        required: true,
        description: 'Level ID to delete',
        example: 'css_plains_lvl_2',
      },
    ],
    responseExample: {
      ok: true,
      deletedId: 'css_plains_lvl_2',
    },
  },
  {
    id: 'admin_create_tip',
    group: 'Admin CMS',
    title: 'Store Daily Tip',
    method: 'POST',
    path: '/api/v1/admin/daily-tips',
    requiresAuth: true,
    requiresAdmin: true,
    summary: 'Add a new Code Tip of the Day to the rotation pool (Admin Key required).',
    description: 'Adds a Persian coding tip with an LTR code snippet and Instagram caption. Protected by X-Admin-Key.',
    requestBodyExample: {
      titleFa: 'میانبر متغیرهای CSS',
      tipFa: 'با Custom Properties می‌توانید رنگ‌های کل پروژه را یک‌جا مدیریت کنید.',
      codeLanguage: 'css',
      codeSnippet: ':root {\n  --brand: #0ea5e9;\n}',
      shareCaptionFa: 'مدیریت رنگ‌ها با CSS Variables',
    },
    responseExample: {
      ok: true,
      tip: { id: 'tip_a1b2c3' },
    },
  },

  // Kotlin Kit & System
  {
    id: 'system_health',
    group: 'System & Kotlin Kit',
    title: 'Health & DB Stats',
    method: 'GET',
    path: '/api/v1/health',
    requiresAuth: false,
    summary: 'Check API readiness, Tehran calendar date, and curriculum counts.',
    description: 'Lightweight health check endpoint.',
    responseExample: {
      ok: true,
      service: 'codeland-backend',
      tehranDate: '2026-11-17',
    },
  },
  {
    id: 'kotlin_kit',
    group: 'System & Kotlin Kit',
    title: 'Fetch Kotlin Integration Kit',
    method: 'GET',
    path: '/api/v1/kotlin-kit',
    requiresAuth: false,
    summary: 'Retrieve ready-to-paste Retrofit, Room, and Kotlinx Serialization files for Android.',
    description: 'Generates Android client files pre-configured with this server’s base URL.',
    responseExample: {
      baseUrl: 'https://...',
      files: [],
    },
  },

  // Analytics (Matomo)
  {
    id: 'analytics_status',
    group: 'Analytics (Matomo)',
    title: 'Matomo Configuration Status',
    method: 'GET',
    path: '/api/v1/analytics/status',
    requiresAuth: false,
    summary: 'Check whether server-side Matomo tracking is configured via environment variables.',
    description: 'Reports enabled state and siteId without exposing any Matomo auth tokens.',
    responseExample: {
      enabled: false,
      siteId: null,
      tokenAuthConfigured: false,
    },
  },
  {
    id: 'analytics_track',
    group: 'Analytics (Matomo)',
    title: 'Track Matomo Event',
    method: 'POST',
    path: '/api/v1/analytics/track',
    requiresAuth: false,
    optionalAuth: true,
    summary: 'Forward a learning or app event from Android/Web to Matomo Tracking HTTP API.',
    description:
      'Supports anonymous analytics when no userId or Bearer token is supplied. Passing userId requires a valid matching Authorization: Bearer token.',
    requestBodyExample: {
      category: 'Learning',
      action: 'lesson_completed',
      name: 'html_lvl_1',
      value: 50,
      screenPath: '/lessons/html_lvl_1',
    },
    responseExample: {
      ok: true,
      matomo: {
        sent: true,
        statusCode: 204,
      },
    },
  },

  // Learning Engine (Duolingo-style Easy -> Hard)
  {
    id: 'learning_path',
    group: 'Learning Engine',
    title: 'Fetch Progressive Learning Path',
    method: 'GET',
    path: '/api/v1/learning/path',
    requiresAuth: false,
    optionalAuth: true,
    summary: 'Fetch units, visualDiagrams, capstone boss levels, and interactive exercises (including sandbox & 3-tier hintsFa).',
    description:
      'Returns the complete ordered curriculum across all 6 regions, sorted strictly Easy -> Medium -> Hard, with visualDiagram models, isCapstone flags, 3-tier hintsFa, and per-user unlock status when authenticated (or if userId query is supplied, requires a matching Bearer token).',
    params: [
      {
        name: 'userId',
        in: 'query',
        type: 'string',
        required: false,
        description: 'Optional learner userId filter (requires matching Authorization: Bearer token).',
        example: 'usr_69253c41ae48',
      },
    ],
    responseExample: {
      tehranDate: '2026-11-29',
      units: [],
      levels: [{ id: 'html_lvl_5', isCapstone: true, lesson: { visualDiagram: { type: 'html_dom' } } }],
      concepts: [],
    },
  },
  {
    id: 'learning_exercise_attempt',
    group: 'Learning Engine',
    title: 'Submit Interactive Exercise Attempt',
    method: 'POST',
    path: '/api/v1/learning/exercise-attempt',
    requiresAuth: true,
    summary: 'Grade predict_output, find_bug, fill_blank, order_lines, or sandbox with hintLevelUsed & clientEventId idempotency.',
    description:
      'Evaluates an interactive exercise attempt (including code assertions/output for sandbox), scales XP fairly by hintLevelUsed (0..3), supports offline replay idempotency via clientEventId, respects Pro unlimitedHearts, and records concept mastery.',
    requestBodyExample: {
      userId: 'usr_69253c41ae48',
      levelId: 'html_lvl_5',
      exerciseId: 'ex_html5_capstone_sandbox',
      submittedCode: '<main><header><h1>سارا</h1></header><section><p>توسعه‌دهنده</p></section><footer>@codeland</footer></main>',
      hintLevelUsed: 1,
      clientEventId: 'evt_offline_sync_001',
    },
    responseExample: {
      isCorrect: true,
      idempotentReplay: false,
      exerciseType: 'sandbox',
      difficulty: 'hard',
      hintLevelUsed: 1,
      xpEarned: 18,
      hearts: 5,
      unlimitedHearts: false,
      mistakeId: null,
    },
  },
  {
    id: 'learning_complete_lesson',
    group: 'Learning Engine',
    title: 'Complete Interactive Lesson',
    method: 'POST',
    path: '/api/v1/learning/complete-lesson',
    requiresAuth: true,
    summary: 'Finish a lesson or capstone boss level idempotently with clientEventId.',
    description:
      'Verifies required exercise progress (including sandbox/capstone completion on isCapstone levels), updates Tehran streak, unlocks next regions/badges, and prevents duplicate XP on offline sync via clientEventId.',
    requestBodyExample: {
      userId: 'usr_69253c41ae48',
      levelId: 'html_lvl_1',
      clientEventId: 'evt_complete_html1_001',
    },
    responseExample: {
      ok: true,
      idempotentReplay: false,
      levelId: 'html_lvl_1',
      isCapstone: false,
      verifiedCorrectCount: 3,
      totalExercises: 3,
      xpEarned: 75,
    },
  },
  {
    id: 'learning_review_center',
    group: 'Learning Engine',
    title: 'Fetch Mistake Bank, Mastery Heatmap & SRS',
    method: 'GET',
    path: '/api/v1/learning/review-center',
    requiresAuth: false,
    optionalAuth: true,
    summary: 'Fetch stored mistakes, due SRS concepts, per-concept masteryPercent, and recommendedDrill.',
    description:
      'Returns Mistake Bank items, Hearts count, lazily initialized due SRS concepts (capped at 10 per day), full conceptMastery breakdown (0-100%), and a recommendedDrill targeting the lowest-mastery concept. Supplying ?userId= requires a matching Bearer token.',
    params: [
      {
        name: 'userId',
        in: 'query',
        type: 'string',
        required: false,
        description: 'Optional learner userId filter (requires matching Authorization: Bearer token).',
        example: 'usr_69253c41ae48',
      },
    ],
    responseExample: {
      hearts: 5,
      dailyCap: 10,
      totalDueCount: 0,
      mistakes: [],
      srsConcepts: [],
      conceptMastery: [],
      recommendedDrill: {
        conceptId: 'concept_html_headings',
        masteryPercent: 45,
        reasonFa: 'تمرین پیشنهادی ۳ دقیقه‌ای',
      },
    },
  },
  {
    id: 'learning_repair_mistake',
    group: 'Learning Engine',
    title: 'Repair Mistake & Restore Heart',
    method: 'POST',
    path: '/api/v1/learning/mistakes/{mistakeId}/repair',
    requiresAuth: true,
    summary: 'Submit the repair micro-question for a recorded mistake to restore +1 Heart, earn +10 XP, and schedule SRS re-test.',
    description: 'Grades the misconception repair check and marks the mistake repaired.',
    params: [
      {
        name: 'mistakeId',
        in: 'path',
        type: 'string',
        required: true,
        description: 'Mistake ID from /api/v1/learning/review-center',
        example: 'mst_1a2b3c4d',
      },
    ],
    requestBodyExample: {
      userId: 'usr_69253c41ae48',
      selectedIndex: 1,
    },
    responseExample: {
      isCorrect: true,
      heartRestored: true,
      hearts: 5,
      xpEarned: 10,
    },
  },
  {
    id: 'learning_srs_review',
    group: 'Learning Engine',
    title: 'Submit Spaced Repetition Quick Check',
    method: 'POST',
    path: '/api/v1/learning/srs/{conceptId}/review',
    requiresAuth: true,
    summary: 'Advance or reinforce a concept along the 1 -> 3 -> 7 -> 14 -> 30 day SRS schedule.',
    description: 'Grades the quick check and schedules the next Tehran review date.',
    params: [
      {
        name: 'conceptId',
        in: 'path',
        type: 'string',
        required: true,
        description: 'Concept ID (e.g., concept_html_headings)',
        example: 'concept_html_headings',
      },
    ],
    requestBodyExample: {
      userId: 'usr_69253c41ae48',
      selectedIndex: 0,
    },
    responseExample: {
      isCorrect: true,
      xpEarned: 15,
    },
  },
  {
    id: 'learning_goals',
    group: 'Learning Engine',
    title: 'Update Daily XP Goal & Streak Freeze',
    method: 'PATCH',
    path: '/api/v1/learning/goals',
    requiresAuth: true,
    summary: 'Persist dailyXpGoal (30/50/100) or activate Streak Freeze / Practice Heart refill.',
    description: 'Updates user learning goals and supportive safeguards server-side.',
    requestBodyExample: {
      userId: 'usr_69253c41ae48',
      dailyXpGoal: 50,
    },
    responseExample: {
      ok: true,
      learningState: { dailyXpGoal: 50, hearts: 5 },
    },
  },
];

export function buildOpenApiSpec(baseUrl: string) {
  const paths: Record<string, Record<string, unknown>> = {};

  for (const ep of API_ENDPOINT_DOCS) {
    if (!paths[ep.path]) {
      paths[ep.path] = {};
    }
    const methodKey = ep.method.toLowerCase();
    const security = ep.requiresAdmin
      ? [{ AdminKeyAuth: [] }, { AdminSessionCookie: [], CsrfTokenHeader: [] }]
      : ep.requiresAuth
        ? [{ BearerAuth: [] }]
        : ep.optionalAuth
          ? [{}, { BearerAuth: [] }]
          : undefined;
    const responses: Record<string, unknown> = {
      '200': {
        description: 'Successful response',
        content: {
          'application/json': {
            example: ep.responseExample,
          },
        },
      },
      '400': {
        description: 'Bad request or validation error',
      },
    };
    if (ep.requiresAuth || ep.optionalAuth || ep.requiresAdmin) {
      responses['401'] = {
        description: 'Unauthorized — missing, invalid, expired, or revoked credentials',
      };
      responses['403'] = {
        description: 'Forbidden — resource ownership mismatch, invalid CSRF token, or insufficient privileges',
      };
    }

    paths[ep.path][methodKey] = {
      tags: [ep.group],
      summary: ep.title,
      description: ep.description,
      ...(security ? { security } : {}),
      ...(ep.params && ep.params.length > 0
        ? {
            parameters: ep.params.map((p) => ({
              name: p.name,
              in: p.in,
              required: p.required,
              description: p.description,
              schema: { type: p.type, example: p.example },
            })),
          }
        : {}),
      ...(ep.requestBodyExample
        ? {
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  example: ep.requestBodyExample,
                },
              },
            },
          }
        : {}),
      responses,
    };
  }

  const cleanBaseUrl = baseUrl.replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '');

  return {
    openapi: '3.1.0',
    info: {
      title: 'Code Land (سرزمین کد)',
      version: '5.1.0',
      description:
        'Code Land Backend API for the Kotlin Jetpack Compose Android app — Schema v5 curriculum, strict Bearer ownership enforcement, separated Admin Key / HttpOnly Admin Session auth, 3-tier hints, live sandbox grading, visual diagrams, capstone boss levels, concept mastery & weak-spot drill, idempotent offline sync, Pro subscriptions, Cafe Bazaar / Myket IAP, and PSP gateway checkout.',
    },
    servers: [
      { url: cleanBaseUrl, description: 'Live Server (Root — routes already include /api/v1 prefix)' },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'Token',
          description: 'Provide your learner bearer token in Authorization: Bearer <token>',
        },
        AdminKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-Admin-Key',
          description:
            'Provide CODELAND_ADMIN_API_KEY in X-Admin-Key header for CMS, config, and user directory endpoints.',
        },
        AdminSessionCookie: {
          type: 'apiKey',
          in: 'cookie',
          name: 'codeland_admin_session',
          description:
            'HttpOnly signed admin session cookie issued by POST /api/v1/admin/auth/login for the React UI.',
        },
        CsrfTokenHeader: {
          type: 'apiKey',
          in: 'header',
          name: 'X-CSRF-Token',
          description:
            'Required alongside AdminSessionCookie for browser admin requests.',
        },
      },
    },
    paths,
  };
}
