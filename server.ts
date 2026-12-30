import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { OAuth2Client } from 'google-auth-library';
import type { NextFunction, Request, Response } from 'express';
import type {
  AppRemoteConfig,
  CodeLanguage,
  DailyTipRecord,
  DifficultyTier,
  IapSku,
  IapStore,
  InteractiveExercise,
  LevelRecord,
  PaymentGatewayProvider,
  PaymentOrderRecord,
  PurchaseVerificationRecord,
  QuizQuestion,
  StoredMistakeItem,
  UserProfile,
} from './src/shared/codelandTypes.ts';
import {
  advanceDailyQuest,
  advanceSrsOnResult,
  applyDailyActivityStreak,
  computeConceptMasteryAndRecommendedDrill,
  createAuthTokenRecord,
  createDefaultUser,
  createGuestRecoveryToken,
  ensureConceptInSrs,
  ensureUserLearningState,
  evaluateAndGrantBadges,
  evaluateInteractiveExercise,
  findProcessedClientEvent,
  getEffectiveEntitlements,
  getTehranDateString,
  hashGuestRecoveryToken,
  hashPassword,
  isAuthTokenExpired,
  recordConceptActivity,
  recordDailyXpAndActiveDate,
  resolveLevelTitle,
  sanitizeUserForResponse,
  saveProcessedClientEvent,
  unlockEntitlementForSku,
  verifyGuestRecoveryToken,
  verifyPassword,
} from './server/db.ts';
import { CONCEPT_CATALOG, SRS_INTERVAL_LADDER_DAYS, UNIT_GUIDEBOOKS } from './server/seedData.ts';
import { buildKotlinIntegrationKit } from './server/kotlinKit.ts';
import {
  extractClientMetadata,
  getMatomoStatus,
  trackMatomoEvent,
  trackMatomoEventAsync,
} from './server/matomo.ts';
import { API_ENDPOINT_DOCS, buildOpenApiSpec } from './server/openapi.ts';
import { createRateLimiter, getClientIp, parsePositiveIntEnv } from './server/rateLimit.ts';
import { getStorage, PostgresStorageAdapter } from './server/storage/index.ts';
import type { StorageAdapter } from './server/storage/index.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

const VALID_LANGUAGES: CodeLanguage[] = ['html', 'css', 'javascript', 'jsx', 'kotlin', 'bash'];
const VALID_SKUS: IapSku[] = [
  'remove_ads',
  'premium_regions_pack',
  'pro_monthly',
  'pro_quarterly',
  'pro_annual',
  'heart_refill',
  'streak_shield',
];
const VALID_STORES: IapStore[] = ['cafebazaar', 'myket'];
const VALID_GATEWAYS: PaymentGatewayProvider[] = ['zarinpal', 'zibal', 'sandbox'];
const SUBSCRIPTION_SKUS = new Set<IapSku>(['pro_monthly', 'pro_quarterly', 'pro_annual']);

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function getPublicOrigin(req: Request): string {
  const envUrl = (process.env.APP_URL || '').trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    return envUrl.replace(/\/+$/, '');
  }
  const proto =
    String(req.headers['x-forwarded-proto'] || req.protocol || 'http')
      .split(',')[0]
      .trim() || 'http';
  const host = String(req.headers['x-forwarded-host'] || req.get('host') || `localhost:${PORT}`)
    .split(',')[0]
    .trim();
  return `${proto}://${host}`;
}

function getTehranDayIndex(tehranDate: string): number {
  const [y, m, d] = tehranDate.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

function safeSecretEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

const ADMIN_SESSION_COOKIE = 'codeland_admin_session';
const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000;

interface AdminSessionPayload {
  sub: 'admin';
  jti: string;
  akfp: string;
  csrf: string;
  iat: number;
  exp: number;
}

function getConfiguredAdminApiKey(): string {
  return (process.env.CODELAND_ADMIN_API_KEY || '').trim();
}

function getAdminKeyFingerprint(adminApiKey: string): string {
  return crypto.createHash('sha256').update(adminApiKey).digest('hex').slice(0, 12);
}

function getAdminSessionSecret(adminApiKey: string): string {
  const explicitSecret = (process.env.CODELAND_ADMIN_SESSION_SECRET || '').trim();
  if (explicitSecret) {
    return explicitSecret;
  }
  return crypto
    .createHmac('sha256', 'codeland-admin-session-v1')
    .update(adminApiKey)
    .digest('hex');
}

function getAllValidAdminSessionSecrets(adminApiKey: string): string[] {
  const secrets = [getAdminSessionSecret(adminApiKey)];
  const prevRaw = (process.env.CODELAND_ADMIN_SESSION_SECRET_PREVIOUS || '').trim();
  if (prevRaw) {
    for (const part of prevRaw.split(',')) {
      const trimmed = part.trim();
      if (trimmed && !secrets.includes(trimmed)) {
        secrets.push(trimmed);
      }
    }
  }
  return secrets;
}

function getGuestRecoveryPolicy(): 'compatible' | 'strict' {
  return (process.env.CODELAND_GUEST_RECOVERY_POLICY || 'compatible').trim().toLowerCase() ===
    'strict'
    ? 'strict'
    : 'compatible';
}

function normalizeOrigin(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function getAllowedOrigins(req: Request): Set<string> {
  const allowed = new Set<string>();
  const publicOrigin = normalizeOrigin(getPublicOrigin(req));
  if (publicOrigin) allowed.add(publicOrigin);

  const reqProto =
    String(req.headers['x-forwarded-proto'] || req.protocol || 'http')
      .split(',')[0]
      .trim() || 'http';
  const reqHost = String(req.headers['x-forwarded-host'] || req.get('host') || '')
    .split(',')[0]
    .trim();
  if (reqHost) {
    const hostOrigin = normalizeOrigin(`${reqProto}://${reqHost}`);
    if (hostOrigin) allowed.add(hostOrigin);
  }

  allowed.add(`http://localhost:${PORT}`);
  allowed.add(`http://127.0.0.1:${PORT}`);

  const configured = (process.env.CORS_ALLOWED_ORIGINS || '').trim();
  if (configured) {
    for (const part of configured.split(',')) {
      const origin = normalizeOrigin(part);
      if (origin) allowed.add(origin);
    }
  }
  return allowed;
}

function isOriginAllowed(req: Request, rawOrigin: string): boolean {
  const normalized = normalizeOrigin(rawOrigin);
  if (!normalized) return false;
  return getAllowedOrigins(req).has(normalized);
}

function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.cookie;
  if (!raw || typeof raw !== 'string') return {};
  const result: Record<string, string> = {};
  for (const pair of raw.split(';')) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function signAdminSession(payload: AdminSessionPayload, secret: string): string {
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifySignedAdminSession(req: Request, adminApiKey: string): AdminSessionPayload | null {
  const cookies = parseCookies(req);
  const rawToken = cookies[ADMIN_SESSION_COOKIE];
  if (!rawToken) return null;
  const parts = rawToken.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const validSecrets = getAllValidAdminSessionSecrets(adminApiKey);
  const sigMatches = validSecrets.some((secret) => {
    const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
    return safeSecretEqual(sigB64, expectedSig);
  });
  if (!sigMatches) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as Partial<AdminSessionPayload>;
    const nowMs = Date.now();
    if (
      parsed.sub !== 'admin' ||
      typeof parsed.jti !== 'string' ||
      !parsed.jti ||
      typeof parsed.akfp !== 'string' ||
      parsed.akfp !== getAdminKeyFingerprint(adminApiKey) ||
      typeof parsed.csrf !== 'string' ||
      !parsed.csrf ||
      typeof parsed.iat !== 'number' ||
      !Number.isFinite(parsed.iat) ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp) ||
      parsed.iat > parsed.exp ||
      parsed.exp <= nowMs
    ) {
      return null;
    }
    return parsed as AdminSessionPayload;
  } catch {
    return null;
  }
}

function isHttpsRequest(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return req.secure || proto === 'https';
}

function buildAdminSessionCookieHeader(req: Request, value: string, maxAgeSeconds: number): string {
  const clampedMaxAge = Math.max(0, Math.floor(maxAgeSeconds));
  const baseParts = [
    `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/api/v1',
    `Max-Age=${clampedMaxAge}`,
    'HttpOnly',
  ];
  if (clampedMaxAge <= 0) {
    baseParts.push('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
  }
  if (isHttpsRequest(req)) {
    baseParts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    baseParts.push('SameSite=Lax');
  }
  return baseParts.join('; ');
}

async function requireAdminAuth(req: Request, res: Response, storage: StorageAdapter): Promise<boolean> {
  const configuredKey = getConfiguredAdminApiKey();
  if (!configuredKey) {
    res.status(401).json({
      error: 'Admin access is disabled because CODELAND_ADMIN_API_KEY is not configured on the server.',
    });
    return false;
  }

  const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  if (originHeader && !isOriginAllowed(req, originHeader)) {
    res.status(403).json({ error: 'Forbidden. Cross-origin admin request denied.' });
    return false;
  }

  // Never treat learner Bearer Authorization tokens as admin credentials.
  const xAdminKey =
    typeof req.headers['x-admin-key'] === 'string' ? req.headers['x-admin-key'].trim() : '';

  if (xAdminKey) {
    if (!safeSecretEqual(xAdminKey, configuredKey)) {
      res.status(403).json({ error: 'Forbidden. Invalid admin key.' });
      return false;
    }
    return true;
  }

  const session = verifySignedAdminSession(req, configuredKey);
  if (!session) {
    res.status(401).json({
      error: 'Unauthorized. Provide X-Admin-Key header or sign in to an admin browser session.',
    });
    return false;
  }

  // Revocation state is persisted in PostgreSQL so every Cloud Run instance
  // observes logout immediately; process-local maps are not sufficient.
  if (await storage.isAdminSessionJtiRevoked(session.jti)) {
    res.status(401).json({ error: 'Unauthorized. Admin session has been revoked.' });
    return false;
  }

  const csrfHeader =
    typeof req.headers['x-csrf-token'] === 'string' ? req.headers['x-csrf-token'].trim() : '';
  if (!csrfHeader || !safeSecretEqual(csrfHeader, session.csrf)) {
    res.status(403).json({ error: 'Forbidden. Missing or invalid X-CSRF-Token.' });
    return false;
  }

  return true;
}

const googleOAuthClient = new OAuth2Client();

async function verifyGoogleIdentityToken(
  idToken: string,
  audience: string
): Promise<{ subject: string; email: string; displayName?: string }> {
  const ticket = await googleOAuthClient.verifyIdToken({ idToken, audience });
  const payload = ticket.getPayload();

  if (
    !payload?.sub ||
    !payload.email ||
    payload.email_verified !== true
  ) {
    throw new Error('Google ID token does not contain a verified email and subject.');
  }

  return {
    subject: payload.sub,
    email: payload.email.trim().toLowerCase(),
    ...(payload.name ? { displayName: payload.name } : {}),
  };
}

export type GoogleIdTokenVerifier = typeof verifyGoogleIdentityToken;

async function resolveUserFromBearer(req: Request, storage: StorageAdapter) {
  const token = extractBearerToken(req);
  if (!token) return null;
  const tokenRecord = await storage.getAuthToken(token);
  if (!tokenRecord) return null;
  if (isAuthTokenExpired(tokenRecord.expiresAt)) {
    await storage.deleteAuthToken(token);
    return null;
  }
  const user = await storage.getUserById(tokenRecord.userId);
  if (!user) return null;
  return { token, tokenRecord, user };
}

/**
 * Verifies an in-app purchase token against Cafe Bazaar or Myket developer APIs.
 * TODO: Set IAP_SANDBOX="false" and configure CAFEBAZAAR_ACCESS_TOKEN / MYKET_ACCESS_TOKEN
 * in environment variables before publishing to production.
 */
async function verifyStorePurchaseToken(params: {
  store: IapStore;
  sku: IapSku;
  purchaseToken: string;
  packageName: string;
}): Promise<{ verified: boolean; sandbox: boolean; detail: string }> {
  const sandboxMode = (process.env.IAP_SANDBOX || 'true').toLowerCase() !== 'false';
  const bazaarToken = (process.env.CAFEBAZAAR_ACCESS_TOKEN || '').trim();
  const myketToken = (process.env.MYKET_ACCESS_TOKEN || '').trim();

  if (sandboxMode || (params.store === 'cafebazaar' && !bazaarToken) || (params.store === 'myket' && !myketToken)) {
    const validTokenFormat = params.purchaseToken.trim().length >= 6;
    return {
      verified: validTokenFormat,
      sandbox: true,
      detail: validTokenFormat
        ? 'Verified in Sandbox mode (TODO: configure live store developer token for production).'
        : 'Purchase token must be at least 6 characters.',
    };
  }

  if (params.store === 'cafebazaar') {
    const resourceKind = SUBSCRIPTION_SKUS.has(params.sku) ? 'subscriptions' : 'inapp';
    const url =
      resourceKind === 'subscriptions'
        ? `https://pardakht.cafebazaar.ir/devapi/v2/api/applications/${encodeURIComponent(
            params.packageName
          )}/subscriptions/${encodeURIComponent(params.sku)}/purchases/${encodeURIComponent(params.purchaseToken)}/`
        : `https://pardakht.cafebazaar.ir/devapi/v2/api/validate/${encodeURIComponent(
            params.packageName
          )}/inapp/${encodeURIComponent(params.sku)}/purchases/${encodeURIComponent(params.purchaseToken)}/`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${bazaarToken}` },
    });
    if (!res.ok) {
      return { verified: false, sandbox: false, detail: `Cafe Bazaar API returned HTTP ${res.status}` };
    }
    const payload = (await res.json()) as { purchaseState?: number; autoRenewing?: boolean };
    const active = payload.purchaseState === 0 || (resourceKind === 'subscriptions' && payload.autoRenewing === true);
    return {
      verified: active,
      sandbox: false,
      detail: active ? 'Cafe Bazaar purchase verified.' : 'Purchase cancelled or refunded.',
    };
  }

  const myketResource = SUBSCRIPTION_SKUS.has(params.sku) ? 'subscriptions' : 'products';
  const myketUrl = `https://developer.myket.ir/api/applications/${encodeURIComponent(
    params.packageName
  )}/purchases/${myketResource}/${encodeURIComponent(params.sku)}/tokens/${encodeURIComponent(params.purchaseToken)}`;
  const myketRes = await fetch(myketUrl, {
    headers: { 'X-Access-Token': myketToken },
  });
  if (!myketRes.ok) {
    return { verified: false, sandbox: false, detail: `Myket API returned HTTP ${myketRes.status}` };
  }
  const myketPayload = (await myketRes.json()) as { purchaseState?: number };
  return {
    verified: myketPayload.purchaseState === 0,
    sandbox: false,
    detail: myketPayload.purchaseState === 0 ? 'Myket purchase verified.' : 'Purchase cancelled or invalid.',
  };
}

const DIFFICULTY_RANK: Record<DifficultyTier, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

function sortExercisesEasyToHard(exercises?: InteractiveExercise[]): InteractiveExercise[] {
  if (!Array.isArray(exercises)) return [];
  return [...exercises].sort(
    (a, b) => (DIFFICULTY_RANK[a.difficulty] ?? 2) - (DIFFICULTY_RANK[b.difficulty] ?? 2)
  );
}

async function resolveAuthenticatedUser(
  req: Request,
  storage: StorageAdapter,
  options?: { allowAnonymous?: boolean; expectedUserId?: string; explicitUserId?: unknown }
): Promise<
  | { user: UserProfile; authError?: never }
  | { user: null; authError?: string; status?: number }
> {
  const bearer = extractBearerToken(req);
  if (!bearer) {
    if (options?.allowAnonymous) {
      return { user: null };
    }
    return {
      user: null,
      authError:
        'Unauthorized. Provide Authorization: Bearer <token> from /api/v1/users/session or /api/v1/auth/login.',
      status: 401,
    };
  }

  const resolved = await resolveUserFromBearer(req, storage);
  if (!resolved) {
    return { user: null, authError: 'Invalid or expired Bearer token.', status: 401 };
  }

  if (options?.explicitUserId !== undefined && options?.explicitUserId !== null) {
    if (
      typeof options.explicitUserId !== 'string' ||
      options.explicitUserId.trim() !== resolved.user.userId
    ) {
      return {
        user: null,
        authError: 'Forbidden. Token does not match requested userId.',
        status: 403,
      };
    }
  }

  if (options?.expectedUserId !== undefined && resolved.user.userId !== options.expectedUserId) {
    return {
      user: null,
      authError: 'Forbidden. Token does not match requested userId.',
      status: 403,
    };
  }

  return { user: resolved.user };
}

function buildUserResponse(user: UserProfile, config: AppRemoteConfig) {
  const rank = resolveLevelTitle(user.xp, config.levelTitles);
  const todayTehran = getTehranDateString();
  ensureUserLearningState(user, todayTehran);
  return {
    ...sanitizeUserForResponse(user),
    levelTitle: rank,
  };
}

function sanitizeLeaderboardDisplayName(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return 'کدآموز';
  const emailMatch = /^([^\s@]{1,64})@([^\s@]+\.[^\s@]+)$/.exec(trimmed);
  if (emailMatch) {
    const local = emailMatch[1];
    const domain = emailMatch[2];
    const prefix = local.slice(0, Math.min(2, local.length));
    return `${prefix}***@${domain}`;
  }
  return trimmed;
}

