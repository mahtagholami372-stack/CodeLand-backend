# CodeLand Backend Security & Persistence Test Report

Generated: 2026-12-05
Target Database (Verified Read-Only): `cloud_sql_production_database` (Schema `v5`, PostgreSQL-only)
Deployment Status: **Not deployed** (source review packages only)
Production DB Mutations: **None** (zero schema DDL/migrations, zero user/config writes)

---

## 1. Change Summary (`diff -ruN` vs Pre-Security Snapshot `codeland-backend-final.zip`)
> Note: This workspace is not initialized as a `.git` repository; diff statistics and `CHANGES.diff` were generated via `diff -ruN --exclude=public` comparing the current backend/React codebase against `public/codeland-backend-final.zip`.

- **Modified Files (12):**
  1. `.env.example` (+20 / -3)
  2. `package.json` (+2 / -1)
  3. `server.ts` (+1664 / -129)
  4. `server/db.ts` (+30 / -2)
  5. `server/kotlinKit.ts` (+159 / -5)
  6. `server/openapi.ts` (+244 / -35)
  7. `server/scripts/exportCloudRunSnapshot.ts` (+22 / -5)
  8. `server/storage/PostgresStorageAdapter.ts` (+77 / -41)
  9. `server/storage/StorageAdapter.ts` (+7 / -0)
  10. `src/App.tsx` (+136 / -17)
  11. `src/api/codelandClient.ts` (+75 / -10)
  12. `src/shared/codelandTypes.ts` (+7 / -0)
- **Newly Created Source Files (2):**
  1. `server/rateLimit.ts` (+83 / -0)
  2. `server/scripts/verifyBackendSecurity.ts` (+1922 / -0)
- **Total:** `14 files changed, 4448 insertions(+), 248 deletions(-)`
- **Lockfile:** `bun.lock` (unchanged; included in backend review archive)
- **Android UI Updates (Packaged in Separate Android ZIP):**
  - Updated `app/src/main/java/ir/codeland/app/ui/CodeLandAppNav.kt` inside `public/codeland-android-kotlin-ui.zip` / `.txt` and packaged together with updated `gradle/libs.versions.toml`, `CodeLandKeystoreTokenStore.kt`, `CurriculumModels.kt`, `CodeLandApiService.kt`, and `HybridCurriculumRepository.kt` inside `public/codeland-android-review-package.zip`.

---

## 2. TypeScript Type-Check (`npm run lint`)
```text
> react-example@0.0.0 lint
> tsc --noEmit
```
Exit code: `0` (0 errors)

---

## 3. Isolated Backend Security Suite (`npm run test:security`)
Runs inside an isolated in-memory Drizzle PostgreSQL mock harness (`PostgresStorageAdapter` subclass with injected test `dbClient`) — zero writes to `cloud_sql_production_database` or `cloud_sql_development_database`.

```text
> react-example@0.0.0 test:security
> tsx server/scripts/verifyBackendSecurity.ts

[sec-test] 1/13 Checking fail-closed admin protection & CORS without CODELAND_ADMIN_API_KEY...
[sec-test]   PASS
[sec-test] 2/13 Checking unauthenticated empty POST /api/v1/iap/verify -> 401 & learner guards...
[sec-test]   PASS
[sec-test] 3/13 Checking invalid, expired & revoked Bearer tokens -> 401...
[sec-test]   PASS
[sec-test] 4/13 Checking cross-user profile read & settings update -> 403...
[sec-test]   PASS
[sec-test] 5/13 Checking cross-user IAP verify -> 403...
[sec-test]   PASS
[sec-test] 6/13 Checking cross-user daily challenge, share tracking & path -> 403...
[sec-test]   PASS
[sec-test] 7/13 Checking unauthorized admin/config requests -> 401/403...
[sec-test]   PASS
[sec-test] 8/13 Checking learner Bearer token rejection on all admin endpoints...
[sec-test]   PASS
[sec-test] 9/13 Checking X-Admin-Key and HttpOnly Admin Session cookie + CSRF...
[sec-test]   PASS
[sec-test] 10/13 Checking authenticated level completion for matching user...
[sec-test]   PASS
[sec-test] 11/13 Checking authenticated IAP verification & cross-account replay guard...
[sec-test]   PASS
[sec-test] 12/13 Checking guest recovery protection & unauthenticated overwrite guard...
[sec-test]   PASS
[sec-test] 13/13 Checking anonymous share tracking & OpenAPI security metadata...
[sec-test]   PASS
[sec-test] 14/18 Checking POST /api/v1/analytics/track userId auth guard...
[sec-test]   PASS
[sec-test] 15/18 Checking GET /api/v1/leaderboard PII exclusion & masking...
[sec-test]   PASS
[sec-test] 16/18 Checking admin session revocation, expiry, CSRF & secret rotation...
[sec-test]   PASS
[sec-test] 17/18 Checking complete payment lifecycle (live PSP, callback, webhook, TTL, concurrency)...
[sec-test]   PASS
[sec-test] 18/18 Checking rate limiting (429 + Retry-After) across sensitive routes...
[sec-test]   PASS
[sec-test] ALL 18 ISOLATED BACKEND SECURITY TESTS PASSED.
```
Exit code: `0`

