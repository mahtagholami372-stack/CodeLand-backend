# CodeLand Complete Endpoint Audit Matrix & Completeness Report

Audit Date: 2026-12-06
Baseline Compared: `public/codeland-backend-phase1.zip` & `public/codeland-backend-final.zip` vs current `/app/applet/server.ts`
Database Target: `cloud_sql_production_database` (Schema `v5`, PostgreSQL-only, zero mutations or DDL performed)

---

## 1. Original Feature & Endpoint Parity Confirmation
- **Zero endpoints or features removed:** Every single endpoint from the original project (`codeland-backend-phase1.zip`) — including `GET /api/v1/learning/path`, `PATCH /api/v1/learning/goals`, auth (`register`, `login`, `logout`, `refresh`, `me`), `users/session`, `users/:userId`, `users/:userId/settings`, `curriculum`, `regions`, `daily`, `daily-challenge`, `complete-level`, `iap/verify` (Cafe Bazaar / Myket), `payments/*`, `share/track`, `config`, `admin/*`, `kotlin-kit`, `analytics/*`, and `learning/*` — is preserved intact.
- **Endpoints added during hardening (`7`):**
  - `POST /api/v1/admin/auth/login`
  - `GET /api/v1/admin/auth/session`
  - `POST /api/v1/admin/auth/logout`
  - `POST /api/v1/users/session/recovery/bind`
  - `GET /api/v1/payments/callback`
  - `POST /api/v1/payments/webhook`
  - `GET /api/v1/payments/:orderId`
- **Private source export:** the historical backend archive route, if the archive is installed, is administrator-only and reads from `server/private/exports/`, never from Vite's `public/` directory. Temporary review ZIP download endpoints have been removed. The production build now refuses to copy known source/credential ZIPs or `.env` into `dist/`. The public Android UI bundle routes remain intentionally public; they contain the client integration kit, not the server repository or runtime secrets.

---

## 2. Complete Express Endpoint Matrix (`server.ts`)