function getPaymentOrderTtlMinutes(): number {
  const parsed = Number.parseInt((process.env.PAYMENT_ORDER_TTL_MINUTES || '15').trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 15;
  return Math.min(1440, parsed);
}

function isPaymentOrderExpired(order: PaymentOrderRecord, nowMs: number = Date.now()): boolean {
  if (order.status !== 'pending' && order.status !== 'initializing') return false;
  const createdMs = Date.parse(order.createdAt);
  if (!Number.isFinite(createdMs)) return true;
  return createdMs + getPaymentOrderTtlMinutes() * 60_000 <= nowMs;
}

function resolveValidatedGatewayBaseUrl(
  rawConfigured: string,
  gateway: PaymentGatewayProvider
): URL {
  const candidate =
    rawConfigured.trim() ||
    (gateway === 'zibal' ? 'https://gateway.zibal.ir' : 'https://api.zarinpal.com/pg/v4/payment');
  const parsed = new URL(candidate);
  const hostname = parsed.hostname.toLowerCase();
  const allowedHosts = gateway === 'zibal'
    ? new Set(['gateway.zibal.ir'])
    : new Set(['api.zarinpal.com', 'sandbox.zarinpal.com']);

  // Do not allow arbitrary public HTTPS hosts here. This URL is fetched by the
  // server and therefore must be a fixed, provider-specific allowlist to avoid
  // SSRF through a compromised/misconfigured environment variable.
  if (
    parsed.protocol !== 'https:' ||
    !allowedHosts.has(hostname) ||
    (parsed.port && parsed.port !== '443') ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error(
      `PAYMENT_GATEWAY_BASE_URL must use an approved HTTPS ${gateway} gateway host without credentials, custom ports, query, or fragment.`
    );
  }

  if (gateway === 'zibal') {
    if (parsed.pathname !== '/' && parsed.pathname !== '') {
      throw new Error('Zibal PAYMENT_GATEWAY_BASE_URL must be the gateway origin (https://gateway.zibal.ir).');
    }
    parsed.pathname = '';
    return parsed;
  }

  if (parsed.pathname !== '/' && parsed.pathname !== '' && parsed.pathname !== '/pg/v4/payment') {
    throw new Error('Zarinpal PAYMENT_GATEWAY_BASE_URL must be the API origin or /pg/v4/payment endpoint.');
  }
  parsed.pathname = '/pg/v4/payment';
  return parsed;
}

function validateClientCallbackReturnUrl(req: Request, rawUrl: unknown): string | null {
  if (rawUrl === undefined || rawUrl === null || rawUrl === '') {
    return null;
  }
  if (typeof rawUrl !== 'string') {
    throw new Error('callbackUrl must be a string when provided.');
  }
  const trimmed = rawUrl.trim();
  if (/^codeland:\/\/[a-z0-9._~:/?#[\]@!$&'()*+,;=%-]+$/i.test(trimmed)) {
    return trimmed;
  }
  const serverOrigin = normalizeOrigin(getPublicOrigin(req));
  const parsedOrigin = normalizeOrigin(trimmed);
  if (!parsedOrigin || !serverOrigin || parsedOrigin !== serverOrigin) {
    throw new Error('callbackUrl must match the backend origin or use the codeland:// app scheme.');
  }
  return trimmed;
}

async function createLiveGatewayOrder(params: {
  gateway: PaymentGatewayProvider;
  gatewayUrl: URL;
  merchantId: string;
  orderId: string;
  userId: string;
  skuId: IapSku;
  amountToman: number;
  titleFa: string;
  serverCallbackUrl: string;
  fetchFn: typeof fetch;
}): Promise<{ ok: true; authority: string; checkoutUrl: string } | { ok: false; status: number; error: string }> {
  const cleanBase = params.gatewayUrl.toString().replace(/\/+$/, '');
  const origin = params.gatewayUrl.origin;

  if (params.gateway === 'zibal') {
    const gwRes = await params.fetchFn(`${cleanBase}/v1/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchant: params.merchantId,
        amount: params.amountToman * 10,
        callbackUrl: params.serverCallbackUrl,
        orderId: params.orderId,
        description: `${params.titleFa} (${params.orderId})`,
      }),
    });
    if (!gwRes.ok) {
      return { ok: false, status: 502, error: `Zibal gateway request failed with HTTP ${gwRes.status}.` };
    }
    const gwJson = (await gwRes.json()) as { result?: number; trackId?: string | number; message?: string };
    const trackId = gwJson.trackId ? String(gwJson.trackId).trim() : '';
    if (gwJson.result !== 100 || !trackId) {
      return {
        ok: false,
        status: 502,
        error: gwJson.message || 'Zibal gateway did not issue a valid trackId.',
      };
    }
    return {
      ok: true,
      authority: trackId,
      checkoutUrl: `${origin}/start/${encodeURIComponent(trackId)}`,
    };
  }

  const requestUrl = `${cleanBase}/request.json`;
  // Zarinpal's REST API host is not the browser checkout host. Always redirect
  // customers to the payment-page host (use the sandbox host only when explicitly
  // configured for sandbox gateway testing).
  const startPayBase = params.gateway === 'zarinpal'
    ? (params.gatewayUrl.hostname.toLowerCase().includes('sandbox')
        ? 'https://sandbox.zarinpal.com/pg/StartPay'
        : 'https://www.zarinpal.com/pg/StartPay')
    : `${origin}/StartPay`;

  const gwRes = await params.fetchFn(requestUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      merchant_id: params.merchantId,
      amount: params.amountToman * 10,
      description: `${params.titleFa} (${params.orderId})`,
      callback_url: params.serverCallbackUrl,
      metadata: { orderId: params.orderId, userId: params.userId, skuId: params.skuId },
    }),
  });
  if (!gwRes.ok) {
    return { ok: false, status: 502, error: `Zarinpal gateway request failed with HTTP ${gwRes.status}.` };
  }
  const gwJson = (await gwRes.json()) as { data?: { authority?: string; code?: number } };
  const liveAuthority = gwJson.data?.authority?.trim();
  if (!liveAuthority || (gwJson.data?.code !== undefined && gwJson.data.code !== 100)) {
    return { ok: false, status: 502, error: 'Payment gateway did not return a valid authority.' };
  }
  return {
    ok: true,
    authority: liveAuthority,
    checkoutUrl: `${startPayBase}/${encodeURIComponent(liveAuthority)}`,
  };
}

function buildGatewayCheckoutUrl(gateway: PaymentGatewayProvider, gatewayUrl: URL, authority: string): string {
  const encodedAuthority = encodeURIComponent(authority);
  if (gateway === 'zibal') {
    return `${gatewayUrl.origin}/start/${encodedAuthority}`;
  }
  const checkoutBase = gatewayUrl.hostname.toLowerCase().includes('sandbox')
    ? 'https://sandbox.zarinpal.com/pg/StartPay'
    : 'https://www.zarinpal.com/pg/StartPay';
  return `${checkoutBase}/${encodedAuthority}`;
}

function gatewayUrlForOrderCheckoutUrl(
  gateway: PaymentGatewayProvider,
  authority: string
): string {
  const configured = (process.env.PAYMENT_GATEWAY_BASE_URL || '').trim();
  const gatewayUrl = resolveValidatedGatewayBaseUrl(configured, gateway);
  return buildGatewayCheckoutUrl(gateway, gatewayUrl, authority);
}

async function verifyLiveGatewayOrder(params: {
  order: PaymentOrderRecord;
  merchantId: string;
  gatewayUrl: URL;
  fetchFn: typeof fetch;
}): Promise<
  | { outcome: 'verified'; refId: string }
  | { outcome: 'rejected'; detail: string }
  | { outcome: 'error'; status: number; detail: string }
> {
  const cleanBase = params.gatewayUrl.toString().replace(/\/+$/, '');

  try {
    if (params.order.gateway === 'zibal') {
      const numericTrack = Number(params.order.authority);
      const trackId = Number.isFinite(numericTrack) ? numericTrack : params.order.authority;
      const verifyRes = await params.fetchFn(`${cleanBase}/v1/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant: params.merchantId,
          trackId,
        }),
      });
      if (!verifyRes.ok) {
        return {
          outcome: 'error',
          status: 502,
          detail: `Zibal gateway verification failed with HTTP ${verifyRes.status}.`,
        };
      }
      const verifyJson = (await verifyRes.json()) as {
        result?: number;
        refNumber?: string | number;
        message?: string;
      };
      if (verifyJson.result !== 100 && verifyJson.result !== 201) {
        return {
          outcome: 'rejected',
          detail: verifyJson.message || 'Zibal payment verification rejected by gateway.',
        };
      }
      return {
        outcome: 'verified',
        refId: String(verifyJson.refNumber || params.order.authority),
      };
    }

    const verifyUrl = `${cleanBase}/verify.json`;
    const verifyRes = await params.fetchFn(verifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchant_id: params.merchantId,
        amount: params.order.amountToman * 10,
        authority: params.order.authority,
      }),
    });
    if (!verifyRes.ok) {
      return {
        outcome: 'error',
        status: 502,
        detail: `Gateway verification failed with HTTP ${verifyRes.status}.`,
      };
    }
    const verifyJson = (await verifyRes.json()) as {
      data?: { code?: number; ref_id?: string | number };
    };
    if (verifyJson.data?.code !== 100 && verifyJson.data?.code !== 101) {
      return { outcome: 'rejected', detail: 'Payment verification rejected by gateway.' };
    }
    return {
      outcome: 'verified',
      refId: verifyJson.data?.ref_id ? String(verifyJson.data.ref_id) : params.order.authority,
    };
  } catch (err) {
    return {
      outcome: 'error',
      status: 502,
      detail: err instanceof Error ? err.message : 'Failed to contact payment gateway.',
    };
  }
}

const rawRequestBodies = new WeakMap<Request, Buffer>();

export interface ServerRateLimitOverrides {
  windowMs?: number;
  loginMax?: number;
  sessionMax?: number;
  adminLoginMax?: number;
  paymentCreateMax?: number;
  paymentVerifyMax?: number;
  paymentCallbackMax?: number;
  paymentWebhookMax?: number;
}

async function completePaymentWithEntitlements(
  storage: StorageAdapter,
  order: PaymentOrderRecord,
  refId: string
): Promise<{
  order: PaymentOrderRecord;
  user: UserProfile | null;
  newlyUnlockedBadges: string[];
} | null> {
  const verifiedAt = new Date().toISOString();

  // Sandbox orders are only marked for test inspection. They never touch learner
  // entitlements, even if a test gateway reports success.
  if (order.sandbox) {
    const claimed = await storage.claimPendingPaymentOrderStatus({
      orderId: order.orderId,
      expectedAuthority: order.authority,
      nextStatus: 'verified',
      refId,
      verifiedAt,
    });
    return claimed ? { order: claimed, user: null, newlyUnlockedBadges: [] } : null;
  }

  const [allRegions, allLevels] = await Promise.all([
    storage.getRegions(),
    storage.getLevels(),
  ]);
  let newlyUnlockedBadges: string[] = [];
  const completion = await storage.completePaymentOrderWithUser({
    orderId: order.orderId,
    expectedAuthority: order.authority,
    userId: order.userId,
    refId,
    verifiedAt,
    applyEntitlements: (currentUser) => {
      unlockEntitlementForSku({ regions: allRegions }, currentUser, order.skuId);
      newlyUnlockedBadges = evaluateAndGrantBadges({ levels: allLevels }, currentUser, {
        purchased: true,
      });
    },
  });

  return completion
    ? { order: completion.order, user: completion.user, newlyUnlockedBadges }
    : null;
}

