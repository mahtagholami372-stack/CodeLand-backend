# CodeLand Deployment Prerequisites (Do Not Skip)

This package is a reviewed source candidate only. It has **not** been deployed and has not modified production PostgreSQL. Follow this order only after the owner approves a production change window.

## 1. Complete local verification first

1. Merge the Android source into the complete Android repository without replacing its existing device ID generation or duplicating Hilt/Retrofit bindings.
2. Add/confirm the dependencies described in `ANDROID_GRADLE_INTEGRATION.md`.
3. Run `./gradlew :app:assembleDebug` and `./gradlew :app:testDebugUnitTest` in the complete Android project.
4. From the complete backend project with dependencies installed, run `npm run lint`, `npm run build`, `npm run test:security`, `npm run test:auth`, and `npm run db:verify-prod`. Do not interpret Gemini's earlier test logs as fresh results for this independently corrected source.

## 2. Database migration gate

The new backend requires the additive migration `server/migrations/0002_admin_session_revocations.sql`. It creates `public.admin_session_revocations`, creates an expiry index, and grants the runtime role `ai_studio_app_user` SELECT/INSERT/UPDATE/DELETE access. The new runtime startup check intentionally refuses to start successfully until the table, columns, and privileges exist.

Before applying it: create/verify a Cloud SQL backup, confirm the exact database is `cloud_sql_production_database`, use the separate privileged migration account (never the application runtime role), and obtain explicit owner approval. The supplied command is dry-run by default:

```bash
npm run db:migrate:admin-sessions
```

The following command performs production DDL and must not be run without that explicit approval and backup/change window:

```bash
npm run db:migrate:admin-sessions -- --apply
```

No migration has been applied by this review.

## 3. Cloud Run environment configuration

Configure secrets through Secret Manager / Cloud Run secret references, not source files. At minimum, the production service needs:

- `CODELAND_TARGET_DB=cloud_sql_production_database`
- Existing Cloud SQL runtime values: `SQL_HOST`, `SQL_USER=ai_studio_app_user`, `SQL_PASSWORD`
- A generated high-entropy `CODELAND_ADMIN_API_KEY`
- A separate high-entropy `CODELAND_ADMIN_SESSION_SECRET` (recommended)
- `CODELAND_GUEST_RECOVERY_POLICY=compatible` during the Android migration window
- Correct `APP_URL` and `CORS_ALLOWED_ORIGINS` for the actual deployed browser origin(s)

Keep `IAP_SANDBOX=true` until Cafe Bazaar/Myket merchant credentials and verification have been tested. Keep `PAYMENT_GATEWAY_SANDBOX=true` until a real Zarinpal/Zibal merchant account, callback configuration and end-to-end sandbox transaction are validated. Do not set `PAYMENT_WEBHOOK_SECRET` unless a trusted relay actually signs webhook request bodies using the documented HMAC format.

Do not overwrite existing SQL/IAP/payment secrets with blank values.

## 4. Guest migration policy

While `CODELAND_GUEST_RECOVERY_POLICY=compatible`, legacy guest accounts that have not yet bound a recovery secret can still be recovered using the old stable `deviceId`. This is a documented migration bridge and remains a security weakness for those legacy accounts. Release the Keystore-enabled APK, preserve the current `deviceId`, confirm recovery tokens are bound for active guest accounts, then schedule a separate approved change to `strict`. Do not switch to strict before measuring the migration, or older APK users may lose their ability to resume guest sessions.

## 5. Rate-limiting boundary

The bundled rate limiter is process-local. It limits each Node.js instance independently and does not provide a global quota across Cloud Run instances. Before treating login/session/payment limits as production-wide protection, configure an edge/WAF rate policy or adopt shared distributed counters. No Cloud Armor/load-balancer configuration is included in this source package.

## 6. Deploy only to the existing service after approval

After all prerequisites above pass, deploy this source to the existing Cloud Run service and region. Do not create a replacement service or change the Android base URL. Keep the prior revision available for rollback.

Post-deploy smoke checks should include:

- `GET /api/v1/health` reports the expected database, schema v5 and readiness.
- `POST /api/v1/iap/verify` with `{}` and no Bearer token returns `401`, not `404`.
- Protected learner routes reject missing/invalid tokens and mismatched user IDs.
- Administrator routes reject learner Bearer tokens.
- Public curriculum, config reads and guest session creation still work.
- Sandbox payment tests never grant production entitlements.
- The two existing service URLs resolve to the same intended service.

**No production migration, environment-secret change, or Cloud Run deployment is authorized by inclusion of this document.**