| Method | Path | Purpose | Access Policy | Authentication & Hardening Implemented | Tests Performed | Operational Env / Notes |
|---|---|---|---|---|---|---|
| `USE` | `/api` | CORS, `Vary: Origin`, `Cache-Control: no-store`, `OPTIONS` preflight | Allowlist CORS (`same-origin` + `CORS_ALLOWED_ORIGINS`) | Origin validation; returns `Access-Control-Allow-Headers: Content-Type, Authorization, X-Admin-Key, X-CSRF-Token`, `Allow-Credentials: true`; untrusted `OPTIONS`/mutations -> `403` | `test:security` (1, 13) | Untrusted `GET`/`HEAD` skip ACAO headers instead of `403`. |
| `GET` | `/api/v1/openapi.json` | OpenAPI 3.1.0 specification | Public | None | `test:security` (13) | Updated with full payment lifecycle & analytics schemas. |
| `GET` | `/api/v1/docs-meta` | Docs UI endpoint metadata | Public | None | `tsc` & Vite build | None |
| `POST` | `/api/v1/auth/register` | Email/password signup or in-place device upgrade | Public (new email) / Conditional Bearer or `recoveryToken` (bound/strict device) | Scrypt salted hash; enforces Bearer or Keystore `recoveryToken` when upgrading bound/strict guest | `test:auth`, `test:security` (12) | Compatible with unbound legacy `deviceId` until bound/strict. |
| `POST` | `/api/v1/auth/login` | Email/password sign-in | Public (Rate Limited) | Verifies scrypt salted hash (`timingSafeEqual`); 30-day Bearer token; per-IP rate limiter (`429` + `Retry-After`) | `test:auth`, `test:security` (18) | Configurable via `CODELAND_RATE_LIMIT_LOGIN_MAX` and `CODELAND_RATE_LIMIT_WINDOW_MS`. |
| `POST` | `/api/v1/auth/logout` | Revoke active Bearer token | Learner | Requires valid Bearer (`401` otherwise); deletes token from `auth_tokens` | `test:auth` (2, 6) | None |
| `POST` | `/api/v1/auth/refresh` | Rotate Bearer token atomically | Learner | Single PostgreSQL transaction (`rotateAuthToken`) revokes old & inserts new; rejects expired/replayed tokens (`401`) | `test:auth` (1–6) | None |
| `GET` | `/api/v1/auth/me` | Fetch own profile, mastery & drill | Learner | Requires valid non-expired Bearer (`resolveUserFromBearer`) | `test:auth`, `test:security` (2) | None |
| `POST` | `/api/v1/admin/auth/login` | Browser admin login (cookie + CSRF) | Admin (Rate Limited) | Validates `CODELAND_ADMIN_API_KEY` (`safeSecretEqual`) + Origin check + per-IP rate limit (`429`); issues signed `HttpOnly` cookie (`jti`, `iat`, `exp`, `akfp`) + CSRF token | `test:security` (1, 9, 16, 18) | Configure `CODELAND_ADMIN_API_KEY` on Cloud Run before use. |
| `GET` | `/api/v1/admin/auth/session` | Check browser admin cookie status | Public (status only) | Verifies HMAC cookie (`akfp`, `exp`, non-revoked `jti`); validates `Origin` when set; rotates seamlessly with `CODELAND_ADMIN_SESSION_SECRET_PREVIOUS` | `test:security` (9, 16) | Never returns raw API key or secrets. |
| `POST` | `/api/v1/admin/auth/logout` | Revoke & clear admin session cookie | Admin (when logged in) | Validates `Origin` + `X-CSRF-Token` (`403` on mismatch/missing); adds `jti` to revocation set; clears cookie (`Max-Age=0; Expires=Thu, 01 Jan 1970...`) | `test:security` (16) | Revoked cookie is immediately rejected (`401`) on protected routes. |
| `GET` | `/api/v1/health` | DB connectivity & Schema v5 stats | Public | None (`verifyConnection` + `getHealthStats`; `503` if DB down) | `db:verify-prod` (3), `test:auth` (6) | Read-only check. |
| `GET` | `/api/v1/config` | Remote config, SKUs, titles, badges | Public | None | `db:verify-prod` (3) | None |
| `PATCH` | `/api/v1/config` | Update remote config & ad rules | Admin | `requireAdminAuth` (`X-Admin-Key` OR active signed `HttpOnly` cookie + `X-CSRF-Token` + `Origin`); rejects learner Bearer | `test:security` (1, 7, 8, 9, 16) | None |
| `GET` | `/api/v1/curriculum` | Full Schema v5 curriculum JSON | Public | None | `db:verify-prod` (3) | None |
| `GET` | `/api/v1/regions` | Ordered regions list | Public | None | Drizzle adapter | None |
| `GET` | `/api/v1/regions/:regionId/levels` | Levels & quizzes for region | Public | None | Drizzle adapter | None |
| `GET` | `/api/v1/daily` | Today's tip & challenge (Tehran date) | Public (omitted) / Learner (`?userId=`) | `allowAnonymous` when `userId` omitted; strict Bearer + `explicitUserId` check (`401`/`403`) when `?userId=` passed | `test:security` (2, 6) | None |
| `GET` | `/api/v1/users` | List all learner profiles (sanitized) | Admin | `requireAdminAuth`; strips `passwordHash` & `securityMeta` | `test:security` (1, 7, 8, 9) | None |
| `GET` | `/api/v1/leaderboard` | Top learners by XP/streak | Public | Public projection only (`rank`, `displayName`, `xp`, `streakDays`, `levelTitle`); masks email-formatted displayNames (`le***@example.com`) | `test:security` (15) | Zero `userId`, `email`, `deviceId`, or `securityMeta` exposed. |
| `POST` | `/api/v1/users/session` | Create or resume Android guest session | Public (Rate Limited) / Secret-protected (bound/strict) | Issues `recoveryToken` (`SHA-256` stored); blocks `displayName` overwrite without proof; `409` on password accounts; `401` on bound/strict without proof; per-IP rate limited (`429`) | `test:security` (12, 18) | Compatible for unbound legacy guests while `CODELAND_GUEST_RECOVERY_POLICY=compatible`. |
| `POST` | `/api/v1/users/session/recovery/bind` | Bind/rotate Keystore recovery secret | Learner | Requires valid Bearer; marks `guestRecoveryBoundByClient=true` and returns `recoveryToken` | `test:security` (12) | Source implementation included in the separate Android review ZIP; Retrofit/Hilt module included, but app-level Gradle/DI graph omitted and must be merged/built in the complete Android repository. |
| `GET` | `/api/v1/users/:userId` | Get specific learner profile | Learner | `resolveAuthenticatedUser` with `expectedUserId: params.userId` (`401`/`403`) | `test:security` (2, 4) | None |
| `PATCH` | `/api/v1/users/:userId/settings` | Update profile displayName & prefs | Learner | `resolveAuthenticatedUser` with `expectedUserId: params.userId` (`401`/`403`) | `test:security` (2, 4) | None |
| `POST` | `/api/v1/progress/complete-level` | Grade 5-question level quiz | Learner | `resolveAuthenticatedUser` with `explicitUserId: body.userId` (`401`/`403`) | `test:security` (2, 10) | None |
| `POST` | `/api/v1/progress/daily-challenge` | Submit daily challenge answer | Learner | `resolveAuthenticatedUser` with `explicitUserId: body.userId` (`401`/`403`) | `test:security` (2, 6) | None |
| `POST` | `/api/v1/share/track` | Track Instagram share card event | Optional Auth | `explicitUserId` Bearer check if `body.userId` provided (`401`/`403`); anonymous (`'anonymous'`) if omitted | `test:security` (2, 6, 13) | None |
| `POST` | `/api/v1/iap/verify` | Verify Cafe Bazaar / Myket purchase | Learner | `resolveAuthenticatedUser` with `explicitUserId: body.userId` (`401`/`403`); cross-user replay -> `409` | `test:security` (2, 3, 5, 11) | Preserved intact for Bazaar/Myket IAP flows. |
| `POST` | `/api/v1/payments/create` | Create pending PSP payment order | Learner (Rate Limited) | Bearer auth; durable `initializing` order persisted before contacting PSP; server-side SKU price; provider-host allowlisted HTTPS Zarinpal/Zibal adapter; validated `callbackUrl`; provider authority persisted before checkout response; rate limited | `test:security` (2, 13, 17, 18) | If the PSP accepted but authority persistence fails, order remains `initializing`; a provider callback must verify authority and reconcile it. Callback is IP-rate-limited (per instance). Sandbox when `PAYMENT_GATEWAY_SANDBOX="true"`. |
| `GET` | `/api/v1/payments/sandbox-checkout` | Sandbox checkout notice | Public (Sandbox info) | Informational JSON only (`sandbox: true`, `entitlementsGranted: false`); **never grants entitlements** | `test:security` (17) | Strictly sandbox-only. |
| `GET` | `/api/v1/payments/callback` | Browser / deep-link PSP callback | Gateway Callback | Verifies provider authority and amount before finalization; can reconcile durable `initializing` orders after transient authority-write failure; handles cancellations and TTL; commits payment status + user entitlement in one PostgreSQL transaction; redirects only to validated `codeland://` / same-origin | `test:security` (17) | PSP callback URL must be configured and reachable; per-instance callback limiter is not a global Cloud Run limit. |
| `POST` | `/api/v1/payments/webhook` | Signed PSP webhook reconciliation | Signed HMAC Webhook | Fail-closed `501` if `PAYMENT_WEBHOOK_SECRET` unset; raw-body HMAC-SHA256 `X-Payment-Signature`; can reconcile initializing orders; verifies with PSP API; payment status + entitlements commit atomically; sandbox **never** grants entitlements | `test:security` (17) | A provider/relay must actually be configured to deliver signed webhooks; do not assume Zarinpal/Zibal send this app-specific HMAC format natively; webhook is IP-rate-limited per instance. |
| `GET` | `/api/v1/payments/:orderId` | Poll payment order status | Learner | Requires Bearer + order ownership (`401`/`403`); auto-expires stale pending/initializing orders (`PAYMENT_ORDER_TTL_MINUTES`) | `test:security` (17) | Returns `expired` & `ttlMinutes`. |
| `POST` | `/api/v1/payments/verify` | Verify PSP order & grant live SKU | Learner (Rate Limited) | Bearer + ownership (`403`) + authority match + TTL expiration (`410`) + atomic order/user entitlement transaction (`409` concurrent claim); rejects `initializing` orders until callback reconciliation; rate limited (`429`); sandbox **never** grants production SKUs | `test:security` (2, 13, 17, 18) | Never fakes real merchant verification; fails closed if live merchant unconfigured. |
| `POST` | `/api/v1/admin/levels` | Create curriculum level | Admin | `requireAdminAuth` | `test:security` (1, 7, 8) | None |
| `PUT` | `/api/v1/admin/levels/:levelId` | Update curriculum level | Admin | `requireAdminAuth` | `test:security` (1, 7, 8) | None |
| `DELETE` | `/api/v1/admin/levels/:levelId` | Delete level (min 1 per region) | Admin | `requireAdminAuth` | `test:security` (1, 7, 8) | None |
| `POST` | `/api/v1/admin/daily-tips` | Add new daily coding tip | Admin | `requireAdminAuth` | `test:security` (1, 7, 8) | None |
| `GET` | `/api/v1/backend/download.zip` (and `/codeland-backend-phase1.zip`) | Optional historical backend source archive | Admin | `requireAdminAuth`; reads only `server/private/exports/`, never Vite `public/` | Route inspection | Returns 404 if private archive is not provisioned; do not copy source ZIPs into `public/`. |
| `GET` | `/api/v1/kotlin-kit` | Generate Android Retrofit/model kit | Public | None (includes `CodeLandKeystoreTokenStore.kt`, `gradle/libs.versions.toml`, `CodeLandApiService.kt`) | `server.ts` & UI | None |
| `GET` | `/codeland-android-kotlin-ui.*` | Download Android Jetpack Compose UI | Public | None | Live download check | Includes Keystore + `bindRecovery` VM updates. |
| `GET` | `/api/v1/analytics/status` | Matomo config status | Public | Booleans/siteId only; no auth tokens exposed | `server.ts` | None |
| `POST` | `/api/v1/analytics/track` | Forward telemetry event to Matomo | Optional Auth (Anonymous OK) | Validates non-empty string `body.userId`; rejects unauthenticated `body.userId` (`401`) or mismatched Bearer `userId` (`403`); anonymous when omitted | `test:security` (14) | Fixed; preserves anonymous telemetry. |
| `GET` | `/api/v1/learning/path` | Ordered learning path + user status | Public (omitted) / Learner (`?userId=`) | `allowAnonymous` when omitted; strict Bearer + `explicitUserId` check (`401`/`403`) when `?userId=` passed | `test:security` (2, 6) | None |
| `POST` | `/api/v1/learning/exercise-attempt` | Grade interactive exercise & update SRS | Learner | `resolveAuthenticatedUser` with `explicitUserId: body.userId` (`401`/`403`) | `test:security` (2) | None |
| `POST` | `/api/v1/learning/complete-lesson` | Finalize lesson / capstone level | Learner | `resolveAuthenticatedUser` with `explicitUserId: body.userId` (`401`/`403`) | `test:security` (2) | None |
| `GET` | `/api/v1/learning/review-center` | Mistakes, due SRS, mastery & drill | Public (omitted) / Learner (`?userId=`) | `allowAnonymous` when omitted; strict Bearer + `explicitUserId` check (`401`/`403`) when `?userId=` passed | `test:security` (2, 6) | None |
| `POST` | `/api/v1/learning/mistakes/:mistakeId/repair` | Repair mistake & restore heart | Learner | `resolveAuthenticatedUser` with `explicitUserId: body.userId` (`401`/`403`) | `test:security` (2) | None |
| `POST` | `/api/v1/learning/srs/:conceptId/review` | Submit spaced-repetition check | Learner | `resolveAuthenticatedUser` with `explicitUserId: body.userId` (`401`/`403`) | `test:security` (2) | None |
| `PATCH` | `/api/v1/learning/goals` | Update daily XP goal / freeze / heart | Learner | `resolveAuthenticatedUser` with `explicitUserId: body.userId` (`401`/`403`); strips `securityMeta` | `test:security` (2) | None |
| `GET` | `/api/v1/learning/export` | Plaintext curriculum + engine export | Public | Curriculum/learning docs only; backend implementation source is not included | `server.ts` | None |