export async function createServer(options?: {
  skipFrontendMiddleware?: boolean;
  postgresAdapter?: PostgresStorageAdapter;
  gatewayFetch?: typeof fetch;
  googleIdTokenVerifier?: GoogleIdTokenVerifier;
  rateLimitOverrides?: ServerRateLimitOverrides;
}) {
  if (options?.postgresAdapter && !(options.postgresAdapter instanceof PostgresStorageAdapter)) {
    throw new Error('Only PostgresStorageAdapter is supported.');
  }
  const storage: StorageAdapter = options?.postgresAdapter ?? getStorage();
  const gatewayFetch: typeof fetch = options?.gatewayFetch ?? fetch;
  const googleIdTokenVerifier =
    options?.googleIdTokenVerifier ?? verifyGoogleIdentityToken;
  const connectionInfo = await storage.verifyConnection();
  const app = express();
  app.set('trust proxy', 1);
  app.use(
    express.json({
      limit: '512kb',
      verify: (req, _res, buf) => {
        rawRequestBodies.set(req as Request, buf);
      },
    })
  );

  const rlWindowMs =
    options?.rateLimitOverrides?.windowMs ??
    parsePositiveIntEnv('CODELAND_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000);

  const loginRateLimiter = createRateLimiter({
    name: 'auth_login',
    windowMs: rlWindowMs,
    maxRequests:
      options?.rateLimitOverrides?.loginMax ??
      parsePositiveIntEnv('CODELAND_RATE_LIMIT_LOGIN_MAX', 15),
    // Keep an IP-wide bucket as well as (not instead of) any edge-level
    // account protection. Including the email in the sole key let an attacker
    // bypass the limit by varying email addresses from the same IP.
    keyGenerator: (req) => getClientIp(req),
  });

  const guestSessionRateLimiter = createRateLimiter({
    name: 'users_session',
    windowMs: rlWindowMs,
    maxRequests:
      options?.rateLimitOverrides?.sessionMax ??
      parsePositiveIntEnv('CODELAND_RATE_LIMIT_SESSION_MAX', 30),
  });

  const adminLoginRateLimiter = createRateLimiter({
    name: 'admin_auth_login',
    windowMs: rlWindowMs,
    maxRequests:
      options?.rateLimitOverrides?.adminLoginMax ??
      parsePositiveIntEnv('CODELAND_RATE_LIMIT_ADMIN_LOGIN_MAX', 10),
  });

  const paymentCreateRateLimiter = createRateLimiter({
    name: 'payments_create',
    windowMs: rlWindowMs,
    maxRequests:
      options?.rateLimitOverrides?.paymentCreateMax ??
      parsePositiveIntEnv('CODELAND_RATE_LIMIT_PAYMENT_CREATE_MAX', 20),
    keyGenerator: (req) => {
      const bearer = extractBearerToken(req) || 'anon';
      const tokenHash = crypto.createHash('sha256').update(bearer).digest('hex').slice(0, 12);
      return `${getClientIp(req)}:${tokenHash}`;
    },
  });

  const paymentVerifyRateLimiter = createRateLimiter({
    name: 'payments_verify',
    windowMs: rlWindowMs,
    maxRequests:
      options?.rateLimitOverrides?.paymentVerifyMax ??
      parsePositiveIntEnv('CODELAND_RATE_LIMIT_PAYMENT_VERIFY_MAX', 30),
    // Bucket by caller identity rather than a caller-controlled orderId or
    // authority; otherwise changing those values bypasses the limiter.
    keyGenerator: (req) => {
      const bearer = extractBearerToken(req) || 'anon';
      const tokenHash = crypto.createHash('sha256').update(bearer).digest('hex').slice(0, 12);
      return `${getClientIp(req)}:${tokenHash}`;
    },
  });

  const paymentCallbackRateLimiter = createRateLimiter({
    name: 'payments_callback',
    windowMs: rlWindowMs,
    maxRequests:
      options?.rateLimitOverrides?.paymentCallbackMax ??
      parsePositiveIntEnv('CODELAND_RATE_LIMIT_PAYMENT_CALLBACK_MAX', 120),
  });

  const paymentWebhookRateLimiter = createRateLimiter({
    name: 'payments_webhook',
    windowMs: rlWindowMs,
    maxRequests:
      options?.rateLimitOverrides?.paymentWebhookMax ??
      parsePositiveIntEnv('CODELAND_RATE_LIMIT_PAYMENT_WEBHOOK_MAX', 120),
  });

  app.use('/api', (req: Request, res: Response, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Vary', 'Origin');

    const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (originHeader) {
      if (isOriginAllowed(req, originHeader)) {
        res.setHeader('Access-Control-Allow-Origin', originHeader);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Content-Type, Authorization, X-Admin-Key, X-CSRF-Token'
        );
      } else {
        if (req.method === 'OPTIONS' || !['GET', 'HEAD'].includes(req.method)) {
          res.status(403).json({ error: 'CORS origin not allowed.' });
          return;
        }
      }
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // OpenAPI 3.1 Spec & Docs Metadata
  app.get('/api/v1/openapi.json', (req: Request, res: Response) => {
    const origin = getPublicOrigin(req);
    const spec = buildOpenApiSpec(origin);
    if (req.query.download === '1' || req.query.download === 'true') {
      res.setHeader('Content-Disposition', 'attachment; filename="codeland-openapi.json"');
    }
    res.json(spec);
  });

  app.get('/api/v1/docs-meta', (req: Request, res: Response) => {
    const origin = getPublicOrigin(req);
    res.json({
      title: 'Code Land Backend API',
      persianTitle: 'سرزمین کد',
      version: 'v1.2.0',
      prodBaseUrl: origin,
      localBaseUrl: `http://localhost:${PORT}`,
      apiPrefix: '/api/v1',
      endpoints: API_ENDPOINT_DOCS,
    });
  });

  // Google account linking and login.
  app.post(
    '/api/v1/auth/google/link',
    loginRateLimiter,
    asyncHandler(async (req: Request, res: Response) => {
      const resolved = await resolveUserFromBearer(req, storage);
      if (!resolved) {
        res.status(401).json({ error: 'A valid guest or account Bearer token is required.' });
        return;
      }

      const body = (req.body || {}) as { idToken?: unknown };
      const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
      if (!idToken || idToken.length > 12000) {
        res.status(400).json({ error: 'A valid Google ID token is required.' });
        return;
      }

      const audience = (process.env.GOOGLE_WEB_CLIENT_ID || '').trim();
      if (!audience) {
        res.status(503).json({ error: 'Google authentication is not configured on the server.' });
        return;
      }

      let identity: Awaited<ReturnType<typeof verifyGoogleIdentityToken>>;
      try {
        identity = await googleIdTokenVerifier(idToken, audience);
      } catch {
        res.status(401).json({ error: 'Google ID token is invalid, expired, or not issued for this app.' });
        return;
      }

      if (
        resolved.user.googleSubject &&
        resolved.user.googleSubject !== identity.subject
      ) {
        res.status(409).json({
          error: 'This CodeLand account is already registered. Sign in with its existing method.',
        });
        return;
      }

      let user: UserProfile;
      try {
        user = await storage.linkGoogleAccount(
          resolved.user.userId,
          identity.subject,
          identity.email,
          identity.displayName
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : '';
        if (message.startsWith('Google account conflict:')) {
          res.status(409).json({ error: message });
          return;
        }
        throw error;
      }

      const tokenRec = await storage.createAuthToken(createAuthTokenRecord(user.userId));
      const config = await storage.getConfig();

      trackMatomoEventAsync({
        category: 'Auth',
        action: 'google_link',
        userId: user.userId,
        screenPath: '/auth/google/link',
        ...extractClientMetadata(req),
      });

      res.json({
        linked: true,
        token: tokenRec.token,
        tokenType: 'Bearer',
        expiresAt: tokenRec.expiresAt,
        user: buildUserResponse(user, config),
      });
    })
  );

  app.post(
    '/api/v1/auth/google/login',
    loginRateLimiter,
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as { idToken?: unknown };
      const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
      if (!idToken || idToken.length > 12000) {
        res.status(400).json({ error: 'A valid Google ID token is required.' });
        return;
      }

      const audience = (process.env.GOOGLE_WEB_CLIENT_ID || '').trim();
      if (!audience) {
        res.status(503).json({ error: 'Google authentication is not configured on the server.' });
        return;
      }

      let identity: Awaited<ReturnType<typeof verifyGoogleIdentityToken>>;
      try {
        identity = await googleIdTokenVerifier(idToken, audience);
      } catch {
        res.status(401).json({ error: 'Google ID token is invalid, expired, or not issued for this app.' });
        return;
      }

      const user = await storage.getUserByGoogleSubject(identity.subject);
      if (!user) {
        res.status(404).json({
          error: 'No CodeLand account is linked to this Google account. Resume the original guest account and link Google first.',
          googleAccountNotLinked: true,
        });
        return;
      }

      const tokenRec = await storage.createAuthToken(createAuthTokenRecord(user.userId));
      const config = await storage.getConfig();

      trackMatomoEventAsync({
        category: 'Auth',
        action: 'google_login',
        userId: user.userId,
        screenPath: '/auth/google/login',
        ...extractClientMetadata(req),
      });

      res.json({
        token: tokenRec.token,
        tokenType: 'Bearer',
        expiresAt: tokenRec.expiresAt,
        user: buildUserResponse(user, config),
      });
    })
  );

  // Auth Endpoints (Bearer Token)
  app.post(
    '/api/v1/auth/register',
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as {
        email?: unknown;
        password?: unknown;
        displayName?: unknown;
        deviceId?: unknown;
        recoveryToken?: unknown;
      };

      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : 'کاشف کد';
      const deviceId =
        typeof body.deviceId === 'string' && body.deviceId.trim().length >= 3
          ? body.deviceId.trim()
          : `email_${email}`;

      const hasBearer = Boolean(extractBearerToken(req));
      const bearerResolved = hasBearer ? await resolveUserFromBearer(req, storage) : null;
      if (hasBearer && !bearerResolved) {
        res.status(401).json({ error: 'Invalid or expired Bearer token.' });
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Valid email is required.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }

      const existingEmail = await storage.getUserByEmail(email);
      if (existingEmail) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const explicitDeviceId =
        typeof body.deviceId === 'string' && body.deviceId.trim().length >= 3;
      const existingByDevice = await storage.getUserByDeviceId(deviceId);

      let user: UserProfile;
      if (existingByDevice) {
        if (existingByDevice.email || existingByDevice.passwordHash) {
          res.status(409).json({
            error: explicitDeviceId
              ? 'An account is already registered for this deviceId. Sign in via /api/v1/auth/login.'
              : 'An account with this email already exists.',
          });
          return;
        }
        if (bearerResolved && bearerResolved.user.userId !== existingByDevice.userId) {
          res.status(403).json({
            error: 'Forbidden. Bearer token belongs to a different account.',
          });
          return;
        }
        const providedRecoveryToken =
          typeof body.recoveryToken === 'string' ? body.recoveryToken.trim() : '';
        const expectedRecoveryHash = existingByDevice.learningState?.securityMeta?.guestRecoveryHash;
        const recoveryTokenValid = Boolean(
          providedRecoveryToken &&
            expectedRecoveryHash &&
            verifyGuestRecoveryToken(providedRecoveryToken, expectedRecoveryHash)
        );
        if (providedRecoveryToken && !recoveryTokenValid) {
          res.status(401).json({ error: 'Invalid guest recoveryToken.', recoveryRequired: true });
          return;
        }
        const bearerMatches = Boolean(
          bearerResolved && bearerResolved.user.userId === existingByDevice.userId
        );
        const isBound = Boolean(
          existingByDevice.learningState?.securityMeta?.guestRecoveryBoundByClient
        );
        if (
          (getGuestRecoveryPolicy() === 'strict' || isBound) &&
          !bearerMatches &&
          !recoveryTokenValid
        ) {
          res.status(401).json({
            error:
              'Valid Bearer token or guest recoveryToken is required to upgrade this device account.',
            recoveryRequired: true,
          });
          return;
        }

        // Upgrade passwordless device account in-place, preserving XP, streaks, and progress
        existingByDevice.email = email;
        existingByDevice.passwordHash = hashPassword(password);
        if (
          displayName &&
          displayName !== 'کاشف کد' &&
          (bearerMatches || recoveryTokenValid || !isBound)
        ) {
          existingByDevice.displayName = displayName;
        }
        existingByDevice.updatedAt = new Date().toISOString();
        user = existingByDevice;
      } else {
        user = createDefaultUser(deviceId, displayName, {
          email,
          passwordHash: hashPassword(password),
        });
      }

      await storage.saveUser(user);
      const tokenRec = await storage.createAuthToken(createAuthTokenRecord(user.userId));
      const config = await storage.getConfig();

      trackMatomoEventAsync({
        category: 'Auth',
        action: 'register',
        userId: user.userId,
        screenPath: '/auth/register',
        ...extractClientMetadata(req),
      });

      res.status(201).json({
        token: tokenRec.token,
        tokenType: 'Bearer',
        expiresAt: tokenRec.expiresAt,
        user: buildUserResponse(user, config),
      });
    })
  );

  app.post(
    '/api/v1/auth/login',
    loginRateLimiter,
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as { email?: unknown; password?: unknown };
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';

      const user = email ? await storage.getUserByEmail(email) : null;
      if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const tokenRec = await storage.createAuthToken(createAuthTokenRecord(user.userId));
      const config = await storage.getConfig();

      trackMatomoEventAsync({
        category: 'Auth',
        action: 'login',
        userId: user.userId,
        screenPath: '/auth/login',
        ...extractClientMetadata(req),
      });

      res.json({
        token: tokenRec.token,
        tokenType: 'Bearer',
        expiresAt: tokenRec.expiresAt,
        user: buildUserResponse(user, config),
      });
    })
  );

  app.post(
    '/api/v1/auth/logout',
    asyncHandler(async (req: Request, res: Response) => {
      const resolved = await resolveUserFromBearer(req, storage);
      if (!resolved) {
        res.status(401).json({ error: 'Unauthorized. Provide Authorization: Bearer <token>.' });
        return;
      }
      await storage.deleteAuthToken(resolved.token);
      res.json({ ok: true, message: 'Logged out successfully.' });
    })
  );

  app.post(
    '/api/v1/auth/refresh',
    asyncHandler(async (req: Request, res: Response) => {
      const resolved = await resolveUserFromBearer(req, storage);
      if (!resolved) {
        res.status(401).json({ error: 'Unauthorized. Provide Authorization: Bearer <token>.' });
        return;
      }
      const rotated = await storage.rotateAuthToken(
        resolved.token,
        resolved.user.userId,
        createAuthTokenRecord(resolved.user.userId)
      );
      if (!rotated) {
        res.status(401).json({ error: 'Invalid, expired, or already rotated Bearer token.' });
        return;
      }
      res.json({
        token: rotated.token,
        tokenType: 'Bearer',
        expiresAt: rotated.expiresAt,
      });
    })
  );

  app.get(
    '/api/v1/auth/me',
    asyncHandler(async (req: Request, res: Response) => {
      const resolved = await resolveUserFromBearer(req, storage);
      if (!resolved) {
        res.status(401).json({ error: 'Unauthorized. Provide Authorization: Bearer <token>.' });
        return;
      }
      const [config, allLevels] = await Promise.all([storage.getConfig(), storage.getLevels()]);
      const todayTehran = getTehranDateString();
      const { conceptMastery, recommendedDrill } = computeConceptMasteryAndRecommendedDrill(
        resolved.user,
        allLevels,
        todayTehran
      );
      res.json({
        user: buildUserResponse(resolved.user, config),
        conceptMastery,
        recommendedDrill,
      });
    })
  );

  // Browser Admin Session Auth (HttpOnly cookie + CSRF token)
  app.post('/api/v1/admin/auth/login', adminLoginRateLimiter, (req: Request, res: Response) => {
    const configuredKey = getConfiguredAdminApiKey();
    if (!configuredKey) {
      res.status(401).json({
        error:
          'Admin access is disabled because CODELAND_ADMIN_API_KEY is not configured on the server.',
      });
      return;
    }

    const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (originHeader && !isOriginAllowed(req, originHeader)) {
      res.status(403).json({ error: 'Forbidden. Cross-origin admin login denied.' });
      return;
    }

    const body = (req.body || {}) as { adminKey?: unknown };
    const providedKey =
      (typeof body.adminKey === 'string' ? body.adminKey.trim() : '') ||
      (typeof req.headers['x-admin-key'] === 'string' ? req.headers['x-admin-key'].trim() : '');

    if (!providedKey) {
      res.status(401).json({ error: 'Admin API key is required.' });
      return;
    }

    if (!safeSecretEqual(providedKey, configuredKey)) {
      res.status(403).json({ error: 'Forbidden. Invalid admin key.' });
      return;
    }

    const nowMs = Date.now();
    const expMs = nowMs + ADMIN_SESSION_TTL_MS;
    const csrfToken = crypto.randomBytes(24).toString('hex');
    const jti = crypto.randomBytes(16).toString('hex');
    const signedCookieValue = signAdminSession(
      {
        sub: 'admin',
        jti,
        akfp: getAdminKeyFingerprint(configuredKey),
        csrf: csrfToken,
        iat: nowMs,
        exp: expMs,
      },
      getAdminSessionSecret(configuredKey)
    );

    res.setHeader(
      'Set-Cookie',
      buildAdminSessionCookieHeader(req, signedCookieValue, Math.floor(ADMIN_SESSION_TTL_MS / 1000))
    );
    res.json({
      ok: true,
      authenticated: true,
      csrfToken,
      expiresAt: new Date(expMs).toISOString(),
    });
  });

  app.get('/api/v1/admin/auth/session', asyncHandler(async (req: Request, res: Response) => {
    const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (originHeader && !isOriginAllowed(req, originHeader)) {
      res.status(403).json({ error: 'Forbidden. Cross-origin admin session check denied.' });
      return;
    }

    const configuredKey = getConfiguredAdminApiKey();
    if (!configuredKey) {
      res.json({
        configured: false,
        authenticated: false,
        csrfToken: null,
        expiresAt: null,
      });
      return;
    }

    const session = verifySignedAdminSession(req, configuredKey);
    const revoked = session ? await storage.isAdminSessionJtiRevoked(session.jti) : false;
    const activeSession = session && !revoked ? session : null;
    res.json({
      configured: true,
      authenticated: Boolean(activeSession),
      csrfToken: activeSession ? activeSession.csrf : null,
      expiresAt: activeSession ? new Date(activeSession.exp).toISOString() : null,
    });
  }));

  app.post('/api/v1/admin/auth/logout', asyncHandler(async (req: Request, res: Response) => {
    const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (originHeader && !isOriginAllowed(req, originHeader)) {
      res.status(403).json({ error: 'Forbidden. Cross-origin admin logout denied.' });
      return;
    }

    const configuredKey = getConfiguredAdminApiKey();
    if (configuredKey) {
      const existing = verifySignedAdminSession(req, configuredKey);
      if (existing) {
        const csrfHeader =
          typeof req.headers['x-csrf-token'] === 'string'
            ? req.headers['x-csrf-token'].trim()
            : '';
        if (!csrfHeader || !safeSecretEqual(csrfHeader, existing.csrf)) {
          res.status(403).json({ error: 'Forbidden. Missing or invalid X-CSRF-Token.' });
          return;
        }
        await storage.revokeAdminSessionJti(existing.jti, new Date(existing.exp).toISOString());
      }
    }
    res.setHeader('Set-Cookie', buildAdminSessionCookieHeader(req, '', 0));
    res.json({ ok: true, authenticated: false });
  }));

  // 1. Health check (verifies live database connectivity; returns 503 on failure)
  app.get(
    '/api/v1/health',
    asyncHandler(async (_req: Request, res: Response) => {
      try {
        const [conn, stats] = await Promise.all([
          storage.verifyConnection(),
          storage.getHealthStats(),
        ]);
        res.json({
          ok: true,
          service: 'codeland-backend',
          storageDriver: storage.driverName,
          database: conn.databaseName,
          schemaVerified: conn.schemaVerified,
          schemaVersion: stats.schemaVersion,
          tehranDate: getTehranDateString(),
          stats: {
            regionsCount: stats.regionsCount,
            levelsCount: stats.levelsCount,
            questionsCount: stats.questionsCount,
            dailyTipsCount: stats.dailyTipsCount,
            usersCount: stats.usersCount,
          },
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        res.status(503).json({
          ok: false,
          service: 'codeland-backend',
          storageDriver: storage.driverName,
          error: err instanceof Error ? err.message : 'Database connection unavailable.',
          timestamp: new Date().toISOString(),
        });
      }
    })
  );

  // 2. Remote Config
  app.get(
    '/api/v1/config',
    asyncHandler(async (_req: Request, res: Response) => {
      const config = await storage.getConfig();
      res.json(config);
    })
  );

  app.patch(
    '/api/v1/config',
    asyncHandler(async (req: Request, res: Response) => {
      if (!(await requireAdminAuth(req, res, storage))) return;
      const config = await storage.getConfig();
      const body = (req.body || {}) as {
        instagramHandle?: unknown;
        instagramUrl?: unknown;
        packageName?: unknown;
        ads?: Partial<typeof config.ads>;
      };

      if (typeof body.instagramHandle === 'string' && body.instagramHandle.trim()) {
        const normalized = body.instagramHandle.trim().startsWith('@')
          ? body.instagramHandle.trim()
          : `@${body.instagramHandle.trim()}`;
        config.instagramHandle = normalized;
        if (!body.instagramUrl) {
          config.instagramUrl = `https://instagram.com/${normalized.slice(1)}`;
        }
      }
      if (typeof body.instagramUrl === 'string' && body.instagramUrl.trim()) {
        config.instagramUrl = body.instagramUrl.trim();
      }
      if (typeof body.packageName === 'string' && body.packageName.trim()) {
        config.packageName = body.packageName.trim();
      }
      if (body.ads && typeof body.ads === 'object') {
        if (body.ads.provider === 'adivery' || body.ads.provider === 'tapsell') {
          config.ads.provider = body.ads.provider;
        }
        if (typeof body.ads.homeBannerEnabled === 'boolean') {
          config.ads.homeBannerEnabled = body.ads.homeBannerEnabled;
        }
        if (
          typeof body.ads.interstitialEveryNLevels === 'number' &&
          body.ads.interstitialEveryNLevels >= 1 &&
          body.ads.interstitialEveryNLevels <= 10
        ) {
          config.ads.interstitialEveryNLevels = Math.floor(body.ads.interstitialEveryNLevels);
        }
        if (typeof body.ads.rewardedHintEnabled === 'boolean') {
          config.ads.rewardedHintEnabled = body.ads.rewardedHintEnabled;
        }
        if (typeof body.ads.rewardedBonusChallengeEnabled === 'boolean') {
          config.ads.rewardedBonusChallengeEnabled = body.ads.rewardedBonusChallengeEnabled;
        }
      }

      const saved = await storage.saveConfig(config);
      res.json({ ok: true, config: saved });
    })
  );

  // 3. Full Curriculum Bundle
  app.get(
    '/api/v1/curriculum',
    asyncHandler(async (req: Request, res: Response) => {
      const regionId = typeof req.query.regionId === 'string' ? req.query.regionId.trim() : undefined;
      const download = req.query.download === '1' || req.query.download === 'true';
      const bundle = await storage.getCurriculumBundle(regionId || undefined);

      if (download) {
        const fileName = regionId ? `${regionId}.json` : 'curriculum.json';
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      }
      res.json(bundle);
    })
  );

  // 4. Regions & Levels
  app.get(
    '/api/v1/regions',
    asyncHandler(async (_req: Request, res: Response) => {
      const [allRegions, allLevels] = await Promise.all([
        storage.getRegions(),
        storage.getLevels(),
      ]);
      const regions = allRegions.map((region) => ({
        ...region,
        levelCount: allLevels.filter((l) => l.regionId === region.id).length,
      }));
      res.json({ regions });
    })
  );

  app.get(
    '/api/v1/regions/:regionId/levels',
    asyncHandler(async (req: Request, res: Response) => {
      const regionId = String(req.params.regionId || '');
      const region = await storage.getRegionById(regionId);
      if (!region) {
        res.status(404).json({ error: 'Region not found' });
        return;
      }
      const levels = await storage.getLevels(regionId);
      res.json({ region, levels });
    })
  );

  // 5. Daily Coding Tip + Daily Challenge
  app.get(
    '/api/v1/daily',
    asyncHandler(async (req: Request, res: Response) => {
      const hasExplicitUserId = req.query.userId !== undefined;
      const resolved = hasExplicitUserId
        ? await resolveAuthenticatedUser(req, storage, { explicitUserId: req.query.userId })
        : await resolveAuthenticatedUser(req, storage, { allowAnonymous: true });
      if (resolved.authError) {
        res.status(resolved.status || 401).json({ error: resolved.authError });
        return;
      }

      const [config, dailyTips, dailyChallenges] = await Promise.all([
        storage.getConfig(),
        storage.getDailyTips(),
        storage.getDailyChallenges(),
      ]);
      const tehranDate = getTehranDateString();
      const dayIdx = getTehranDayIndex(tehranDate);
      const tipOfTheDay = dailyTips[dayIdx % dailyTips.length];
      const dailyChallenge = dailyChallenges[dayIdx % dailyChallenges.length];
      const user = resolved.user;

      res.json({
        tehranDate,
        instagramHandle: config.instagramHandle,
        tipOfTheDay,
        dailyChallenge,
        challengeCompletedToday: user ? user.completedDailyChallengeDates.includes(tehranDate) : false,
      });
    })
  );

  // 6. User Sessions & Profiles
  app.get(
    '/api/v1/users',
    asyncHandler(async (req: Request, res: Response) => {
      if (!(await requireAdminAuth(req, res, storage))) return;
      const [allUsers, config] = await Promise.all([storage.listUsers(), storage.getConfig()]);
      const users = allUsers.map((u) => buildUserResponse(u, config));
      res.json({ users });
    })
  );

  app.get(
    '/api/v1/leaderboard',
    asyncHandler(async (req: Request, res: Response) => {
      const rawLimit = Number(req.query.limit ?? 20);
      const limit = Number.isFinite(rawLimit)
        ? Math.min(50, Math.max(1, Math.floor(rawLimit)))
        : 20;
      const [allUsers, config] = await Promise.all([storage.listUsers(), storage.getConfig()]);
      const leaderboard = [...allUsers]
        .sort((a, b) => b.xp - a.xp || b.streakDays - a.streakDays)
        .slice(0, limit)
        .map((u, idx) => ({
          rank: idx + 1,
          displayName: sanitizeLeaderboardDisplayName(u.displayName),
          xp: u.xp,
          streakDays: u.streakDays,
          levelTitle: resolveLevelTitle(u.xp, config.levelTitles),
        }));
      res.json({ leaderboard });
    })
  );

  app.post(
    '/api/v1/users/session',
    guestSessionRateLimiter,
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as {
        deviceId?: unknown;
        displayName?: unknown;
        recoveryToken?: unknown;
        bindRecovery?: unknown;
      };
      const deviceId = typeof body.deviceId === 'string' ? body.deviceId.trim() : '';
      if (deviceId.length < 3) {
        res.status(400).json({ error: 'deviceId must be at least 3 characters.' });
        return;
      }

      const hasBearer = Boolean(extractBearerToken(req));
      const bearerResolved = hasBearer ? await resolveUserFromBearer(req, storage) : null;
      if (hasBearer && !bearerResolved) {
        res.status(401).json({ error: 'Invalid or expired Bearer token.' });
        return;
      }

      const config = await storage.getConfig();
      const policy = getGuestRecoveryPolicy();
      const existing = await storage.getUserByDeviceId(deviceId);
      if (existing) {
        if (existing.passwordHash) {
          res.status(409).json({
            error: 'This account is password-protected. Sign in via /api/v1/auth/login.',
          });
          return;
        }

        if (bearerResolved && bearerResolved.user.userId !== existing.userId) {
          res.status(403).json({
            error: 'Forbidden. Bearer token belongs to a different account.',
          });
          return;
        }

        const bearerMatchesExisting = Boolean(
          bearerResolved && bearerResolved.user.userId === existing.userId
        );
        const providedRecoveryToken =
          typeof body.recoveryToken === 'string' ? body.recoveryToken.trim() : '';
        const ls = ensureUserLearningState(existing);
        const expectedRecoveryHash = ls.securityMeta?.guestRecoveryHash;
        const recoveryTokenValid = Boolean(
          providedRecoveryToken &&
            expectedRecoveryHash &&
            verifyGuestRecoveryToken(providedRecoveryToken, expectedRecoveryHash)
        );

        if (providedRecoveryToken && !recoveryTokenValid) {
          res.status(401).json({
            error: 'Invalid guest recoveryToken.',
            recoveryRequired: true,
          });
          return;
        }

        const isBound = Boolean(ls.securityMeta?.guestRecoveryBoundByClient);
        if ((policy === 'strict' || isBound) && !bearerMatchesExisting && !recoveryTokenValid) {
          res.status(401).json({
            error:
              'Guest recovery proof (recoveryToken or active Bearer token) is required to resume this account.',
            recoveryRequired: true,
          });
          return;
        }

        // Prevent unauthenticated displayName overwrites on existing guest accounts.
        let modified = false;
        if (
          (bearerMatchesExisting || recoveryTokenValid) &&
          typeof body.displayName === 'string' &&
          body.displayName.trim()
        ) {
          existing.displayName = body.displayName.trim();
          modified = true;
        }
        if ((bearerMatchesExisting || recoveryTokenValid) && body.bindRecovery === true && !isBound) {
          ls.securityMeta = {
            ...ls.securityMeta,
            guestRecoveryBoundByClient: true,
          };
          modified = true;
        }
        if (modified) {
          existing.updatedAt = new Date().toISOString();
          await storage.saveUser(existing);
        }

        const tokenRec = await storage.createAuthToken(createAuthTokenRecord(existing.userId));
        res.json({
          created: false,
          recoveryBound: Boolean(ls.securityMeta?.guestRecoveryBoundByClient),
          recoveryMode: policy === 'strict' || ls.securityMeta?.guestRecoveryBoundByClient ? 'strict' : 'compatible',
          token: tokenRec.token,
          tokenType: 'Bearer',
          expiresAt: tokenRec.expiresAt,
          user: buildUserResponse(existing, config),
        });
        return;
      }

      const recoveryToken = createGuestRecoveryToken();
      const bindRecovery = body.bindRecovery === true;
      const created = createDefaultUser(
        deviceId,
        typeof body.displayName === 'string' ? body.displayName : undefined
      );
      const ls = ensureUserLearningState(created);
      ls.securityMeta = {
        guestRecoveryHash: hashGuestRecoveryToken(recoveryToken),
        guestRecoveryBoundByClient: bindRecovery,
        recoveryIssuedAt: new Date().toISOString(),
      };
      await storage.saveUser(created);
      const tokenRec = await storage.createAuthToken(createAuthTokenRecord(created.userId));

      trackMatomoEventAsync({
        category: 'Auth',
        action: 'device_session_created',
        userId: created.userId,
        screenPath: '/onboarding',
        ...extractClientMetadata(req),
      });

      res.status(201).json({
        created: true,
        recoveryToken,
        recoveryBound: bindRecovery,
        recoveryMode: policy === 'strict' || bindRecovery ? 'strict' : 'compatible',
        token: tokenRec.token,
        tokenType: 'Bearer',
        expiresAt: tokenRec.expiresAt,
        user: buildUserResponse(created, config),
      });
    })
  );

  app.post(
    '/api/v1/users/session/recovery/bind',
    asyncHandler(async (req: Request, res: Response) => {
      const resolved = await resolveAuthenticatedUser(req, storage);
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }

      const user = resolved.user;
      const body = (req.body || {}) as { rotate?: unknown };
      const ls = ensureUserLearningState(user);
      const shouldRotate = body.rotate === true || !ls.securityMeta?.guestRecoveryHash;
      let recoveryToken: string | undefined;

      if (shouldRotate || !ls.securityMeta?.guestRecoveryBoundByClient) {
        recoveryToken = createGuestRecoveryToken();
        ls.securityMeta = {
          guestRecoveryHash: hashGuestRecoveryToken(recoveryToken),
          guestRecoveryBoundByClient: true,
          recoveryIssuedAt: new Date().toISOString(),
        };
      }

      user.updatedAt = new Date().toISOString();
      await storage.saveUser(user);
      const config = await storage.getConfig();

      res.json({
        ok: true,
        recoveryBound: true,
        recoveryMode: 'strict',
        ...(recoveryToken ? { recoveryToken } : {}),
        user: buildUserResponse(user, config),
      });
    })
  );

  app.get(
    '/api/v1/users/:userId',
    asyncHandler(async (req: Request, res: Response) => {
      const targetUserId = String(req.params.userId || '').trim();
      const resolved = await resolveAuthenticatedUser(req, storage, { expectedUserId: targetUserId });
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }
      const config = await storage.getConfig();
      res.json({ user: buildUserResponse(resolved.user, config) });
    })
  );

  app.patch(
    '/api/v1/users/:userId/settings',
    asyncHandler(async (req: Request, res: Response) => {
      const targetUserId = String(req.params.userId || '').trim();
      const resolved = await resolveAuthenticatedUser(req, storage, { expectedUserId: targetUserId });
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }
      const user = resolved.user;
      const body = (req.body || {}) as {
        displayName?: unknown;
        theme?: unknown;
        language?: unknown;
        dailyReminderEnabled?: unknown;
        reminderHour?: unknown;
        reminderMinute?: unknown;
      };

      if (typeof body.displayName === 'string' && body.displayName.trim()) {
        user.displayName = body.displayName.trim();
      }
      if (body.theme === 'dark' || body.theme === 'light') {
        user.settings.theme = body.theme;
      }
      if (body.language === 'fa' || body.language === 'en') {
        user.settings.language = body.language;
      }
      if (typeof body.dailyReminderEnabled === 'boolean') {
        user.settings.dailyReminderEnabled = body.dailyReminderEnabled;
      }
      if (typeof body.reminderHour === 'number' && body.reminderHour >= 0 && body.reminderHour <= 23) {
        user.settings.reminderHour = Math.floor(body.reminderHour);
      }
      if (typeof body.reminderMinute === 'number' && body.reminderMinute >= 0 && body.reminderMinute <= 59) {
        user.settings.reminderMinute = Math.floor(body.reminderMinute);
      }
      user.updatedAt = new Date().toISOString();
      await storage.saveUser(user);
      const config = await storage.getConfig();
      res.json({ ok: true, user: buildUserResponse(user, config) });
    })
  );

  // 7. Complete Level & Grade Quiz
  app.post(
    '/api/v1/progress/complete-level',
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as {
        userId?: unknown;
        levelId?: unknown;
        answers?: unknown;
        usedHint?: unknown;
      };

      const resolved = await resolveAuthenticatedUser(req, storage, {
        explicitUserId: body.userId,
      });
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }
      const user = resolved.user;
      const level = typeof body.levelId === 'string' ? await storage.getLevelById(body.levelId) : null;
      if (!level) {
        res.status(404).json({ error: 'Level not found.' });
        return;
      }

      const [allRegions, allLevels, config] = await Promise.all([
        storage.getRegions(),
        storage.getLevels(),
        storage.getConfig(),
      ]);

      const alreadyCompleted = user.completedLevelIds.includes(level.id);
      const missingPrerequisiteLevelIds = (level.prerequisiteLevelIds ?? []).filter(
        (prerequisiteId) => !user.completedLevelIds.includes(prerequisiteId),
      );
      if (!alreadyCompleted && missingPrerequisiteLevelIds.length > 0) {
        res.status(403).json({
          error: 'این درس هنوز باز نشده است؛ ابتدا مراحل پیش‌نیاز را کامل کنید.',
          code: 'LESSON_LOCKED',
          levelId: level.id,
          missingPrerequisiteLevelIds,
        });
        return;
      }

      const region = allRegions.find((r) => r.id === level.regionId);
      const effectiveEntitlements = getEffectiveEntitlements(user);
      if (region?.isPremium && !effectiveEntitlements.premiumRegionsUnlocked) {
        res.status(403).json({
          error: 'This region requires the premium_regions_pack IAP or active Pro subscription.',
          requiredSku: region.requiredSku,
        });
        return;
      }

      if (!Array.isArray(body.answers) || body.answers.length !== level.questions.length) {
        res.status(400).json({
          error: `Expected ${level.questions.length} answers for level ${level.id}.`,
        });
        return;
      }

      const answers = body.answers.map((a) => Number(a));
      let correctCount = 0;
      const questionResults = level.questions.map((q, idx) => {
        const isCorrect = answers[idx] === q.correctIndex;
        if (isCorrect) correctCount += 1;
        return {
          questionId: q.id,
          selectedIndex: answers[idx],
          correctIndex: q.correctIndex,
          isCorrect,
          explanationFa: q.explanationFa,
        };
      });

      const passThreshold = Math.ceil(level.questions.length * 0.6);
      const passed = correctCount >= passThreshold;
      const perfectQuiz = correctCount === level.questions.length;
      let xpEarned = 0;
      let newlyUnlockedRegionId: string | null = null;
      let showInterstitialAd = false;
      const todayTehran = getTehranDateString();

      if (passed) {
        applyDailyActivityStreak(user, todayTehran);

        if (!alreadyCompleted) {
          user.completedLevelIds.push(level.id);
          xpEarned = level.xpReward + (perfectQuiz ? 20 : 0);
        } else {
          xpEarned = 10;
        }

        user.xp += xpEarned;
        recordDailyXpAndActiveDate(user, todayTehran, xpEarned);

        const seasonOneLevels = allLevels.filter(
          (l) => l.regionId === level.regionId && (l.seasonNumber ?? 1) === 1,
        );
        const regionCompleted = seasonOneLevels.length > 0 && seasonOneLevels.every(
          (l) => user.completedLevelIds.includes(l.id),
        );
        if (regionCompleted && region) {
          const sortedRegions = [...allRegions].sort((a, b) => a.orderIndex - b.orderIndex);
          const nextRegion = sortedRegions.find((r) => r.orderIndex > region.orderIndex);
          if (nextRegion && (!nextRegion.isPremium || effectiveEntitlements.premiumRegionsUnlocked)) {
            if (!user.unlockedRegionIds.includes(nextRegion.id)) {
              user.unlockedRegionIds.push(nextRegion.id);
              newlyUnlockedRegionId = nextRegion.id;
            }
          }
        }

        user.levelsCompletedSinceInterstitial += 1;
        if (
          !effectiveEntitlements.adFree &&
          user.levelsCompletedSinceInterstitial >= config.ads.interstitialEveryNLevels
        ) {
          showInterstitialAd = true;
          user.levelsCompletedSinceInterstitial = 0;
        }
      }

      const newlyUnlockedBadges = passed
        ? evaluateAndGrantBadges({ levels: allLevels }, user, { perfectQuiz })
        : [];

      user.updatedAt = new Date().toISOString();
      await storage.saveUser(user);

      trackMatomoEventAsync({
        category: 'Learning',
        action: passed ? 'level_completed' : 'level_attempted',
        name: level.id,
        value: xpEarned,
        userId: user.userId,
        screenPath: `/levels/${level.id}`,
        ...extractClientMetadata(req),
      });

      res.json({
        passed,
        perfectQuiz,
        alreadyCompleted,
        correctCount,
        totalQuestions: level.questions.length,
        xpEarned,
        totalXp: user.xp,
        streakDays: user.streakDays,
        levelTitle: resolveLevelTitle(user.xp, config.levelTitles),
        showInterstitialAd,
        newlyUnlockedBadges,
        newlyUnlockedRegionId,
        questionResults,
        user: buildUserResponse(user, config),
      });
    })
  );

  // 8. Daily Challenge Submission
  app.post(
    '/api/v1/progress/daily-challenge',
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as { userId?: unknown; selectedIndex?: unknown };
      const resolved = await resolveAuthenticatedUser(req, storage, {
        explicitUserId: body.userId,
      });
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }
      const user = resolved.user;

      const [dailyChallenges, allLevels, config] = await Promise.all([
        storage.getDailyChallenges(),
        storage.getLevels(),
        storage.getConfig(),
      ]);

      const tehranDate = getTehranDateString();
      const dayIdx = getTehranDayIndex(tehranDate);
      const challenge = dailyChallenges[dayIdx % dailyChallenges.length];
      const selectedIndex = Number(body.selectedIndex);
      const isCorrect = selectedIndex === challenge.correctIndex;
      const alreadyCompletedToday = user.completedDailyChallengeDates.includes(tehranDate);

      let xpEarned = 0;
      let newlyUnlockedBadges: string[] = [];

      if (isCorrect && !alreadyCompletedToday) {
        user.completedDailyChallengeDates.push(tehranDate);
        applyDailyActivityStreak(user, tehranDate);
        xpEarned = challenge.xpBonus;
        user.xp += xpEarned;
        recordDailyXpAndActiveDate(user, tehranDate, xpEarned);
        newlyUnlockedBadges = evaluateAndGrantBadges({ levels: allLevels }, user, { completedDaily: true });
        user.updatedAt = new Date().toISOString();
        await storage.saveUser(user);
      }

      trackMatomoEventAsync({
        category: 'DailyChallenge',
        action: isCorrect ? 'solved' : 'attempted',
        name: challenge.id,
        value: xpEarned,
        userId: user.userId,
        screenPath: '/daily-challenge',
        ...extractClientMetadata(req),
      });

      res.json({
        isCorrect,
        correctIndex: challenge.correctIndex,
        explanationFa: challenge.explanationFa,
        alreadyCompletedToday,
        xpEarned,
        newlyUnlockedBadges,
        user: buildUserResponse(user, config),
      });
    })
  );

  // 9. Share Card Tracking
  app.post(
    '/api/v1/share/track',
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as {
        userId?: unknown;
        cardType?: unknown;
        referenceId?: unknown;
      };
      const hasExplicitUserId = body.userId !== undefined && body.userId !== null;
      const resolved = hasExplicitUserId
        ? await resolveAuthenticatedUser(req, storage, { explicitUserId: body.userId })
        : await resolveAuthenticatedUser(req, storage, { allowAnonymous: true });
      if (resolved.authError) {
        res.status(resolved.status || 401).json({ error: resolved.authError });
        return;
      }
      const user = resolved.user;
      const config = await storage.getConfig();
      const cardType = body.cardType === 'quiz_result' ? 'quiz_result' : 'tip';
      const referenceId = typeof body.referenceId === 'string' ? body.referenceId.trim() : 'daily';

      if (user) {
        user.shareCount += 1;
        user.updatedAt = new Date().toISOString();
        await storage.saveUser(user);
      }

      const event = {
        id: `shr_${crypto.randomBytes(4).toString('hex')}`,
        userId: user?.userId || 'anonymous',
        cardType,
        referenceId,
        instagramHandle: config.instagramHandle,
        createdAt: new Date().toISOString(),
      } as const;

      await storage.addShare({ ...event });

      trackMatomoEventAsync({
        category: 'Share',
        action: `card_${cardType}`,
        name: referenceId,
        userId: user?.userId,
        screenPath: '/share',
        ...extractClientMetadata(req),
      });

      res.status(201).json({
        ok: true,
        watermarkHandle: config.instagramHandle,
        instagramUrl: config.instagramUrl,
        event,
      });
    })
  );

  // 10. Cafe Bazaar & Myket IAP Verification + Web / PSP Gateway Checkout
  app.post(
    '/api/v1/iap/verify',
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as {
        userId?: unknown;
        store?: unknown;
        sku?: unknown;
        purchaseToken?: unknown;
      };

      const resolved = await resolveAuthenticatedUser(req, storage, {
        explicitUserId: body.userId,
      });
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }
      const user = resolved.user;

      const store = VALID_STORES.includes(body.store as IapStore) ? (body.store as IapStore) : null;
      const sku = VALID_SKUS.includes(body.sku as IapSku) ? (body.sku as IapSku) : null;
      const purchaseToken = typeof body.purchaseToken === 'string' ? body.purchaseToken.trim() : '';

      if (!store || !sku || !purchaseToken) {
        res.status(400).json({
          error: `store (cafebazaar|myket), sku (${VALID_SKUS.join('|')}), and purchaseToken are required.`,
        });
        return;
      }

      const [config, allRegions, allLevels, existingPurchases] = await Promise.all([
        storage.getConfig(),
        storage.getRegions(),
        storage.getLevels(),
        storage.listPurchases(),
      ]);

      const priorVerified = existingPurchases.find(
        (p) => p.purchaseToken === purchaseToken && p.verified
      );
      if (priorVerified && priorVerified.userId !== user.userId) {
        res.status(409).json({
          error: 'This purchaseToken has already been claimed by another account.',
        });
        return;
      }

      if (priorVerified && priorVerified.userId === user.userId) {
        const ent = getEffectiveEntitlements(user);
        const ls = ensureUserLearningState(user);
        res.json({
          verified: true,
          idempotentReplay: true,
          sandbox: priorVerified.sandbox,
          detail: 'Purchase token already verified for this account.',
          adFree: ent.adFree,
          premiumRegionsUnlocked: ent.premiumRegionsUnlocked,
          isPro: Boolean(ent.isPro),
          proExpiresAt: ent.proExpiresAt ?? null,
          unlimitedHearts: Boolean(ent.unlimitedHearts),
          hearts: ls.hearts,
          streakFreezes: ls.streakFreezes,
          newlyUnlockedBadges: [],
          user: buildUserResponse(user, config),
        });
        return;
      }

      try {
        const result = await verifyStorePurchaseToken({
          store,
          sku,
          purchaseToken,
          packageName: config.packageName,
        });

        const record: PurchaseVerificationRecord = {
          id: `iap_${crypto.randomBytes(4).toString('hex')}`,
          userId: user.userId,
          store,
          sku,
          purchaseToken,
          verified: result.verified,
          sandbox: result.sandbox,
          verifiedAt: new Date().toISOString(),
        };
        await storage.addPurchase(record);

        let newlyUnlockedBadges: string[] = [];
        if (result.verified) {
          unlockEntitlementForSku({ regions: allRegions }, user, sku);
          newlyUnlockedBadges = evaluateAndGrantBadges({ levels: allLevels }, user, { purchased: true });
          user.updatedAt = new Date().toISOString();
          await storage.saveUser(user);
        }

        const ent = getEffectiveEntitlements(user);
        const ls = ensureUserLearningState(user);

        trackMatomoEventAsync({
          category: 'Monetization',
          action: result.verified ? 'iap_verified' : 'iap_failed',
          name: `${store}_${sku}`,
          userId: user.userId,
          screenPath: '/store/iap',
          ...extractClientMetadata(req),
        });

        res.status(result.verified ? 200 : 400).json({
          verified: result.verified,
          idempotentReplay: false,
          sandbox: result.sandbox,
          detail: result.detail,
          adFree: ent.adFree,
          premiumRegionsUnlocked: ent.premiumRegionsUnlocked,
          isPro: Boolean(ent.isPro),
          proExpiresAt: ent.proExpiresAt ?? null,
          unlimitedHearts: Boolean(ent.unlimitedHearts),
          hearts: ls.hearts,
          streakFreezes: ls.streakFreezes,
          newlyUnlockedBadges,
          user: buildUserResponse(user, config),
        });
      } catch (err) {
        res.status(502).json({
          error: 'Failed to reach billing verification service.',
          detail: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    })
  );

  // 10b. Direct PSP Gateway Checkout (Create Pending Order -> Redirect Callback / Webhook / Server-to-Server Verify)
  app.post(
    '/api/v1/payments/create',
    paymentCreateRateLimiter,
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as {
        userId?: unknown;
        skuId?: unknown;
        sku?: unknown;
        gateway?: unknown;
        callbackUrl?: unknown;
      };

      const resolved = await resolveAuthenticatedUser(req, storage, {
        explicitUserId: body.userId,
      });
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }
      const user = resolved.user;

      const requestedSku = (typeof body.skuId === 'string' ? body.skuId : body.sku) as IapSku;
      if (!VALID_SKUS.includes(requestedSku)) {
        res.status(400).json({
          error: `Invalid skuId. Allowed values: ${VALID_SKUS.join(', ')}`,
        });
        return;
      }

      const requestedGateway = VALID_GATEWAYS.includes(body.gateway as PaymentGatewayProvider)
        ? (body.gateway as PaymentGatewayProvider)
        : 'zarinpal';

      const config = await storage.getConfig();
      const catalogItem = config.iap.skus.find((item) => item.sku === requestedSku);
      if (!catalogItem || catalogItem.priceToman <= 0) {
        res.status(404).json({ error: `SKU pricing not configured for ${requestedSku}.` });
        return;
      }

      let clientReturnUrl: string | null = null;
      try {
        clientReturnUrl = validateClientCallbackReturnUrl(req, body.callbackUrl);
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid callbackUrl.' });
        return;
      }

      const origin = getPublicOrigin(req);
      const orderId = `ord_${crypto.randomBytes(6).toString('hex')}`;
      const createdAt = new Date().toISOString();
      const expiresAt = new Date(
        Date.parse(createdAt) + getPaymentOrderTtlMinutes() * 60_000
      ).toISOString();
      const sandboxMode = (process.env.PAYMENT_GATEWAY_SANDBOX || 'true').toLowerCase() !== 'false';
      const merchantId = (process.env.PAYMENT_GATEWAY_MERCHANT_ID || '').trim();
      const rawGatewayBaseUrl = (process.env.PAYMENT_GATEWAY_BASE_URL || '').trim();
      const liveMode = !sandboxMode && requestedGateway !== 'sandbox';

      let gatewayUrl: URL | null = null;
      if (liveMode) {
        if (!merchantId) {
          res.status(503).json({
            error: 'Live payment gateway merchant credentials are not configured on server.',
          });
          return;
        }
        try {
          gatewayUrl = resolveValidatedGatewayBaseUrl(rawGatewayBaseUrl, requestedGateway);
        } catch (err) {
          res.status(500).json({
            error: err instanceof Error ? err.message : 'Invalid PAYMENT_GATEWAY_BASE_URL.',
          });
          return;
        }
      }

      // Persist a durable order before contacting the payment provider. If the
      // provider accepts the request but a later database write fails, the
      // callback can reconcile the initializing order by its unguessable orderId
      // and the provider-issued authority after independently verifying payment.
      let order: PaymentOrderRecord = {
        orderId,
        userId: user.userId,
        skuId: requestedSku,
        amountToman: catalogItem.priceToman,
        currency: 'IRT',
        gateway: liveMode ? requestedGateway : 'sandbox',
        authority: liveMode ? `init_${orderId}` : `auth_${crypto.randomBytes(10).toString('hex')}`,
        checkoutUrl: liveMode
          ? ''
          : `${origin}/api/v1/payments/sandbox-checkout?orderId=${encodeURIComponent(orderId)}`,
        status: liveMode ? 'initializing' : 'pending',
        sandbox: !liveMode,
        refId: null,
        createdAt,
        verifiedAt: null,
      };
      if (!liveMode) {
        order.checkoutUrl += `&authority=${encodeURIComponent(order.authority)}`;
      }
      await storage.createPaymentOrder(order);

      if (liveMode && gatewayUrl) {
        const callbackQuery = new URLSearchParams({ orderId });
        if (clientReturnUrl) callbackQuery.set('returnUrl', clientReturnUrl);
        const serverCallbackUrl = `${origin}/api/v1/payments/callback?${callbackQuery.toString()}`;

        let liveInit: Awaited<ReturnType<typeof createLiveGatewayOrder>>;
        try {
          liveInit = await createLiveGatewayOrder({
            gateway: requestedGateway,
            gatewayUrl,
            merchantId,
            orderId,
            userId: user.userId,
            skuId: requestedSku,
            amountToman: catalogItem.priceToman,
            titleFa: catalogItem.titleFa,
            serverCallbackUrl,
            fetchFn: gatewayFetch,
          });
        } catch (err) {
          // A transport timeout is ambiguous: the provider may have accepted the
          // request even though the response did not reach us. Keep the durable
          // order in `initializing` so a provider callback/webhook can reconcile
          // it; do not mark it failed and risk losing a real customer payment.
          res.status(502).json({
            ok: false,
            orderId,
            providerOutcomeUnknown: true,
            callbackRecoveryPending: true,
            error: err instanceof Error ? err.message : 'Payment provider initialization outcome is unknown.',
          });
          return;
        }

        if (!liveInit.ok) {
          await storage.updatePaymentOrder({ ...order, status: 'failed' });
          res.status(liveInit.status).json({ error: liveInit.error });
          return;
        }

        order = {
          ...order,
          authority: liveInit.authority,
          checkoutUrl: liveInit.checkoutUrl,
          status: 'pending',
          sandbox: false,
        };
        try {
          await storage.updatePaymentOrder(order);
        } catch (err) {
          // Provider initialization succeeded, but storing its authority failed.
          // Return the URL so the customer can still complete the flow; the
          // provider callback can repair the initializing record after verifying
          // the authority with the provider. Never mark it paid in this branch.
          res.status(503).json({
            ok: false,
            orderId,
            checkoutUrl: liveInit.checkoutUrl,
            paymentProviderInitialized: true,
            callbackRecoveryPending: true,
            error: 'Payment provider initialized the order, but the backend could not persist its authority. Do not create another order; continue only through the supplied checkout URL and provider callback.',
          });
          return;
        }
      }

      res.status(201).json({
        ok: true,
        orderId: order.orderId,
        skuId: order.skuId,
        amountToman: order.amountToman,
        currency: order.currency,
        gateway: order.gateway,
        authority: order.authority,
        checkoutUrl: order.checkoutUrl,
        sandbox: order.sandbox,
        status: order.status,
        expiresAt,
      });
    })
  );

  app.get('/api/v1/payments/sandbox-checkout', (req: Request, res: Response) => {
    const orderId = typeof req.query.orderId === 'string' ? req.query.orderId : '';
    const authority = typeof req.query.authority === 'string' ? req.query.authority : '';
    res.json({
      ok: true,
      mode: 'sandbox',
      sandbox: true,
      entitlementsGranted: false,
      message:
        'Sandbox payment gateway checkout page. Sandbox orders can be verified for test status tracking, but NEVER grant production entitlements.',
      orderId,
      authority,
    });
  });

  app.get(
    '/api/v1/payments/callback',
    paymentCallbackRateLimiter,
    asyncHandler(async (req: Request, res: Response) => {
      const orderId = typeof req.query.orderId === 'string' ? req.query.orderId.trim() : '';
      const authority =
        typeof req.query.Authority === 'string'
          ? req.query.Authority.trim()
          : typeof req.query.authority === 'string'
            ? req.query.authority.trim()
            : typeof req.query.trackId === 'string'
              ? req.query.trackId.trim()
              : '';

      if (!orderId && !authority) {
        res.status(400).json({ error: 'orderId or Authority/trackId query parameter is required.' });
        return;
      }

      const order = orderId
        ? await storage.getPaymentOrderById(orderId)
        : await storage.getPaymentOrderByAuthority(authority);
      if (!order) {
        res.status(404).json({ error: 'Payment order not found.' });
        return;
      }
      const recoveringInitialization = order.status === 'initializing' && !order.sandbox;
      if (authority && order.authority !== authority && !recoveringInitialization) {
        res.status(400).json({ error: 'Callback authority/trackId does not match order.' });
        return;
      }
      if (recoveringInitialization && !authority) {
        res.status(400).json({ error: 'Provider authority is required to recover this initializing payment order.' });
        return;
      }

      let returnUrl: string | null = null;
      try {
        returnUrl = validateClientCallbackReturnUrl(req, req.query.returnUrl);
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid returnUrl.' });
        return;
      }

      const finalizeCallback = (
        statusCode: number,
        payload: {
          verified: boolean;
          status: string;
          order: PaymentOrderRecord;
          entitlementsGranted: boolean;
          detail: string;
        }
      ) => {
        if (returnUrl) {
          const target = new URL(returnUrl);
          target.searchParams.set('orderId', payload.order.orderId);
          target.searchParams.set('status', payload.status);
          target.searchParams.set('verified', String(payload.verified));
          target.searchParams.set('sandbox', String(payload.order.sandbox));
          target.searchParams.set('entitlementsGranted', String(payload.entitlementsGranted));
          if (payload.order.refId) {
            target.searchParams.set('refId', payload.order.refId);
          }
          res.redirect(302, target.toString());
          return;
        }
        res.status(statusCode).json({
          ok: payload.verified,
          ...payload,
        });
      };

      if (order.status === 'verified') {
        finalizeCallback(200, {
          verified: true,
          status: 'verified',
          order,
          entitlementsGranted: !order.sandbox,
          detail: order.sandbox
            ? 'Sandbox callback processed without production entitlements.'
            : 'Payment already verified.',
        });
        return;
      }

      if (order.status === 'failed' || isPaymentOrderExpired(order)) {
        const failedOrder =
          (await storage.claimPendingPaymentOrderStatus({
            orderId: order.orderId,
            nextStatus: 'failed',
          })) ?? order;
        finalizeCallback(410, {
          verified: false,
          status: failedOrder.status,
          order: failedOrder,
          entitlementsGranted: false,
          detail: 'Payment order failed or expired.',
        });
        return;
      }

      const rawStatus =
        typeof req.query.Status === 'string'
          ? req.query.Status.trim().toUpperCase()
          : typeof req.query.status === 'string'
            ? req.query.status.trim().toUpperCase()
            : '';
      const rawSuccess = typeof req.query.success === 'string' ? req.query.success.trim() : '';
      const isCancelled =
        rawStatus === 'NOK' ||
        rawStatus === 'FAILED' ||
        rawStatus === 'CANCELLED' ||
        rawSuccess === '0';

      if (isCancelled) {
        const failedOrder =
          (await storage.claimPendingPaymentOrderStatus({
            orderId: order.orderId,
            expectedAuthority: order.authority,
            nextStatus: 'failed',
          })) ?? (await storage.getPaymentOrderById(order.orderId)) ?? order;
        finalizeCallback(400, {
          verified: false,
          status: failedOrder.status,
          order: failedOrder,
          entitlementsGranted: false,
          detail: 'Payment cancelled or failed at gateway callback.',
        });
        return;
      }

      let refId = `sbx_ref_${crypto.randomBytes(5).toString('hex')}`;
      if (!order.sandbox) {
        const merchantId = (process.env.PAYMENT_GATEWAY_MERCHANT_ID || '').trim();
        const rawGatewayBaseUrl = (process.env.PAYMENT_GATEWAY_BASE_URL || '').trim();
        let gatewayUrl: URL;
        try {
          gatewayUrl = resolveValidatedGatewayBaseUrl(rawGatewayBaseUrl, order.gateway);
        } catch (err) {
          res.status(500).json({
            error: err instanceof Error ? err.message : 'Invalid PAYMENT_GATEWAY_BASE_URL.',
          });
          return;
        }
        if (!merchantId) {
          res.status(500).json({ error: 'Live payment gateway merchant credentials are not configured.' });
          return;
        }

        const providerAuthority = recoveringInitialization ? authority : order.authority;
        const verificationOrder = recoveringInitialization
          ? { ...order, authority: providerAuthority }
          : order;
        const liveVerify = await verifyLiveGatewayOrder({
          order: verificationOrder,
          merchantId,
          gatewayUrl,
          fetchFn: gatewayFetch,
        });
        if (liveVerify.outcome === 'error') {
          res.status(liveVerify.status).json({ error: liveVerify.detail });
          return;
        }
        if (liveVerify.outcome === 'rejected') {
          const failedOrder =
            (await storage.claimPendingPaymentOrderStatus({
              orderId: order.orderId,
              expectedAuthority: order.authority,
              nextStatus: 'failed',
            })) ?? (await storage.getPaymentOrderById(order.orderId)) ?? order;
          finalizeCallback(400, {
            verified: false,
            status: failedOrder.status,
            order: failedOrder,
            entitlementsGranted: false,
            detail: liveVerify.detail,
          });
          return;
        }
        refId = liveVerify.refId;
      }

      let orderForCompletion = order;
      if (recoveringInitialization) {
        const recoveredAuthority = authority;
        const recoveredOrder: PaymentOrderRecord = {
          ...order,
          authority: recoveredAuthority,
          checkoutUrl: gatewayUrlForOrderCheckoutUrl(order.gateway, recoveredAuthority),
          status: 'pending',
          sandbox: false,
        };
        // Persist the provider authority only after independent provider
        // verification. If this write fails, leave the durable order in
        // initializing state so the PSP callback can safely retry.
        await storage.updatePaymentOrder(recoveredOrder);
        orderForCompletion = recoveredOrder;
      }

      const completion = await completePaymentWithEntitlements(storage, orderForCompletion, refId);
      const claimed = completion?.order ?? null;

      if (!claimed) {
        const latest = (await storage.getPaymentOrderById(order.orderId)) ?? order;
        if (latest.status === 'verified') {
          finalizeCallback(200, {
            verified: true,
            status: 'verified',
            order: latest,
            entitlementsGranted: !latest.sandbox,
            detail: 'Payment already verified.',
          });
          return;
        }
        finalizeCallback(409, {
          verified: false,
          status: latest.status,
          order: latest,
          entitlementsGranted: false,
          detail: 'Payment order state changed concurrently.',
        });
        return;
      }

      finalizeCallback(200, {
        verified: true,
        status: 'verified',
        order: claimed,
        entitlementsGranted: !claimed.sandbox,
        detail: claimed.sandbox
          ? 'Sandbox payment callback completed. Production entitlements were NOT granted.'
          : 'Live payment verified via gateway callback and entitlements granted.',
      });
    })
  );

  app.post(
    '/api/v1/payments/webhook',
    paymentWebhookRateLimiter,
    asyncHandler(async (req: Request, res: Response) => {
      const webhookSecret = (process.env.PAYMENT_WEBHOOK_SECRET || '').trim();
      if (!webhookSecret) {
        res.status(501).json({
          error:
            'Payment webhook endpoint is disabled because PAYMENT_WEBHOOK_SECRET is not configured. Note: Zarinpal and Zibal primarily rely on redirect callbacks + POST /verify.',
        });
        return;
      }

      const rawSigHeader =
        typeof req.headers['x-payment-signature'] === 'string'
          ? req.headers['x-payment-signature'].trim()
          : '';
      const providedSig = rawSigHeader.replace(/^sha256=/i, '');
      if (!providedSig) {
        res.status(401).json({ error: 'Missing X-Payment-Signature header.' });
        return;
      }

      const rawBodyBuf =
        rawRequestBodies.get(req) ?? Buffer.from(JSON.stringify(req.body || {}), 'utf8');
      const expectedHex = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBodyBuf)
        .digest('hex');

      if (!safeSecretEqual(providedSig.toLowerCase(), expectedHex.toLowerCase())) {
        res.status(401).json({ error: 'Invalid webhook HMAC signature.' });
        return;
      }

      const body = (req.body || {}) as {
        orderId?: unknown;
        authority?: unknown;
        trackId?: unknown;
        status?: unknown;
      };
      const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
      const authority =
        typeof body.authority === 'string'
          ? body.authority.trim()
          : typeof body.trackId === 'string' || typeof body.trackId === 'number'
            ? String(body.trackId).trim()
            : '';

      if (!orderId && !authority) {
        res.status(400).json({ error: 'orderId or authority/trackId is required in webhook payload.' });
        return;
      }

      const order = orderId
        ? await storage.getPaymentOrderById(orderId)
        : await storage.getPaymentOrderByAuthority(authority);
      if (!order) {
        res.status(404).json({ error: 'Payment order not found.' });
        return;
      }
      const recoveringInitialization = order.status === 'initializing' && !order.sandbox;
      if (authority && order.authority !== authority && !recoveringInitialization) {
        res.status(400).json({ error: 'Webhook authority does not match orderId.' });
        return;
      }
      if (recoveringInitialization && !authority) {
        res.status(400).json({ error: 'Provider authority is required to recover this initializing payment order.' });
        return;
      }

      if (order.status === 'verified') {
        res.json({
          ok: true,
          idempotentReplay: true,
          sandbox: order.sandbox,
          entitlementsGranted: !order.sandbox,
          order,
        });
        return;
      }

      if (order.status === 'failed') {
        res.status(409).json({ ok: false, error: 'Payment order already failed.', order });
        return;
      }

      if (isPaymentOrderExpired(order)) {
        const expiredOrder =
          (await storage.claimPendingPaymentOrderStatus({
            orderId: order.orderId,
            nextStatus: 'failed',
          })) ?? order;
        res.status(410).json({
          ok: false,
          expired: true,
          error: 'Payment order has expired.',
          order: expiredOrder,
        });
        return;
      }

      const webhookStatus = typeof body.status === 'string' ? body.status.trim().toUpperCase() : 'OK';
      if (webhookStatus === 'NOK' || webhookStatus === 'FAILED' || webhookStatus === 'CANCELLED') {
        const failedOrder =
          (await storage.claimPendingPaymentOrderStatus({
            orderId: order.orderId,
            expectedAuthority: order.authority,
            nextStatus: 'failed',
          })) ?? (await storage.getPaymentOrderById(order.orderId)) ?? order;
        res.json({ ok: true, verified: false, entitlementsGranted: false, order: failedOrder });
        return;
      }

      let refId = `sbx_wh_${crypto.randomBytes(5).toString('hex')}`;
      if (!order.sandbox) {
        const merchantId = (process.env.PAYMENT_GATEWAY_MERCHANT_ID || '').trim();
        const rawGatewayBaseUrl = (process.env.PAYMENT_GATEWAY_BASE_URL || '').trim();
        let gatewayUrl: URL;
        try {
          gatewayUrl = resolveValidatedGatewayBaseUrl(rawGatewayBaseUrl, order.gateway);
        } catch (err) {
          res.status(500).json({
            error: err instanceof Error ? err.message : 'Invalid PAYMENT_GATEWAY_BASE_URL.',
          });
          return;
        }
        if (!merchantId) {
          res.status(500).json({ error: 'Live payment gateway merchant credentials are not configured.' });
          return;
        }

        const providerAuthority = recoveringInitialization ? authority : order.authority;
        const verificationOrder = recoveringInitialization
          ? { ...order, authority: providerAuthority }
          : order;
        const liveVerify = await verifyLiveGatewayOrder({
          order: verificationOrder,
          merchantId,
          gatewayUrl,
          fetchFn: gatewayFetch,
        });
        if (liveVerify.outcome === 'error') {
          res.status(liveVerify.status).json({ error: liveVerify.detail });
          return;
        }
        if (liveVerify.outcome === 'rejected') {
          const failedOrder =
            (await storage.claimPendingPaymentOrderStatus({
              orderId: order.orderId,
              expectedAuthority: order.authority,
              nextStatus: 'failed',
            })) ?? (await storage.getPaymentOrderById(order.orderId)) ?? order;
          res.status(400).json({
            ok: false,
            verified: false,
            entitlementsGranted: false,
            detail: liveVerify.detail,
            order: failedOrder,
          });
          return;
        }
        refId = liveVerify.refId;
      }

      let orderForCompletion = order;
      if (recoveringInitialization) {
        const recoveredOrder: PaymentOrderRecord = {
          ...order,
          authority,
          checkoutUrl: gatewayUrlForOrderCheckoutUrl(order.gateway, authority),
          status: 'pending',
          sandbox: false,
        };
        await storage.updatePaymentOrder(recoveredOrder);
        orderForCompletion = recoveredOrder;
      }

      const completion = await completePaymentWithEntitlements(storage, orderForCompletion, refId);
      const claimed = completion?.order ?? null;

      if (!claimed) {
        const latest = (await storage.getPaymentOrderById(order.orderId)) ?? order;
        if (latest.status === 'verified') {
          res.json({
            ok: true,
            idempotentReplay: true,
            sandbox: latest.sandbox,
            entitlementsGranted: !latest.sandbox,
            order: latest,
          });
          return;
        }
        res.status(409).json({ ok: false, error: 'Payment order state changed concurrently.', order: latest });
        return;
      }

      res.json({
        ok: true,
        verified: true,
        idempotentReplay: false,
        sandbox: claimed.sandbox,
        entitlementsGranted: !claimed.sandbox,
        order: claimed,
      });
    })
  );

  app.get(
    '/api/v1/payments/:orderId',
    asyncHandler(async (req: Request, res: Response) => {
      const resolved = await resolveAuthenticatedUser(req, storage);
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }

      const orderId = String(req.params.orderId || '').trim();
      const order = await storage.getPaymentOrderById(orderId);
      if (!order) {
        res.status(404).json({ error: 'Payment order not found.' });
        return;
      }
      if (order.userId !== resolved.user.userId) {
        res.status(403).json({ error: 'Forbidden. Payment order belongs to another user.' });
        return;
      }

      let currentOrder = order;
      let expired = false;
      if (isPaymentOrderExpired(order)) {
        expired = true;
        currentOrder =
          (await storage.claimPendingPaymentOrderStatus({
            orderId: order.orderId,
            nextStatus: 'failed',
          })) ?? (await storage.getPaymentOrderById(order.orderId)) ?? order;
      }

      res.json({
        ok: true,
        order: currentOrder,
        expired: expired || currentOrder.status === 'failed',
        ttlMinutes: getPaymentOrderTtlMinutes(),
        sandbox: currentOrder.sandbox,
      });
    })
  );

  app.post(
    '/api/v1/payments/verify',
    paymentVerifyRateLimiter,
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as {
        userId?: unknown;
        orderId?: unknown;
        authority?: unknown;
        status?: unknown;
      };

      const resolved = await resolveAuthenticatedUser(req, storage, {
        explicitUserId: body.userId,
      });
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }
      const user = resolved.user;

      const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
      const authority = typeof body.authority === 'string' ? body.authority.trim() : '';
      if (!orderId && !authority) {
        res.status(400).json({ error: 'orderId or authority is required.' });
        return;
      }

      const order = orderId
        ? await storage.getPaymentOrderById(orderId)
        : await storage.getPaymentOrderByAuthority(authority);
      if (!order) {
        res.status(404).json({ error: 'Payment order not found.' });
        return;
      }
      if (order.userId !== user.userId) {
        res.status(403).json({ error: 'Forbidden. Payment order belongs to another user.' });
        return;
      }
      if (authority && order.authority !== authority) {
        res.status(400).json({ error: 'Payment authority does not match orderId.' });
        return;
      }

      const config = await storage.getConfig();

      // Replay guard: already verified orders return current state without duplicate grants
      if (order.status === 'verified') {
        const ent = getEffectiveEntitlements(user);
        res.json({
          verified: true,
          idempotentReplay: true,
          sandbox: order.sandbox,
          entitlementsGranted: !order.sandbox,
          order,
          entitlements: ent,
          newlyUnlockedBadges: [],
          user: buildUserResponse(user, config),
        });
        return;
      }

      if (order.status === 'failed') {
        res.status(409).json({
          verified: false,
          error: 'Payment order is already failed or expired.',
          order,
        });
        return;
      }
      if (order.status === 'initializing') {
        res.status(409).json({
          verified: false,
          error: 'Payment provider initialization is still being reconciled. Retry after the provider callback updates the order.',
          order,
        });
        return;
      }

      if (isPaymentOrderExpired(order)) {
        const expiredOrder =
          (await storage.claimPendingPaymentOrderStatus({
            orderId: order.orderId,
            nextStatus: 'failed',
          })) ?? (await storage.getPaymentOrderById(order.orderId)) ?? order;
        res.status(410).json({
          verified: false,
          expired: true,
          error: 'Payment order has expired. Create a new order to continue.',
          order: expiredOrder,
        });
        return;
      }

      const gatewayStatus = typeof body.status === 'string' ? body.status.trim().toUpperCase() : 'OK';
      if (gatewayStatus === 'NOK' || gatewayStatus === 'FAILED' || gatewayStatus === 'CANCELLED') {
        const failedOrder =
          (await storage.claimPendingPaymentOrderStatus({
            orderId: order.orderId,
            expectedAuthority: order.authority,
            nextStatus: 'failed',
          })) ?? (await storage.getPaymentOrderById(order.orderId)) ?? order;
        res.status(400).json({
          verified: false,
          entitlementsGranted: false,
          detail: 'Payment cancelled or failed at gateway.',
          order: failedOrder,
        });
        return;
      }

      let refId = `sbx_ref_${crypto.randomBytes(5).toString('hex')}`;
      if (!order.sandbox) {
        const merchantId = (process.env.PAYMENT_GATEWAY_MERCHANT_ID || '').trim();
        const rawGatewayBaseUrl = (process.env.PAYMENT_GATEWAY_BASE_URL || '').trim();
        let gatewayUrl: URL;
        try {
          gatewayUrl = resolveValidatedGatewayBaseUrl(rawGatewayBaseUrl, order.gateway);
        } catch (err) {
          res.status(500).json({
            error: err instanceof Error ? err.message : 'Invalid PAYMENT_GATEWAY_BASE_URL.',
          });
          return;
        }
        if (!merchantId) {
          res.status(500).json({
            error: 'Live payment gateway credentials are not configured on server.',
          });
          return;
        }

        const liveVerify = await verifyLiveGatewayOrder({
          order,
          merchantId,
          gatewayUrl,
          fetchFn: gatewayFetch,
        });
        if (liveVerify.outcome === 'error') {
          res.status(liveVerify.status).json({ error: liveVerify.detail });
          return;
        }
        if (liveVerify.outcome === 'rejected') {
          const failedOrder =
            (await storage.claimPendingPaymentOrderStatus({
              orderId: order.orderId,
              expectedAuthority: order.authority,
              nextStatus: 'failed',
            })) ?? (await storage.getPaymentOrderById(order.orderId)) ?? order;
          res.status(400).json({
            verified: false,
            entitlementsGranted: false,
            detail: liveVerify.detail,
            order: failedOrder,
          });
          return;
        }
        refId = liveVerify.refId;
      }

      const completion = await completePaymentWithEntitlements(storage, order, refId);
      const claimedOrder = completion?.order ?? null;
      const responseUser = completion?.user ?? user;

      if (!claimedOrder) {
        const latestOrder = await storage.getPaymentOrderById(order.orderId);
        if (latestOrder?.status === 'verified') {
          // Another concurrent verification may have committed between this
          // request's initial user read and the order claim. Reload before
          // returning entitlements so the idempotent response is not stale.
          const latestUser = (await storage.getUserById(user.userId)) ?? responseUser;
          const ent = getEffectiveEntitlements(latestUser);
          res.json({
            verified: true,
            idempotentReplay: true,
            sandbox: latestOrder.sandbox,
            entitlementsGranted: !latestOrder.sandbox,
            order: latestOrder,
            entitlements: ent,
            newlyUnlockedBadges: [],
            user: buildUserResponse(latestUser, config),
          });
          return;
        }
        res.status(409).json({
          verified: false,
          error: 'Payment order status changed concurrently and can no longer be verified.',
          order: latestOrder ?? order,
        });
        return;
      }

      // Sandbox isolation: sandbox payment endpoints can NEVER grant production entitlements.
      const newlyUnlockedBadges = completion?.newlyUnlockedBadges ?? [];
      const ent = getEffectiveEntitlements(responseUser);

      trackMatomoEventAsync({
        category: 'Monetization',
        action: claimedOrder.sandbox ? 'psp_sandbox_payment_checked' : 'psp_payment_verified',
        name: `${claimedOrder.gateway}_${claimedOrder.skuId}`,
        value: claimedOrder.amountToman,
        userId: responseUser.userId,
        screenPath: '/store/checkout',
        ...extractClientMetadata(req),
      });

      res.json({
        verified: true,
        idempotentReplay: false,
        sandbox: claimedOrder.sandbox,
        entitlementsGranted: !claimedOrder.sandbox,
        ...(claimedOrder.sandbox
          ? {
              detail:
                'Sandbox order verified for test inspection only. Sandbox payments do not grant production entitlements.',
            }
          : {}),
        order: claimedOrder,
        entitlements: ent,
        newlyUnlockedBadges,
        user: buildUserResponse(responseUser, config),
      });
    })
  );

  // 11. Admin CMS
  app.post(
    '/api/v1/admin/levels',
    asyncHandler(async (req: Request, res: Response) => {
      if (!(await requireAdminAuth(req, res, storage))) return;
      const body = (req.body || {}) as Partial<LevelRecord>;
      const allRegions = await storage.getRegions();
      if (!body.regionId || !allRegions.some((r) => r.id === body.regionId)) {
        res.status(400).json({ error: 'Valid regionId is required.' });
        return;
      }
      if (!body.titleFa?.trim() || !body.lesson?.bodyFa?.trim() || !body.lesson?.codeSnippet?.trim()) {
        res.status(400).json({ error: 'titleFa, lesson.bodyFa, and lesson.codeSnippet are required.' });
        return;
      }
      if (!Array.isArray(body.questions) || body.questions.length < 1) {
        res.status(400).json({ error: 'At least 1 question is required.' });
        return;
      }

      const regionLevels = await storage.getLevels(body.regionId);
      const nextOrder = regionLevels.reduce((max, l) => Math.max(max, l.orderIndex), 0) + 1;
      const newId = body.id?.trim() || `${body.regionId}_lvl_${nextOrder}_${crypto.randomBytes(2).toString('hex')}`;

      const sanitizedQuestions: QuizQuestion[] = body.questions.map((q, idx) => ({
        id: q.id || `${newId}_q${idx + 1}`,
        questionFa: String(q.questionFa || '').trim(),
        optionsFa: [
          String(q.optionsFa?.[0] || ''),
          String(q.optionsFa?.[1] || ''),
          String(q.optionsFa?.[2] || ''),
          String(q.optionsFa?.[3] || ''),
        ],
        correctIndex: ([0, 1, 2, 3].includes(Number(q.correctIndex)) ? Number(q.correctIndex) : 0) as 0 | 1 | 2 | 3,
        explanationFa: String(q.explanationFa || '').trim(),
        hintFa: String(q.hintFa || '').trim(),
      }));

      const newLevel: LevelRecord = {
        id: newId,
        regionId: body.regionId,
        orderIndex: typeof body.orderIndex === 'number' ? body.orderIndex : nextOrder,
        titleFa: body.titleFa.trim(),
        titleEn: body.titleEn?.trim() || body.titleFa.trim(),
        xpReward: typeof body.xpReward === 'number' ? Math.max(10, body.xpReward) : 60,
        estimatedMinutes: typeof body.estimatedMinutes === 'number' ? Math.max(1, body.estimatedMinutes) : 4,
        lesson: {
          titleFa: body.lesson.titleFa?.trim() || body.titleFa.trim(),
          titleEn: body.lesson.titleEn?.trim() || body.titleEn?.trim() || 'Lesson',
          summaryFa: body.lesson.summaryFa?.trim() || '',
          bodyFa: body.lesson.bodyFa.trim(),
          keyTakeawayFa: body.lesson.keyTakeawayFa?.trim() || '',
          codeLanguage: VALID_LANGUAGES.includes(body.lesson.codeLanguage) ? body.lesson.codeLanguage : 'html',
          codeSnippet: body.lesson.codeSnippet,
        },
        questions: sanitizedQuestions,
      };

      await storage.createLevel(newLevel);
      res.status(201).json({ ok: true, level: newLevel });
    })
  );

  app.put(
    '/api/v1/admin/levels/:levelId',
    asyncHandler(async (req: Request, res: Response) => {
      if (!(await requireAdminAuth(req, res, storage))) return;
      const levelId = String(req.params.levelId || '');
      const existing = await storage.getLevelById(levelId);
      if (!existing) {
        res.status(404).json({ error: 'Level not found.' });
        return;
      }
      const body = (req.body || {}) as Partial<LevelRecord>;

      const updated: LevelRecord = {
        ...existing,
        titleFa: typeof body.titleFa === 'string' && body.titleFa.trim() ? body.titleFa.trim() : existing.titleFa,
        titleEn: typeof body.titleEn === 'string' && body.titleEn.trim() ? body.titleEn.trim() : existing.titleEn,
        xpReward: typeof body.xpReward === 'number' ? Math.max(10, body.xpReward) : existing.xpReward,
        estimatedMinutes:
          typeof body.estimatedMinutes === 'number' ? Math.max(1, body.estimatedMinutes) : existing.estimatedMinutes,
        lesson: body.lesson
          ? {
              ...existing.lesson,
              ...body.lesson,
              codeLanguage: VALID_LANGUAGES.includes(body.lesson.codeLanguage)
                ? body.lesson.codeLanguage
                : existing.lesson.codeLanguage,
            }
          : existing.lesson,
        questions: Array.isArray(body.questions) && body.questions.length > 0 ? body.questions : existing.questions,
      };

      await storage.updateLevel(updated);
      res.json({ ok: true, level: updated });
    })
  );

  app.delete(
    '/api/v1/admin/levels/:levelId',
    asyncHandler(async (req: Request, res: Response) => {
      if (!(await requireAdminAuth(req, res, storage))) return;
      const levelId = String(req.params.levelId || '');
      const target = await storage.getLevelById(levelId);
      if (!target) {
        res.status(404).json({ error: 'Level not found.' });
        return;
      }
      const regionLevels = await storage.getLevels(target.regionId);
      if (regionLevels.length <= 1) {
        res.status(409).json({ error: 'Each region must retain at least 1 level.' });
        return;
      }
      await storage.deleteLevel(levelId);
      res.json({ ok: true, deletedId: levelId });
    })
  );

  app.post(
    '/api/v1/admin/daily-tips',
    asyncHandler(async (req: Request, res: Response) => {
      if (!(await requireAdminAuth(req, res, storage))) return;
      const body = (req.body || {}) as Partial<DailyTipRecord>;
      if (!body.titleFa?.trim() || !body.tipFa?.trim() || !body.codeSnippet?.trim()) {
        res.status(400).json({ error: 'titleFa, tipFa, and codeSnippet are required.' });
        return;
      }
      const tip: DailyTipRecord = {
        id: `tip_${crypto.randomBytes(3).toString('hex')}`,
        titleFa: body.titleFa.trim(),
        tipFa: body.tipFa.trim(),
        codeLanguage: body.codeLanguage && VALID_LANGUAGES.includes(body.codeLanguage) ? body.codeLanguage : 'html',
        codeSnippet: body.codeSnippet,
        shareCaptionFa: body.shareCaptionFa?.trim() || body.titleFa.trim(),
      };
      await storage.createDailyTip(tip);
      res.status(201).json({ ok: true, tip });
    })
  );

  // 12. Kotlin Integration Kit
  app.get('/api/v1/kotlin-kit', (req: Request, res: Response) => {
    const origin = getPublicOrigin(req);
    res.json({
      baseUrl: origin,
      files: buildKotlinIntegrationKit(origin),
    });
  });

  app.get(
    ['/codeland-android-kotlin-ui.txt', '/api/v1/kotlin-ui/download.txt'],
    (_req: Request, res: Response) => {
      const filePath = path.join(__dirname, 'public', 'codeland-android-kotlin-ui.txt');
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'Kotlin UI bundle (.txt) not found.' });
        return;
      }
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.download(filePath, 'codeland-android-kotlin-ui.txt');
    }
  );

  app.get(
    ['/codeland-android-kotlin-ui.zip', '/api/v1/kotlin-ui/download.zip'],
    (_req: Request, res: Response) => {
      const filePath = path.join(__dirname, 'public', 'codeland-android-kotlin-ui.zip');
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'Kotlin UI bundle (.zip) not found.' });
        return;
      }
      res.setHeader('Content-Type', 'application/zip');
      res.download(filePath, 'codeland-android-kotlin-ui.zip');
    }
  );

  app.get(
    ['/codeland-backend-phase1.zip', '/api/v1/backend/download.zip'],
    asyncHandler(async (req: Request, res: Response) => {
      // This archive contains backend source code; never publish it anonymously.
      if (!(await requireAdminAuth(req, res, storage))) return;
      const filePath = path.join(__dirname, 'private', 'exports', 'codeland-backend-phase1.zip');
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'Backend export archive (.zip) not found.' });
        return;
      }
      res.setHeader('Content-Type', 'application/zip');
      res.download(filePath, 'codeland-backend-phase1.zip');
    })
  );

  // Temporary AI Studio review archives are intentionally not exposed by the API.
  // Transfer review packages out-of-band and delete them from the deployed public/ directory.

  // 13. Matomo Server-Side Analytics
  app.get('/api/v1/analytics/status', (_req: Request, res: Response) => {
    res.json(getMatomoStatus());
  });

  app.post(
    '/api/v1/analytics/track',
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as {
        category?: unknown;
        action?: unknown;
        name?: unknown;
        value?: unknown;
        userId?: unknown;
        screenPath?: unknown;
        actionName?: unknown;
      };

      const hasExplicitUserId = body.userId !== undefined && body.userId !== null;
      if (hasExplicitUserId && (typeof body.userId !== 'string' || !body.userId.trim())) {
        res.status(400).json({ error: 'userId must be a non-empty string when provided.' });
        return;
      }

      const resolved = await resolveAuthenticatedUser(req, storage, {
        allowAnonymous: !hasExplicitUserId,
        ...(hasExplicitUserId ? { explicitUserId: body.userId } : {}),
      });
      if (resolved.authError) {
        res.status(resolved.status || 401).json({ error: resolved.authError });
        return;
      }

      const category = typeof body.category === 'string' ? body.category.trim() : '';
      const action = typeof body.action === 'string' ? body.action.trim() : '';
      if (!category || !action) {
        res.status(400).json({ error: 'category and action are required strings.' });
        return;
      }

      if (body.value !== undefined && (typeof body.value !== 'number' || !Number.isFinite(body.value))) {
        res.status(400).json({ error: 'value must be a finite number when provided.' });
        return;
      }

      const matomo = await trackMatomoEvent({
        category,
        action,
        name: typeof body.name === 'string' ? body.name : undefined,
        value: typeof body.value === 'number' ? body.value : undefined,
        userId: resolved.user?.userId,
        screenPath: typeof body.screenPath === 'string' ? body.screenPath : undefined,
        actionName: typeof body.actionName === 'string' ? body.actionName : undefined,
        ...extractClientMetadata(req),
      });

      res.json({ ok: true, matomo });
    })
  );

  // 14. Duolingo-Style Learning Engine (Easy -> Hard Progressive Path, Exercises, Mistakes, SRS & Goals)
  const DAILY_SRS_REVIEW_CAP = 10;

  app.get(
    '/api/v1/learning/path',
    asyncHandler(async (req: Request, res: Response) => {
      const hasExplicitUserId = req.query.userId !== undefined;
      const resolved = hasExplicitUserId
        ? await resolveAuthenticatedUser(req, storage, { explicitUserId: req.query.userId })
        : await resolveAuthenticatedUser(req, storage, { allowAnonymous: true });
      if (resolved.authError) {
        res.status(resolved.status || 401).json({ error: resolved.authError });
        return;
      }

      const [config, allRegions, allLevels] = await Promise.all([
        storage.getConfig(),
        storage.getRegions(),
        storage.getLevels(),
      ]);

      const regionOrderMap = new Map(allRegions.map((r) => [r.id, r.orderIndex]));
      const regionTitleMap = new Map(allRegions.map((r) => [r.id, r.titleFa]));
      const orderedLevels = [...allLevels].sort((a, b) => {
        const regDiff = (regionOrderMap.get(a.regionId) ?? 99) - (regionOrderMap.get(b.regionId) ?? 99);
        if (regDiff !== 0) return regDiff;
        const diffRankA = DIFFICULTY_RANK[a.difficulty ?? 'medium'] ?? 2;
        const diffRankB = DIFFICULTY_RANK[b.difficulty ?? 'medium'] ?? 2;
        if (a.orderIndex !== b.orderIndex) return a.orderIndex - b.orderIndex;
        return diffRankA - diffRankB;
      });

      const user = resolved.user;
      const completedSet = new Set(user?.completedLevelIds ?? []);

      const levelsWithStatus = orderedLevels.map((lvl) => {
        const prereqs = lvl.prerequisiteLevelIds ?? [];
        const prereqsMet = prereqs.every((pid) => completedSet.has(pid));
        const isCompleted = completedSet.has(lvl.id);
        const status: 'completed' | 'active' | 'locked' = isCompleted
          ? 'completed'
          : prereqsMet
            ? 'active'
            : 'locked';

        return {
          ...lvl,
          regionTitleFa: regionTitleMap.get(lvl.regionId) ?? lvl.regionId,
          difficulty: lvl.difficulty ?? 'easy',
          interactiveExercises: sortExercisesEasyToHard(lvl.interactiveExercises),
          status,
          prerequisitesMet: prereqsMet,
        };
      });

      res.json({
        tehranDate: getTehranDateString(),
        units: config.unitGuidebooks ?? UNIT_GUIDEBOOKS,
        regions: allRegions,
        levels: levelsWithStatus,
        concepts: CONCEPT_CATALOG,
        user: user ? buildUserResponse(user, config) : null,
      });
    })
  );

  app.post(
    '/api/v1/learning/exercise-attempt',
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as {
        userId?: unknown;
        levelId?: unknown;
        exerciseId?: unknown;
        selectedIndex?: unknown;
        lineIndex?: unknown;
        token?: unknown;
        orderedLines?: unknown;
        code?: unknown;
        submittedCode?: unknown;
        sandboxOutput?: unknown;
        output?: unknown;
        hintLevelUsed?: unknown;
        clientEventId?: unknown;
      };

      const resolved = await resolveAuthenticatedUser(req, storage, {
        explicitUserId: body.userId,
      });
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }

      let clientEventId: string | null = null;
      if (body.clientEventId !== undefined) {
        if (typeof body.clientEventId !== 'string') {
          res.status(400).json({ error: 'clientEventId must be a string when provided.' });
          return;
        }
        const trimmedEventId = body.clientEventId.trim();
        if (trimmedEventId.length < 3 || trimmedEventId.length > 128) {
          res.status(400).json({ error: 'clientEventId must be between 3 and 128 characters.' });
          return;
        }
        clientEventId = trimmedEventId;
      }

      const [config, allRegions] = await Promise.all([
        storage.getConfig(),
        storage.getRegions(),
      ]);
      const user = resolved.user;

      if (clientEventId) {
        const cached = findProcessedClientEvent(user, 'exercise-attempt', clientEventId);
        if (cached) {
          res.json({
            ...cached,
            idempotentReplay: true,
            user: buildUserResponse(user, config),
          });
          return;
        }
      }

      const levelId = typeof body.levelId === 'string' ? body.levelId.trim() : '';
      const exerciseId = typeof body.exerciseId === 'string' ? body.exerciseId.trim() : '';
      if (!levelId || !exerciseId) {
        res.status(400).json({ error: 'levelId and exerciseId are required.' });
        return;
      }

      const level = await storage.getLevelById(levelId);
      if (!level) {
        res.status(404).json({ error: 'Level not found.' });
        return;
      }

      const alreadyCompleted = user.completedLevelIds.includes(level.id);
      const missingPrerequisiteLevelIds = (level.prerequisiteLevelIds ?? []).filter(
        (prerequisiteId) => !user.completedLevelIds.includes(prerequisiteId),
      );
      if (!alreadyCompleted && missingPrerequisiteLevelIds.length > 0) {
        res.status(403).json({
          error: 'این درس هنوز باز نشده است؛ ابتدا مراحل پیش‌نیاز را کامل کنید.',
          code: 'LESSON_LOCKED',
          levelId: level.id,
          missingPrerequisiteLevelIds,
        });
        return;
      }

      const region = allRegions.find((r) => r.id === level.regionId);
      const effectiveEntitlements = getEffectiveEntitlements(user);
      if (region?.isPremium && !effectiveEntitlements.premiumRegionsUnlocked) {
        res.status(403).json({
          error: 'This region requires the premium_regions_pack IAP or active Pro subscription.',
          requiredSku: region.requiredSku,
        });
        return;
      }

      const exercise = (level.interactiveExercises ?? []).find((ex) => ex.id === exerciseId);
      if (!exercise) {
        res.status(404).json({ error: 'Interactive exercise not found in this level.' });
        return;
      }

      const hintLevelUsed =
        body.hintLevelUsed !== undefined ? Number(body.hintLevelUsed) : 0;
      const evalResult = evaluateInteractiveExercise(exercise, body);
      if ('validationError' in evalResult) {
        res.status(400).json({ error: evalResult.validationError });
        return;
      }

      const todayTehran = getTehranDateString();
      const ls = ensureUserLearningState(user, todayTehran);
      const regionTitleFa = region?.titleFa ?? level.regionId;

      let xpEarned = 0;
      let questBonusXp = 0;
      let mistakeRecorded: StoredMistakeItem | null = null;

      if (evalResult.isCorrect) {
        const firstTimeExercise = !ls.completedExerciseIds.includes(exercise.id);
        xpEarned = firstTimeExercise ? evalResult.xpWeight : 5;
        if (firstTimeExercise) {
          ls.completedExerciseIds.push(exercise.id);
        }
        questBonusXp = advanceDailyQuest(user, 'quest_exercises', 1);
        const totalGain = xpEarned + questBonusXp;
        user.xp += totalGain;
        recordDailyXpAndActiveDate(user, todayTehran, totalGain);
        applyDailyActivityStreak(user, todayTehran);
      } else {
        if (!effectiveEntitlements.unlimitedHearts) {
          ls.hearts = Math.max(0, ls.hearts - 1);
        }
        const newMistake: StoredMistakeItem = {
          id: `mst_${crypto.randomBytes(4).toString('hex')}`,
          levelId: level.id,
          exerciseId: exercise.id,
          conceptId: exercise.conceptId,
          conceptTitleFa: exercise.conceptTitleFa,
          regionTitleFa,
          codeLanguage: exercise.codeLanguage,
          yourAnswerLabel: evalResult.yourAnswerLabel,
          correctAnswerLabel: evalResult.correctAnswerLabel,
          misconceptionFa: evalResult.misconceptionFa,
          simplerExampleCode: exercise.simplerExampleCode,
          repairQuestionFa: exercise.repairQuestionFa,
          repairOptionsFa: exercise.repairOptionsFa,
          repairCorrectIndex: exercise.repairCorrectIndex,
          repaired: false,
          createdAt: new Date().toISOString(),
        };
        ls.mistakes = [
          newMistake,
          ...ls.mistakes.filter((m) => !(m.exerciseId === exercise.id && !m.repaired)),
        ].slice(0, 40);
        mistakeRecorded = newMistake;
      }

      recordConceptActivity(user, exercise.conceptId, {
        isCorrect: evalResult.isCorrect,
        hintLevelUsed,
      });
      const updatedSrs = advanceSrsOnResult(user, exercise.conceptId, evalResult.isCorrect, todayTehran);

      const responsePayload = {
        isCorrect: evalResult.isCorrect,
        exerciseType: exercise.kind,
        difficulty: exercise.difficulty,
        hintLevelUsed,
        xpEarned,
        questBonusXp,
        explanationFa: evalResult.explanationFa,
        misconceptionFa: evalResult.misconceptionFa,
        yourAnswerLabel: evalResult.yourAnswerLabel,
        correctAnswerLabel: evalResult.correctAnswerLabel,
        simplerExampleCode: exercise.simplerExampleCode,
        hearts: ls.hearts,
        maxHearts: ls.maxHearts,
        unlimitedHearts: Boolean(effectiveEntitlements.unlimitedHearts),
        mistakeId: mistakeRecorded?.id ?? null,
        mistakeRecorded,
        srsConcept: updatedSrs,
      };

      if (clientEventId) {
        saveProcessedClientEvent(user, 'exercise-attempt', clientEventId, responsePayload);
      }

      user.updatedAt = new Date().toISOString();
      await storage.saveUser(user);

      trackMatomoEventAsync({
        category: 'Learning',
        action: evalResult.isCorrect ? 'exercise_correct' : 'exercise_mistake',
        name: `${level.id}:${exercise.id}:${exercise.difficulty}:hint${hintLevelUsed}`,
        value: xpEarned + questBonusXp,
        userId: user.userId,
        screenPath: `/lessons/${level.id}`,
        ...extractClientMetadata(req),
      });

      res.json({
        ...responsePayload,
        idempotentReplay: false,
        user: buildUserResponse(user, config),
      });
    })
  );

  app.post(
    '/api/v1/learning/complete-lesson',
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as {
        userId?: unknown;
        levelId?: unknown;
        answers?: unknown;
        clientEventId?: unknown;
      };
      const resolved = await resolveAuthenticatedUser(req, storage, {
        explicitUserId: body.userId,
      });
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }

      let clientEventId: string | null = null;
      if (body.clientEventId !== undefined) {
        if (typeof body.clientEventId !== 'string') {
          res.status(400).json({ error: 'clientEventId must be a string when provided.' });
          return;
        }
        const trimmedEventId = body.clientEventId.trim();
        if (trimmedEventId.length < 3 || trimmedEventId.length > 128) {
          res.status(400).json({ error: 'clientEventId must be between 3 and 128 characters.' });
          return;
        }
        clientEventId = trimmedEventId;
      }

      const [allRegions, allLevels, config] = await Promise.all([
        storage.getRegions(),
        storage.getLevels(),
        storage.getConfig(),
      ]);
      const user = resolved.user;

      if (clientEventId) {
        const cached = findProcessedClientEvent(user, 'complete-lesson', clientEventId);
        if (cached) {
          res.json({
            ...cached,
            idempotentReplay: true,
            user: buildUserResponse(user, config),
          });
          return;
        }
      }

      const levelId = typeof body.levelId === 'string' ? body.levelId.trim() : '';
      if (!levelId) {
        res.status(400).json({ error: 'levelId is required.' });
        return;
      }

      const level = await storage.getLevelById(levelId);
      if (!level) {
        res.status(404).json({ error: 'Level not found.' });
        return;
      }

      const alreadyCompleted = user.completedLevelIds.includes(level.id);
      const missingPrerequisiteLevelIds = (level.prerequisiteLevelIds ?? []).filter(
        (prerequisiteId) => !user.completedLevelIds.includes(prerequisiteId),
      );
      if (!alreadyCompleted && missingPrerequisiteLevelIds.length > 0) {
        res.status(403).json({
          error: 'این درس هنوز باز نشده است؛ ابتدا مراحل پیش‌نیاز را کامل کنید.',
          code: 'LESSON_LOCKED',
          levelId: level.id,
          missingPrerequisiteLevelIds,
        });
        return;
      }

      // Grade the multiple-choice quiz on the server too; do not trust a local pass flag.
      if (!Array.isArray(body.answers) || body.answers.length !== level.questions.length) {
        res.status(400).json({
          error: `Expected ${level.questions.length} answers for level ${level.id}.`,
        });
        return;
      }
      const answers = body.answers.map((value) => Number(value));
      if (answers.some((value, index) => !Number.isInteger(value) || value < 0 || value >= level.questions[index].optionsFa.length)) {
        res.status(400).json({ error: 'One or more quiz answers are invalid.' });
        return;
      }
      const correctCount = level.questions.reduce(
        (count, question, index) => count + (answers[index] === question.correctIndex ? 1 : 0),
        0,
      );
      const totalQuestions = level.questions.length;
      const passThreshold = Math.ceil(totalQuestions * 0.6);
      if (correctCount < passThreshold) {
        res.status(422).json({
          error: `برای قبولی حداقل ${passThreshold} پاسخ درست لازم است.`,
          correctCount,
          totalQuestions,
          passThreshold,
        });
        return;
      }

      const region = allRegions.find((r) => r.id === level.regionId);
      const effectiveEntitlements = getEffectiveEntitlements(user);
      if (region?.isPremium && !effectiveEntitlements.premiumRegionsUnlocked) {
        res.status(403).json({
          error: 'This region requires the premium_regions_pack IAP or active Pro subscription.',
          requiredSku: region.requiredSku,
        });
        return;
      }

      const todayTehran = getTehranDateString();
      const ls = ensureUserLearningState(user, todayTehran);

      // Lazily register all concepts covered in this lesson into SRS
      const exercises = level.interactiveExercises ?? [];
      for (const ex of exercises) {
        ensureConceptInSrs(user, ex.conceptId, todayTehran);
      }

      // Derive perfect completion strictly from server-verified exercise history
      const totalExercises = exercises.length;
      const verifiedCorrectCount =
        totalExercises > 0
          ? exercises.filter((ex) => ls.completedExerciseIds.includes(ex.id)).length
          : 0;
      const hasUnrepairedLevelMistake = ls.mistakes.some(
        (m) => m.levelId === level.id && !m.repaired
      );

      if (totalExercises > 0 && verifiedCorrectCount < Math.ceil(totalExercises * 0.5)) {
        res.status(400).json({
          error: 'Complete the level interactive exercises via /api/v1/learning/exercise-attempt first.',
          verifiedCorrectCount,
          totalExercises,
        });
        return;
      }

      const isCapstone = Boolean(level.isCapstone);
      if (isCapstone && totalExercises > 0) {
        const capstoneChallenges = exercises.filter(
          (ex) => ex.kind === 'sandbox' || ex.id.includes('capstone')
        );
        const capstonePassed =
          capstoneChallenges.length === 0 ||
          capstoneChallenges.some((ex) => ls.completedExerciseIds.includes(ex.id));
        if (!capstonePassed) {
          res.status(400).json({
            error: 'Complete the capstone boss or sandbox challenge before finalizing this capstone level.',
            isCapstone: true,
            verifiedCorrectCount,
            totalExercises,
          });
          return;
        }
      }

      const perfectQuiz =
        correctCount === totalQuestions &&
        totalExercises > 0 &&
        verifiedCorrectCount === totalExercises &&
        !hasUnrepairedLevelMistake;
      applyDailyActivityStreak(user, todayTehran);
      if (!alreadyCompleted) {
        user.completedLevelIds.push(level.id);
      }

      const baseReward = alreadyCompleted ? 15 : level.xpReward;
      const perfectBonus = perfectQuiz && !alreadyCompleted ? 20 : 0;
      const questBonus = advanceDailyQuest(user, 'quest_lesson', 1);
      const xpEarned = baseReward + perfectBonus + questBonus;

      user.xp += xpEarned;
      recordDailyXpAndActiveDate(user, todayTehran, xpEarned);

      let newlyUnlockedRegionId: string | null = null;
      const seasonOneLevels = allLevels.filter(
        (l) => l.regionId === level.regionId && (l.seasonNumber ?? 1) === 1,
      );
      if (
        region &&
        seasonOneLevels.length > 0 &&
        seasonOneLevels.every((l) => user.completedLevelIds.includes(l.id))
      ) {
        const sortedRegions = [...allRegions].sort((a, b) => a.orderIndex - b.orderIndex);
        const nextRegion = sortedRegions.find((r) => r.orderIndex > region.orderIndex);
        if (
          nextRegion &&
          (!nextRegion.isPremium || effectiveEntitlements.premiumRegionsUnlocked) &&
          !user.unlockedRegionIds.includes(nextRegion.id)
        ) {
          user.unlockedRegionIds.push(nextRegion.id);
          newlyUnlockedRegionId = nextRegion.id;
        }
      }

      const newlyUnlockedBadges = evaluateAndGrantBadges({ levels: allLevels }, user, {
        perfectQuiz,
      });

      const responsePayload = {
        ok: true,
        levelId: level.id,
        isCapstone,
        alreadyCompleted,
        perfectQuiz,
        correctCount,
        totalQuestions,
        passThreshold,
        verifiedCorrectCount,
        totalExercises,
        xpEarned,
        questBonus,
        newlyUnlockedBadges,
        newlyUnlockedRegionId,
      };

      if (clientEventId) {
        saveProcessedClientEvent(user, 'complete-lesson', clientEventId, responsePayload);
      }

      user.updatedAt = new Date().toISOString();
      await storage.saveUser(user);

      trackMatomoEventAsync({
        category: 'Learning',
        action: isCapstone ? 'capstone_completed' : 'lesson_completed',
        name: level.id,
        value: xpEarned,
        userId: user.userId,
        screenPath: `/lessons/${level.id}`,
        ...extractClientMetadata(req),
      });

      res.json({
        ...responsePayload,
        idempotentReplay: false,
        user: buildUserResponse(user, config),
      });
    })
  );

  app.get(
    '/api/v1/learning/review-center',
    asyncHandler(async (req: Request, res: Response) => {
      const hasExplicitUserId = req.query.userId !== undefined;
      const resolved = hasExplicitUserId
        ? await resolveAuthenticatedUser(req, storage, { explicitUserId: req.query.userId })
        : await resolveAuthenticatedUser(req, storage, { allowAnonymous: true });
      if (resolved.authError) {
        res.status(resolved.status || 401).json({ error: resolved.authError });
        return;
      }

      const [config, allLevels] = await Promise.all([storage.getConfig(), storage.getLevels()]);
      const todayTehran = getTehranDateString();
      const user = resolved.user;
      if (!user) {
        const starterConcepts = CONCEPT_CATALOG.filter((c) => c.regionId === 'html_island').slice(0, 3);
        const firstCatalog = starterConcepts[0] ?? CONCEPT_CATALOG[0];
        res.json({
          tehranDate: todayTehran,
          hearts: 5,
          maxHearts: 5,
          dailyCap: DAILY_SRS_REVIEW_CAP,
          totalDueCount: starterConcepts.length,
          mistakes: [],
          srsConcepts: starterConcepts.map((c, idx) => ({
            ...c,
            masteryPercent: idx === 0 ? 60 : 35,
            intervalDays: 1,
            stageIndex: 0,
            dueDateTehran: todayTehran,
            isDue: true,
            mistakesCount: 0,
          })),
          conceptMastery: starterConcepts.map((c, idx) => ({
            conceptId: c.id,
            titleFa: c.titleFa,
            regionId: c.regionId,
            regionTitleFa: c.regionTitleFa,
            masteryPercent: idx === 0 ? 60 : 35,
            attemptsCount: 0,
            correctCount: 0,
            mistakesCount: 0,
            unrepairedMistakesCount: 0,
            dueForReview: true,
            practiced: false,
          })),
          recommendedDrill: {
            conceptId: firstCatalog.id,
            conceptTitleFa: firstCatalog.titleFa,
            regionId: firstCatalog.regionId,
            regionTitleFa: firstCatalog.regionTitleFa,
            masteryPercent: 35,
            reasonFa: 'تمرین پیشنهادی ۳ دقیقه‌ای برای شروع محکم مفاهیم پایه',
            quickCheckPromptFa: firstCatalog.quickCheckPromptFa,
            quickCheckCode: firstCatalog.quickCheckCode,
            quickCheckLanguage: firstCatalog.quickCheckLanguage,
            quickCheckOptionsFa: firstCatalog.quickCheckOptionsFa,
            quickCheckCorrectIndex: firstCatalog.quickCheckCorrectIndex,
            quickCheckExplanationFa: firstCatalog.quickCheckExplanationFa,
            suggestedLevelId: 'html_lvl_1',
            suggestedExerciseId: null,
          },
        });
        return;
      }

      const ls = ensureUserLearningState(user, todayTehran);
      // Lazy SRS: return only concepts this learner has actually encountered via exercises/lessons
      const practicedItems = CONCEPT_CATALOG.filter((c) => Boolean(ls.srsConcepts[c.id])).map((c) => {
        const stored = ls.srsConcepts[c.id];
        return {
          ...c,
          masteryPercent: stored.masteryPercent,
          intervalDays: stored.intervalDays,
          stageIndex: stored.stageIndex,
          dueDateTehran: stored.dueDateTehran,
          isDue: stored.dueDateTehran <= todayTehran,
          mistakesCount: stored.mistakesCount,
        };
      });

      const dueItems = practicedItems
        .filter((item) => item.isDue)
        .sort((a, b) => a.dueDateTehran.localeCompare(b.dueDateTehran) || b.mistakesCount - a.mistakesCount);
      const nonDueItems = practicedItems.filter((item) => !item.isDue);
      const cappedDueItems = dueItems.slice(0, DAILY_SRS_REVIEW_CAP);

      const { conceptMastery, recommendedDrill } = computeConceptMasteryAndRecommendedDrill(
        user,
        allLevels,
        todayTehran
      );

      res.json({
        tehranDate: todayTehran,
        hearts: ls.hearts,
        maxHearts: ls.maxHearts,
        dailyCap: DAILY_SRS_REVIEW_CAP,
        totalDueCount: dueItems.length,
        mistakes: ls.mistakes,
        srsConcepts: [...cappedDueItems, ...nonDueItems],
        conceptMastery,
        recommendedDrill,
        user: buildUserResponse(user, config),
      });
    })
  );

  app.post(
    '/api/v1/learning/mistakes/:mistakeId/repair',
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as { userId?: unknown; selectedIndex?: unknown };
      const resolved = await resolveAuthenticatedUser(req, storage, {
        explicitUserId: body.userId,
      });
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }

      const mistakeId = String(req.params.mistakeId || '').trim();
      const selectedIndex = Number(body.selectedIndex);
      if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex > 2) {
        res.status(400).json({ error: 'selectedIndex must be 0, 1, or 2.' });
        return;
      }

      const config = await storage.getConfig();
      const user = resolved.user;
      const todayTehran = getTehranDateString();
      const ls = ensureUserLearningState(user, todayTehran);
      const target = ls.mistakes.find((m) => m.id === mistakeId);
      if (!target) {
        res.status(404).json({ error: 'Mistake record not found.' });
        return;
      }

      const isCorrect = selectedIndex === target.repairCorrectIndex;
      let xpEarned = 0;
      let heartRestored = false;

      if (isCorrect) {
        const wasAlreadyRepaired = target.repaired;
        target.repaired = true;
        if (!wasAlreadyRepaired) {
          if (ls.hearts < ls.maxHearts) {
            ls.hearts += 1;
            heartRestored = true;
          }
          const questBonus = advanceDailyQuest(user, 'quest_repair', 1);
          // Balanced XP (10 XP) so deliberate failing + repairing does not pay more than first-try success
          xpEarned = 10 + questBonus;
          user.xp += xpEarned;
          recordDailyXpAndActiveDate(user, todayTehran, xpEarned);
          applyDailyActivityStreak(user, todayTehran);
        }
        recordConceptActivity(user, target.conceptId, { isCorrect: true, repaired: true });
        // Schedule SRS re-check tomorrow so repaired concepts get verified again
        advanceSrsOnResult(user, target.conceptId, true, todayTehran, { scheduleTomorrow: true });
      } else {
        recordConceptActivity(user, target.conceptId, { isCorrect: false });
      }

      user.updatedAt = new Date().toISOString();
      await storage.saveUser(user);

      res.json({
        isCorrect,
        heartRestored,
        hearts: ls.hearts,
        maxHearts: ls.maxHearts,
        xpEarned,
        mistake: target,
        user: buildUserResponse(user, config),
      });
    })
  );

  app.post(
    '/api/v1/learning/srs/:conceptId/review',
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as { userId?: unknown; selectedIndex?: unknown };
      const resolved = await resolveAuthenticatedUser(req, storage, {
        explicitUserId: body.userId,
      });
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }

      const conceptId = String(req.params.conceptId || '').trim();
      const concept = CONCEPT_CATALOG.find((c) => c.id === conceptId);
      if (!concept) {
        res.status(404).json({ error: 'Concept not found.' });
        return;
      }

      const selectedIndex = Number(body.selectedIndex);
      if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex > 2) {
        res.status(400).json({ error: 'selectedIndex must be 0, 1, or 2.' });
        return;
      }

      const config = await storage.getConfig();
      const user = resolved.user;
      const todayTehran = getTehranDateString();
      const ls = ensureUserLearningState(user, todayTehran);

      const isCorrect = selectedIndex === concept.quickCheckCorrectIndex;
      recordConceptActivity(user, concept.id, { isCorrect, srsReviewed: true });
      const updatedSrs = advanceSrsOnResult(user, concept.id, isCorrect, todayTehran);

      let xpEarned = 0;
      let heartRestored = false;
      if (isCorrect) {
        if (ls.hearts < ls.maxHearts) {
          ls.hearts += 1;
          heartRestored = true;
        }
        const questBonus = advanceDailyQuest(user, 'quest_repair', 1);
        xpEarned = 15 + questBonus;
        user.xp += xpEarned;
        recordDailyXpAndActiveDate(user, todayTehran, xpEarned);
        applyDailyActivityStreak(user, todayTehran);
      }

      user.updatedAt = new Date().toISOString();
      await storage.saveUser(user);

      res.json({
        isCorrect,
        explanationFa: concept.quickCheckExplanationFa,
        xpEarned,
        heartRestored,
        hearts: ls.hearts,
        maxHearts: ls.maxHearts,
        srsConcept: updatedSrs,
        user: buildUserResponse(user, config),
      });
    })
  );

  app.patch(
    '/api/v1/learning/goals',
    asyncHandler(async (req: Request, res: Response) => {
      const body = (req.body || {}) as {
        userId?: unknown;
        dailyXpGoal?: unknown;
        useStreakFreeze?: unknown;
        practiceRefillHeart?: unknown;
      };
      const resolved = await resolveAuthenticatedUser(req, storage, {
        explicitUserId: body.userId,
      });
      if (!resolved.user) {
        res.status(resolved.status || 401).json({ error: resolved.authError || 'Unauthorized.' });
        return;
      }

      const config = await storage.getConfig();
      const user = resolved.user;
      const todayTehran = getTehranDateString();
      const ls = ensureUserLearningState(user, todayTehran);

      if (body.dailyXpGoal !== undefined) {
        const goal = Number(body.dailyXpGoal);
        if (goal !== 30 && goal !== 50 && goal !== 100) {
          res.status(400).json({ error: 'dailyXpGoal must be 30, 50, or 100.' });
          return;
        }
        ls.dailyXpGoal = goal;
      }

      if (body.useStreakFreeze === true && ls.streakFreezes > 0) {
        ls.streakFreezes -= 1;
        applyDailyActivityStreak(user, todayTehran);
      }

      if (body.practiceRefillHeart === true && ls.hearts < ls.maxHearts) {
        ls.hearts = Math.min(ls.maxHearts, ls.hearts + 1);
      }

      user.updatedAt = new Date().toISOString();
      await storage.saveUser(user);

      const { securityMeta: _secOmitted, ...safeLearningState } = ls;
      res.json({
        ok: true,
        learningState: safeLearningState,
        user: buildUserResponse(user, config),
      });
    })
  );

  app.get(
    '/api/v1/learning/export',
    asyncHandler(async (req: Request, res: Response) => {
      const [bundle, config] = await Promise.all([
        storage.getCurriculumBundle(),
        storage.getConfig(),
      ]);
      const origin = getPublicOrigin(req);
      const totalLevels = bundle.regions.reduce((s, r) => s + r.levels.length, 0);
      const totalQuestions = bundle.regions.reduce(
        (s, r) => s + r.levels.reduce((ls, l) => ls + l.questions.length, 0),
        0
      );
      const totalExercises = bundle.regions.reduce(
        (s, r) => s + r.levels.reduce((ls, l) => ls + (l.interactiveExercises?.length ?? 0), 0),
        0
      );

      const sections = [
        '====================================================================',
        'CODELAND — COMPLETE CURRICULUM & LEARNING ENGINE EXPORT (SCHEMA v3)',
        `Generated: ${new Date().toISOString()}`,
        `SRS Interval Ladder (days): [${SRS_INTERVAL_LADDER_DAYS.join(', ')}]`,
        '====================================================================',
        '',
        '## 1. SUMMARY COUNTS',
        `- Regions (Units): ${bundle.regions.length}`,
        `- Progressive Levels (Easy -> Medium -> Hard): ${totalLevels}`,
        `- Quiz Questions: ${totalQuestions}`,
        `- Interactive Exercises: ${totalExercises}`,
        `- SRS Concepts Catalog: ${CONCEPT_CATALOG.length}`,
        `- Daily Tips: ${bundle.dailyTips.length}`,
        `- Daily Challenges: ${bundle.dailyChallenges.length}`,
        `- API Endpoints Documented: ${API_ENDPOINT_DOCS.length}`,
        '',
        '## 2. UNIT GUIDEBOOKS (6 REGIONS)',
        JSON.stringify(config.unitGuidebooks ?? UNIT_GUIDEBOOKS, null, 2),
        '',
        '## 3. FULL CURRICULUM BUNDLE (REGIONS, LEVELS, LESSONS, QUIZZES & EXERCISES)',
        JSON.stringify(bundle, null, 2),
        '',
        '## 4. SPACED REPETITION (SM-2 LITE) CONCEPT CATALOG',
        JSON.stringify(CONCEPT_CATALOG, null, 2),
        '',
        '## 5. BACKEND LEARNING ENGINE',
        'The learning engine is implemented server-side. Its source code is not included in this public curriculum export.',
        '',
        '## 6. BACKEND API ENDPOINTS (server/openapi.ts)',
        JSON.stringify(API_ENDPOINT_DOCS, null, 2),
        '',
        '## 7. ANDROID KOTLIN / RETROFIT INTEGRATION KIT',
        JSON.stringify(buildKotlinIntegrationKit(origin), null, 2),
        '',
      ];

      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="CodeLand-Curriculum-And-Learning-Export.txt"'
      );
      res.send(sections.join('\n'));
    })
  );

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled API error:', err);
    const message =
      err instanceof Error && err.message ? err.message : 'Internal server error.';
    res.status(500).json({ error: message });
  });

  if (!options?.skipFrontendMiddleware) {
    if (process.env.NODE_ENV !== 'production') {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.join(__dirname, 'dist');
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return { app, storage, connectionInfo };
}

const isDirectExecution =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  createServer()
    .then(({ app, storage, connectionInfo }) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(
          `Code Land Backend listening on http://0.0.0.0:${PORT} (storage: ${storage.driverName}, db: ${connectionInfo.databaseName}, user: ${connectionInfo.currentUser}, schemaVersion: ${connectionInfo.schemaVersion})`
        );
      });
    })
    .catch((err) => {
      console.error('Failed to start Code Land Backend (fatal database/startup error):', err);
      process.exit(1);
    });
}
