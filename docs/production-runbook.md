# Production runbook

## Release posture

The repository is configured for a single real-time server replica. Rooms recover from encrypted PostgreSQL snapshots, but coordination remains single-process. Read [the durable-table release guide](durable-tables-release.md) for required draining, backup, secret preservation and migration steps; do not overlap coordinators or enable horizontal scaling. Place an edge or platform rate limit in front of the in-process limiter before a high-volume campaign.

Purchases must remain disabled (`PURCHASES_ENABLED=false`, `VITE_PURCHASES_ENABLED=false`) until the responsible-play and legal gates are complete.

## Approved beta scope

The approved 9 August 2026 release scope is an invite-only web beta:

- Ship the Vercel web client and one Railway API/Socket.io replica.
- Keep purchases disabled and do not market the beta publicly.
- Do not submit iOS or Android builds to a store.
- Use `pnpm audit:web-beta` as the blocking runtime audit for this scope.
- Keep `pnpm audit:prod` visible as the broader web/server/mobile audit.

The full dependency audit is mandatory in CI. See the [native release checklist](store-release.md) for publisher, signing and policy prerequisites.

## Required configuration

Server production startup fails closed unless database/JWT/referral secrets are strong and `PUBLIC_APP_URL` is HTTPS. Configure:

- `DATABASE_URL`
- `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `REFERRAL_HASH_SECRET` as distinct random secrets
- `PUBLIC_APP_URL=https://social-teen-patti.vercel.app`
- `CORS_ORIGIN` as a comma-separated exact allowlist
- `TRUST_PROXY=1`, adjusted only to the known proxy topology
- `APP_VERSION` as the release SHA
- `SENTRY_DSN` and a reviewed `SENTRY_TRACES_SAMPLE_RATE` (default `0.05`)
- `PURCHASES_ENABLED=false`

Web needs HTTPS `VITE_API_URL` and `VITE_SOCKET_URL`, `VITE_SENTRY_DSN`, an explicit analytics choice plus `VITE_MIXPANEL_TOKEN`, and purchases disabled. Production clients refuse insecure or missing backend endpoints. EAS needs HTTPS `EXPO_PUBLIC_API_URL` (including `/api`) and `EXPO_PUBLIC_SOCKET_URL`; dynamic Expo configuration fails preview and production builds when either is absent or insecure.

## Web beta deploy

1. Take/verify a PostgreSQL backup and test restore evidence.
2. Run `pnpm install --frozen-lockfile`, `pnpm audit:web-beta`, and `pnpm verify` on Node 22.
3. Deploy from the repository root using `server/Dockerfile` and `server/railway.json`. Railway runs `npm run db:deploy` as a pre-deploy command; do not run multiple application replicas. Require HTTP 200 from `/health` and database-backed `/ready`, and verify the reported `APP_VERSION`.
4. Run the non-mutating gate: `SMOKE_BASE_URL=https://<backend> SMOKE_WEB_URL=https://social-teen-patti.vercel.app pnpm smoke:production`.
5. Run the self-cleaning auth/referral/WebSocket gate by adding `SMOKE_MUTATING=true`. It creates two guests, attributes an invite, joins both to a private table, then anonymizes both accounts in `finally` cleanup.
6. Manually complete one multiplayer game, verify double-sided Club Points plus repeat-game idempotency, and redeem one cosmetic extra in the invite-only environment.
7. Configure the production backend endpoints in Vercel, deploy the web client, and test a complete HTTPS invite-link flow in two clean browser sessions.
8. Watch Sentry errors, readiness, socket disconnects, game settlement failures, referral reward failures/rejections, and p95 API latency for at least 30 minutes.

## Mobile release checks

Run the complete production audit and both device exports. Metro 0.83.8 removes the affected image-size path. Run `node --test scripts/mobile-compat.test.cjs` after any change to routing, SVG or file matching dependencies.

## Account deletion and retention

Authenticated users can delete their account from web or mobile settings. Registered accounts must re-enter their password and every user must type `DELETE`; the API rate-limits attempts, anonymizes the profile, scrubs authored chat/gift/table data, removes social relations and notifications, disconnects active sockets, and invalidates access/refresh tokens through the banned tombstone. Immutable gameplay, economy, payment, and referral ledgers retain only the pseudonymous internal user ID so financial integrity and abuse investigations remain possible. Document and approve the final retention period before public release.

## Service ownership gates

Railway PostgreSQL, Sentry, Mixpanel, Expo/EAS, Apple Developer, and Google Play must be owned by Battle Green Consulting or a company-controlled admin identity. Creating an account, selecting a paid plan, accepting platform terms, or granting roles requires the owner at the action point. Domain purchase remains explicitly unauthorized; the Vercel hostname is the release URL until that changes.