---

## 3. External Operational Dependencies Before Production Cutover
The reviewed source contains the code-level security and payment lifecycle changes, but production cutover is **not yet approved**. These operations remain:
1. **Android Studio Compilation:** Merge the supplied Android source with the full app Gradle/DI project and compile in Android Studio. This uploaded Android ZIP does not contain `app/build.gradle.kts`, root Gradle files, wrapper, or the complete Hilt provider graph; see `ANDROID_GRADLE_INTEGRATION.md`. The provided `@Named("CodeLand")` client/Retrofit providers must be merged without duplicating existing bindings.
2. **Required database migration 0002:** Before the new backend revision starts, run `server/migrations/0002_admin_session_revocations.sql` against `cloud_sql_production_database` using the privileged migration account. It creates the shared admin-session revocation table and grants SELECT/INSERT/UPDATE/DELETE to `ai_studio_app_user`. The runtime startup check intentionally fails until the table and grants exist. The supplied `npm run db:migrate:admin-sessions` is dry-run by default; `--apply` is a production DDL operation and requires explicit approval.
3. **Legacy `deviceId`-Only Cutover:** Initially keep `CODELAND_GUEST_RECOVERY_POLICY="compatible"` while existing APK users upgrade to the Keystore-enabled build (`bindGuestRecovery`). Legacy unbound guests remain recoverable using deviceId alone during this bridge. Switch to `strict` only after telemetry confirms active guests have bound recovery tokens and the updated APK is released.
4. **Cloud Run Production Secrets:** Set `CODELAND_ADMIN_API_KEY`, `CODELAND_ADMIN_SESSION_SECRET` (and optionally `CODELAND_ADMIN_SESSION_SECRET_PREVIOUS` during rotation). For live Zarinpal/Zibal payments, only after merchant validation configure `PAYMENT_GATEWAY_SANDBOX="false"`, select `gateway` (`zarinpal` or `zibal`) in the create-payment request, and set `PAYMENT_GATEWAY_MERCHANT_ID`, `PAYMENT_GATEWAY_BASE_URL`, and `PAYMENT_WEBHOOK_SECRET` only when a trusted HMAC webhook relay is configured.
5. **Live gateway validation:** Test with the actual merchant account and provider sandbox/live environment. The automated test harness stubs the PSP responses; it does not prove a real merchant integration works end-to-end.
6. **Production artifact hygiene:** Ensure the deployed build context contains no temporary source/review ZIPs in `public/`; Vite prebuild guard rejects known sensitive artifact names.

