# CodeLand Independent Review & Fix Report

Date: 2026-12-06

## Scope

Reviewed the two uploaded archives: the Gemini backend/React review package and the Android Keystore/recovery review package. Changes were made only to extracted working copies in this review environment. No access to the user's local filesystem or source files omitted from the archives was assumed.

## Backend corrections made

1. Corrected the Zarinpal browser redirect to the payment-page host (`www.zarinpal.com/pg/StartPay/{authority}` for live, sandbox host for sandbox). The REST request/verify URL remains separate.
2. Restricted outbound PSP API URLs to exact provider HTTPS hosts: Zarinpal API/sandbox hosts or `gateway.zibal.ir`; arbitrary custom hosts, credentials, query strings, fragments and non-standard ports are rejected to reduce SSRF risk.
3. Persisted a durable `initializing` payment order before calling the PSP. If provider initialization succeeds but storing its authority fails, the same order remains recoverable through a callback/webhook that independently verifies the authority with the provider.
4. Made live payment finalization atomic: payment-order claim, user entitlement update and final `verified` status commit in one PostgreSQL transaction. If entitlement persistence fails, the transaction rolls back and the order is retryable.
5. Moved administrator-session revocation from process-local memory to a shared PostgreSQL table so Cloud Run instances observe logout revocations.
6. Added additive migration `0002_admin_session_revocations.sql`, including SELECT/INSERT/UPDATE/DELETE grants for runtime role `ai_studio_app_user`, plus a runtime privilege/readiness check and migration audit.
7. Removed temporary public review ZIP endpoints, protected the optional historical backend archive, moved it outside the Vite public tree, and ensured the public learning export contains curriculum/docs only—not backend implementation source.
8. Added/updated the build-time public artifact guard to reject `.env`, private source/review ZIPs, database dumps, SQL backups and key/credential artifacts under `public/` (only the explicitly approved Android UI starter archive is allowlisted).
9. Added a negative security test for arbitrary public HTTPS gateway host configuration.
10. Corrected login and payment-verify rate-limit keys so callers cannot bypass limits by varying emails/order IDs; added per-instance IP limits to callback and webhook routes. Updated endpoint/audit documentation with deployment gates, provider callback boundaries, Android migration requirements and the per-instance rate-limit limitation.

## Android corrections and limits

The Android archive contains Keystore-backed bearer/recovery token storage, API DTOs/service, guest migration flow and a Hilt Retrofit/OkHttp wiring module. I qualified the provided providers with `@Named("CodeLand")` to reduce collisions with other generic app network providers.

The archive is not the complete Android project: it does not include the root Gradle project, wrapper, `app/build.gradle.kts`, original application `RemoteSessionStore`, or complete DI graph. Consequently, I cannot compile an APK or guarantee there is no duplicate binding after merging. The Android integration notes now explicitly require preserving the exact existing installation `deviceId`; the new Keystore store does not import the old bearer-token encrypted preferences automatically, so the bootstrap process must use the same old device ID to resume the existing guest during the temporary compatible-recovery period and bind the new token.

## Remaining limitations / production gates

- `CODELAND_GUEST_RECOVERY_POLICY=compatible` deliberately still allows legacy, unbound guest accounts to resume using only their old `deviceId`. This is a temporary migration bridge, not fully secure recovery. Keep it until the updated Android app has bound recovery tokens for active accounts; move to `strict` only after measuring migration completion.
- The rate limiter in `server/rateLimit.ts` uses an in-process `Map`; it is per-instance and is not a shared Cloud Run-wide limit. Login now uses an IP-wide key (not email-specific only), payment verify uses caller IP + a hash of the bearer token (not a caller-controlled order ID), and callbacks/webhooks also have per-instance IP limits. Configure an edge/WAF rate policy (e.g. Cloud Armor with a supported load balancer) or a distributed counter store before relying on global brute-force protection. No edge configuration is included.
- The payment webhook HMAC is an app-specific raw-body HMAC format. Do not assume Zarinpal/Zibal send this exact header natively; enable it only behind a trusted relay that signs payloads using `PAYMENT_WEBHOOK_SECRET`. Provider redirect callbacks independently verify with provider APIs.
- No real merchant checkout or settlement was performed. Keep `PAYMENT_GATEWAY_SANDBOX=true` and `IAP_SANDBOX=true` until each provider's merchant credentials and end-to-end sandbox/live verification have been separately tested.
- The database migration `0002_admin_session_revocations.sql` has not been applied. The corrected backend requires it and the runtime role grants before startup will report the schema ready. Applying it is a production DDL change and needs a backup/change window and explicit approval.
- No production DB write, migration, Cloud Run deployment, secret change or environment change was performed.

## Verification performed in this review environment

- TypeScript/TSX parser pass: **43 files, zero syntax diagnostics**. This verifies syntax only, not type correctness.
- Public-artifact guard: **PASS** (`node scripts/check-public-artifacts.mjs`).
- ZIP integrity: both final archives were re-tested using `unzip -t`.
- Dependencies were not available in the review workspace; a fresh semantic `npm run lint`, Vite production build, and runtime security test execution could not be completed after independent edits. Gemini's earlier reported test/build passes predate these independent changes and are not represented as a fresh pass here.
- Android Gradle/SDK and complete project files were not included; no Gradle/APK build is claimed.

## Deployment decision

**Not approved for immediate production deployment.** First merge/build the Android integration in the complete app, apply migration 0002 only after explicit approval and a backup, configure secrets carefully, add shared/edge rate limiting, and validate actual PSP merchant transactions. Then deploy to the existing Cloud Run service with rollback to the prior revision available. Follow `DEPLOYMENT_PREREQUISITES.md`.
