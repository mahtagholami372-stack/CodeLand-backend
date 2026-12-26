# CodeLand Payments API Documentation

The API documentation UI groups the payment gateway operations under a dedicated **Payments** section.

## Payment gateway endpoints

| Method | Path | Purpose | Access |
|---|---|---|---|
| POST | `/api/v1/payments/create` | Create a payment order and return the provider/sandbox checkout URL. | Learner Bearer token; submitted `userId` must match. |
| GET | `/api/v1/payments/sandbox-checkout` | Return sandbox checkout information. It does not grant entitlements. | Public test helper. |
| GET | `/api/v1/payments/callback` | Handle Zarinpal/Zibal browser redirect and run server-side verification. | Provider redirect; validated order/authority. |
| POST | `/api/v1/payments/webhook` | Handle signed provider notifications. | HMAC signature required; disabled unless configured. |
| GET | `/api/v1/payments/{orderId}` | Read the status of the authenticated learner's own order. | Learner Bearer token and ownership check. |
| POST | `/api/v1/payments/verify` | Verify a provider payment and grant entitlements for eligible live orders. | Learner Bearer token and ownership check. |

## Important distinction

- `POST /api/v1/payments/create` starts the online payment-gateway checkout flow (Zarinpal/Zibal or sandbox).
- `POST /api/v1/payments/verify` completes server-side verification of a gateway order.
- `POST /api/v1/iap/verify` is separate and verifies Cafe Bazaar/Myket in-app purchases.

The documentation sidebar is populated by `GET /api/v1/docs-meta`, which reads `API_ENDPOINT_DOCS` from `server/openapi.ts`. These entries become visible on the deployed docs page only after deploying the backend revision containing the updated `server/openapi.ts`.