## Independent Review Additions (2026-12-06)

**Important verification timing:** the historical `db:verify-prod` PASS quoted in the earlier Gemini-generated report predates migration `0002`. This corrected source adds `admin_session_revocations` as a required table and requires the `ai_studio_app_user` CRUD grants. Therefore, a fresh full `npm run db:verify-prod` is expected to fail until migration 0002 has been explicitly applied. Do not interpret the earlier schema-v5 PASS as evidence that migration 0002 is already present.

- Added `admin_session_revocations` as a new required shared table so administrator logout revocation works across Cloud Run instances. Migration 0002 now also grants the existing runtime role `ai_studio_app_user` the minimum CRUD permissions required. Apply `server/migrations/0002_admin_session_revocations.sql` before deploying this backend; `npm run db:migrate:admin-sessions` is dry-run by default, and `--apply` is deliberately explicit. Production database was not changed during this review.
- Payment creation now persists an `initializing` order before contacting the PSP. If provider authority persistence fails after PSP initialization, the provider callback can recover the same order after independently verifying the authority. Payment status and entitlement writes run in one PostgreSQL transaction.
- Zarinpal checkout now redirects to the documented payment-page host (`www.zarinpal.com` for live) rather than the REST API hostname. Server-side PSP requests now enforce an exact provider hostname allowlist (Zarinpal API/sandbox hosts or `gateway.zibal.ir`), not merely HTTPS/public-IP checks.
- The historical source archive path is outside `public/`, and Vite prebuild checks reject known confidential artifacts under `public/`.