## Rollback

The referral migration is additive. Roll application deployments back first to the previous image; do not roll the schema backward while either version may be running. Disable campaign entry points and set purchases false. If reward correctness is uncertain, stop new game traffic or referral qualification, preserve ledgers, and reconcile with idempotency keys before any adjustment. Never edit Club Points balances without a corresponding `ADJUSTMENT` entry in the internal ledger.

## Incident playbooks

**API not ready:** stop routing new traffic, inspect database reachability/migration state, keep `/health` separate from `/ready`, and restore the last known-good backend.

**Duplicate or incorrect Club Points:** pause referral promotion, query the immutable ledger by idempotency key/referral, confirm whether balances and entitlements diverged, ship a reviewed reconciliation, and notify affected players.

**Payment concern:** purchases are off by default. If ever enabled, immediately set both server and web flags false, preserve `PaymentReceipt` and transaction records, reconcile with Razorpay, and follow the approved refund/notification procedure.

**Abuse spike:** reduce edge limits, pause the campaign, inspect aggregate risk flags without exporting raw/pseudonymous identifiers, and document every manual decision.

## Release gates

- CI database migration and integration test pass.
- Shared, server, web, and mobile typechecks pass.
- Server and web production builds plus Android Expo export pass.
- The blocking web/server beta runtime audit and Expo SDK compatibility check pass.
- Mobile store submission remains blocked until the full production dependency audit passes or a separately approved exception is recorded.
- No demo payment response can credit value.
- Reward creation is multiplayer-only, transactional, and idempotent.
- Analytics payload review finds no PII.
- Legal/privacy/referral terms have owner approval for the intended states and platforms.

## Dependency security

Expo's build graph still contains consumers of the callable `brace-expansion` 1.x API, while the current memory-bound implementation is 5.x. `packages/brace-expansion-compat` is a tested CommonJS adapter over patched 5.x and is applied through a narrow pnpm override. Do not remove or widen that override without rerunning `pnpm audit:prod`, `pnpm verify`, and the Android export gate.

### Game night release checks

- Keep VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY stable on Railway. The single server polls every minute for weekly games 25–30 minutes away in each circle's time zone. A database claim suppresses duplicates. Provider errors release the claim for retry within the window. A crash after claiming can lose a notification. Acceptance does not confirm device delivery.
- Reminders apply to all private circles for the current session. Test opting in, rescheduling, cancelling and signing out on each device. Imported calendar reminders remain static. The host opens the table.
- EAS project @durjoyace1/social-teen-patti uses the live API for preview and production. Supply GOOGLE_SERVICES_JSON as an EAS file variable, provision FCM v1 and Apple push credentials, and configure EXPO_PUSH_ACCESS_TOKEN on Railway if enhanced Expo push security is enabled.
- Verify signing and push on real devices, including cold-start taps. Publish domain association files only after verifying the signing team and Android certificate fingerprints. Run the preview build script in packages/mobile for each platform before production.

### Local capacity test

Use a disposable PostgreSQL database named tp_load_test on 127.0.0.1 with NODE_ENV=test. From server, run Prisma migrate deploy then `node --import tsx scripts/load.mjs 40 3 0` for 40 two-player tables, three hands and zero milliseconds between table starts. Use 150 for staggered arrivals. The test seeds sessions directly and retains synthetic ledger history. Start with a fresh database after an interrupted run. Never use a shared database.

The harness uses real Socket.IO WebSockets and local PostgreSQL. It checks hidden cards, settlement counts, chip conservation, progress, command acknowledgements and table cleanup. Actions include blind, see cards, chaal and pack. Timing excludes initial seating and final leave. Keep one authoritative server replica until room ownership and cross-replica routing exist. Repeat on dedicated staging with sustained arrivals, reconnects and production-like database latency before setting a public capacity target.

### Railway staging benchmark

The isolated `staging` environment runs `table-benchmark` as a one-shot job. The [six recorded runs](railway-staging-load.json) used one container for the Socket.IO server, clients and ephemeral PostgreSQL. Six hands per two-player table, no arrival staggering, and three repeats at 100 tables yielded 2,580 settled hands and 17,200 commands without failures or turn timeouts. At 200 clients the action p95 range was 425–486 ms and p99 was 476–657 ms. The container stopped after completion.

To repeat, assemble a temporary build context containing server/src, server/prisma, server/scripts/load.mjs, server/benchmark, both server npm manifests, packages/shared/package.json and packages/shared/src/rules. Copy server/benchmark/Dockerfile and server/benchmark/railway.json to its root. Deploy that context to the named staging service. Confirm all six LOAD_RESULT lines and the final completion marker. This measures short bursts with local sockets and direct test session setup. It excludes public ingress, production database network latency, long-lived traffic and replica failover.