---

## 4. Bearer Token & Atomic Rotation Suite (`npm run test:auth`)
Tests 1–5 run inside an isolated transactional Drizzle harness; Test 6 performs read-only `GET /api/v1/health`, unauthenticated `401` probe, and invalid Bearer `401` probe against `cloud_sql_production_database`.

```text
> react-example@0.0.0 test:auth
> tsx server/scripts/verifyAuthTokenRotation.ts

[auth-test] 1/6 Checking expiration validation & 30-day session policy...
[auth-test]   PASS
[auth-test] 2/6 Checking successful refresh, old token revocation & logout...
[auth-test]   PASS
[auth-test] 3/6 Checking expired tokens, invalid timestamps & wrong-user guard...
[auth-test]   PASS
[auth-test] 4/6 Checking concurrent refresh attempts race protection...
[auth-test]   PASS
[auth-test] 5/6 Checking DB insert failure rollback & expired token cleanup on create...
[auth-test]   PASS
[auth-test] 6/6 Checking read-only auth endpoints against live cloud_sql_production_database...
[auth-test]   PASS
[auth-test] ALL BEARER TOKEN & ROTATION TESTS PASSED.
```
Exit code: `0`

---

## 5. Production Persistence & Read-Only Connectivity Check (`npm run db:verify-prod`)
```text
> react-example@0.0.0 db:verify-prod
> tsx server/scripts/verifyProductionPersistence.ts

[verify] 1/3 Checking PostgreSQL-only enforcement & Starter Tier DB guards...
[verify]   PASS: All PostgreSQL-only guards, pool cap (5), and fail-fast startup checks verified.
[verify] 2/3 Auditing additive PostgreSQL migration SQL...
[verify]   PASS: Additive migration SQL is strictly non-destructive & schema-complete.
[verify] 3/3 Verifying read-only connection & endpoints against cloud_sql_production_database...
[verify]   PASS: Live production health & Schema v5 verified (read-only): {"database":"cloud_sql_production_database","storageDriver":"postgres","schemaVerified":true,"schemaVersion":5,"stats":{"regionsCount":6,"levelsCount":24,"questionsCount":120,"dailyTipsCount":8,"usersCount":1}}
[verify] ALL PRODUCTION PERSISTENCE CHECKS PASSED.
```
Exit code: `0`

---

## 6. Frontend & Bundle Build (`npm run build`)
```text
> react-example@0.0.0 build
> vite build

vite v8.3.8 building client environment for production...
transforming...
✓ 2082 modules transformed.
✓ built in 1.15s
```
Exit code: `0`
(Note: Android Kotlin/Compose files live in `codeland-android-review-package.zip` and were verified statically against backend DTOs; this Node/Vite container does not bundle Android SDK/Gradle.)


---

## Independent Review Corrections (2026-12-06)

The following corrections were applied to the extracted source after inspecting the uploaded Gemini package:

1. Corrected the Zarinpal customer redirect to the payment-page host (`https://www.zarinpal.com/pg/StartPay/{authority}` for live, sandbox payment host for sandbox). The REST request/verify URL remains separate.
2. Restricted server-side payment requests to exact provider HTTPS hosts (Zarinpal API/sandbox hosts or `gateway.zibal.ir`); arbitrary public HTTPS hosts, embedded credentials, custom ports, query strings and fragments are rejected. Added a negative SSRF-host test.
3. Persisted durable `initializing` orders before contacting the payment provider. If storing the provider authority fails after an accepted request, the existing order can be reconciled by a callback/webhook only after independent provider verification.
4. Made live payment finalization atomic: payment-order claim, entitlement update and final `verified` status commit in one PostgreSQL transaction. Entitlement persistence failure rolls back the status claim so a retry is possible.
5. Moved administrator-session revocation into PostgreSQL so all Cloud Run instances observe logout. Added migration `0002_admin_session_revocations.sql`, including the runtime role's SELECT/INSERT/UPDATE/DELETE grants and a startup privilege check.
6. Removed public temporary review-package downloads, moved the optional historical backend archive outside the Vite public tree behind administrator authentication, removed backend implementation source from the learning export, and added a build-time public artifact guard.
7. Improved rate-limit keys so changing login email addresses or payment order IDs cannot bypass the local limiter; added IP rate limiting for payment callbacks and webhooks.
8. Qualified Android Hilt Retrofit/OkHttp/API providers with `@Named("CodeLand")` to reduce collisions with other application-wide network bindings.

### Verification status for this independently corrected package

- TypeScript/TSX parser pass: **43 files, zero syntax diagnostics**. This confirms parse/syntax validity only; it is not a semantic TypeScript type-check.
- `node scripts/check-public-artifacts.mjs`: **PASS**.
- ZIP archives: final backend and Android archives passed `unzip -t`.
- The uploaded source archives contain no `node_modules`; dependency installation was unavailable/timed out in this review environment. Therefore `npm run lint`, `npm run build`, `npm run test:security` and `npm run test:auth` were **not freshly rerun after these independent edits**. Gemini's prior reported PASS results predate these corrections and must not be treated as fresh verification of this final package.
- The Android package lacks the full Gradle project, wrapper, `app/build.gradle.kts` and original app DI graph. No Gradle build or APK build is claimed.
- No production database migration, production data write, secret/environment change or Cloud Run deployment was performed.

### Remaining production gates

- Migration `0002_admin_session_revocations.sql` must be applied with explicit approval and a verified backup/change window before deploying this backend. The corrected runtime startup check requires the table and grants; the migration has **not** been run.
- Keep `CODELAND_GUEST_RECOVERY_POLICY=compatible` while the updated Android app migrates existing guests. Legacy guests not yet bound can still be recovered using the old stable `deviceId`; do not switch to `strict` until active users have bound recovery tokens and the updated APK is released. Preserve each installation's existing device ID during Android integration.
- The backend rate limiter uses a process-local JavaScript `Map`. It is per-instance and not a global Cloud Run limit. Configure an edge/WAF policy (e.g. Cloud Armor with a supported load balancer) or a distributed counter store before relying on global brute-force protection. No edge configuration is included.
- The webhook HMAC is an application-specific raw-body HMAC contract. Do not assume Zarinpal/Zibal send it natively; enable it only behind a trusted relay that signs requests using `PAYMENT_WEBHOOK_SECRET`. Provider redirects independently verify with the provider APIs.
- No real merchant transaction was performed. Keep `PAYMENT_GATEWAY_SANDBOX=true` and `IAP_SANDBOX=true` until merchant credentials, provider dashboard settings and sandbox round-trip tests have been confirmed.
- Android source must be merged into the complete Android project without duplicating existing Retrofit/Hilt bindings and must pass Gradle build/device tests. The new Keystore store does not automatically import the old encrypted bearer preference; bootstrap must use the existing stable device ID to resume the guest and bind a new recovery secret during the compatible migration period.

**Deployment decision: not approved yet.** See `DEPLOYMENT_PREREQUISITES.md` for the required order.