## 4. Independent Review: Remaining Operational Limitations

### Per-instance rate limiting
The current `server/rateLimit.ts` limiter stores counters in a process-local JavaScript `Map`. It limits requests reaching each Node.js instance, but counters are **not shared across Cloud Run instances** and reset when an instance restarts. Treat these limits as a useful per-instance safeguard, not a global brute-force control. Before public production exposure, configure an edge/WAF rate limit (for example, Cloud Armor where the service is fronted by a supported load balancer) or replace the store with a shared distributed limiter. The repository does not contain Cloud Armor or other edge configuration.

### Payment provider boundaries
- Zarinpal and Zibal REST calls are restricted to provider-specific HTTPS hostnames to prevent arbitrary outbound URLs. The customer checkout redirect is a separate URL from the API host.
- `POST /api/v1/payments/webhook` uses this application's raw-body HMAC-SHA256 contract. It is not proof that Zarinpal or Zibal natively send this exact signature format. Enable it only when a trusted relay is configured to sign the provider event using `PAYMENT_WEBHOOK_SECRET`; the normal provider redirect callback still independently verifies the transaction with the provider API.
- No real merchant transaction has been performed as part of this review. Keep `PAYMENT_GATEWAY_SANDBOX="true"` until merchant credentials, provider dashboard callback settings, amounts/currency, and sandbox round-trip have been tested.

### Android migration detail
The new Android package uses `CodeLandKeystoreTokenStore` for bearer and recovery secrets. It does not contain the original app's `RemoteSessionStore` implementation or app-level device-ID wiring. When merging, keep the existing persisted `deviceId` exactly stable; the backend's `compatible` bridge lets an unbound legacy guest resume by that existing device ID, then the new client can bind and persist its recovery token. Do not generate a fresh device ID during the migration. The old encrypted bearer token store is not directly imported by the new store; bootstrap obtains a fresh bearer from the compatible session endpoint, provided it sends the same device ID.

### Database migration gate
The backend startup check requires migration `0002_admin_session_revocations.sql` and the CRUD grants for `ai_studio_app_user`. The migration is additive, but applying it changes production schema and requires explicit approval, a verified backup/change window, and the correct privileged migration account. It has **not** been run.
