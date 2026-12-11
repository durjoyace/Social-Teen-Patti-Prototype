# Production Referral Wedge

## Product thesis

- Audience: adult Indian friend groups who already organize games in WhatsApp.
- Single job: move a friend from an invite to a shared private table in under 60 seconds.
- Growth loop: invite -> referred friend completes a legitimate multiplayer game -> both receive Club Points -> inviter progresses toward cosmetic rewards -> both invite again.
- Safety: Club Points are non-purchasable loyalty points and never a wager, prize, or cash-equivalent balance.

## Design direction

- Palette: Night Navy `#0B1221`, Card Green `#176B45`, Saffron `#F5A524`, Sindoor `#D94841`, Club Gold `#FFD66B`, Ivory `#FFF4D6`.
- Type: Playfair Display for one ceremonial headline, Poppins for controls/body, Hind for Indic scripts.
- Layout: a compact "invite hand" showing three seats—inviter, friend, and earned reward—above the sharing actions.
- Signature: the Club Points trail, a restrained gold thread that connects each activated friend to the next milestone like cards being dealt around a real table.
- Copy: plain, specific, and trust-forward; never describe virtual value with the rupee symbol.

## Checklist

- [x] Record baseline install, Prisma validation, typecheck, and build results.
- [x] Add production-safe environment validation and remove automatic demo payment success.
- [x] Add referral, activation, reward-ledger, and abuse-signal models to Prisma.
- [x] Add referral-code creation, attribution, status, share tracking, and activation APIs.
- [x] Award double-sided Club Points only after a qualifying multiplayer game.
- [x] Add velocity, self-referral, duplicate-device, and idempotency protections.
- [x] Add Club Points balance and referral state to authenticated user responses.
- [x] Add web referral hub and share sheet with WhatsApp/native/copy flows.
- [x] Capture referral parameters before authentication and attribute guest signup.
- [x] Add mobile deep-link attribution and native sharing entry point.
- [x] Add object-action analytics for the acquisition and activation funnel.
- [x] Add referral, economy, game-engine, API, and dependency-compatibility tests.
- [x] Add CI for migration, production audit, tests, typechecks, web build, and Android export.
- [x] Replace cash-like virtual-currency language in every shipped wedge and game surface.
- [x] Add privacy, referral terms, responsible-play, deployment, rollback, and incident runbooks.
- [x] Verify production builds, tests, responsive UX, keyboard semantics, and reduced-motion support.

## Release gates

- [x] Invite link opens the correct app state and preserves referral plus room attribution across signup.
- [x] Reward issuance is transactional and idempotent.
- [x] No reward is issued for install/signup alone.
- [x] No demo payment path can credit value in production.
- [x] No PII is emitted to analytics.
- [x] Production audit/build/typecheck/test/mobile-export gates are automated.
- [x] Fresh-clone deployment instructions are reproducible.

# Battle Green Consulting Go-Live Setup

## Account and ownership inventory

- [x] Confirm which production accounts already exist and which identity owns them.
- [x] Confirm that Battle Green Consulting has a D-U-N-S number without storing it in the repository.
- [ ] Record the Battle Green Consulting legal details required by registrars and app stores.
- [ ] Select a primary product domain; no purchase is currently authorized.
- [ ] Use company-controlled aliases for owner, support, privacy, security, and billing access.

## Production services

- [ ] Configure production web hosting and the single-replica backend.
- [ ] Configure managed PostgreSQL, automated backups, and a restore test.
- [ ] Configure error tracking, product analytics, uptime monitoring, and launch alerts.
- [ ] Configure Expo/EAS, Apple Developer, and Google Play Console ownership where available.
- [ ] Connect verified production secrets without committing credentials.

## Deployment and verification

- [ ] Deploy an invite-only pilot environment under the selected domain.
- [ ] Run database migrations, health/readiness checks, and referral smoke tests.
- [ ] Verify Android and iOS deep links on physical devices.
- [ ] Confirm support, privacy, grievance, and incident-response contacts are operational.
- [ ] Record the legal and store-review gates that remain outside engineering control.

# Production Backend and Store Readiness

- [x] Ship a minimal production container and Railway migration/readiness configuration.
- [x] Add privacy-safe Sentry instrumentation to the API and web client.
- [x] Replace the inert web analytics shim with an explicit, consent-respecting Mixpanel integration.
- [x] Add authenticated account deletion/anonymization across API, web, and mobile.
- [x] Add repeatable production health, auth, WebSocket, referral, and cleanup smoke checks.
- [x] Add EAS build profiles and fail-closed mobile release environment validation.
- [x] Extend CI to validate the production container and mobile release configuration.
- [x] Run the complete verification suite, review the production diff, and open a merge-ready PR.
- [ ] Configure Railway/PostgreSQL/Sentry/Mixpanel/Expo only after the required account or billing confirmations.

## December 11 product review
- [x] Trace entry, lobby and play flows and reproduce issues.
- [x] Improve first impressions and shorten the path to a table with local guided practice.
- [x] Repair table and review-state behavior.
- [x] Build and exercise desktop and mobile layouts.

Web verification on December 11
- TypeScript and Vite production build passed. Mixpanel still exceeds the 400 kB chunk warning threshold.
- Five shared tests passed. Local Chrome at 390×844 and 1440×900 exercised invite display, age controls, two practice hands, replay, pack and opening sign-in.
- Local motion review fixtures exercised raise confirmation, nine seats, next-hand controls, individual and split payouts, and unchanged browser storage. Reproduce via /motion-review.html?scene=revealed&players=9 and /motion-review.html?scene=winner&split=1 on the dev server.
- Live multiplayer, production deployment and native clients were outside this verification pass.

## Social play and retention
- [x] Audit data, identity, deployment and multiplayer paths.
- [x] Implement shared private groups and recurring game nights.
- [x] Add verified progression, personalization and retention measurement.
- [x] Exercise real clients through join, play, reconnect and replay.
- [x] Verify release status and record limits.

Release b175029 on December 11
- Railway readiness returned b175029. Vercel deployment dpl_EMqyLkz1kknM4i1iV6NXAPo3v9mQ matched the same Git SHA for the public site and protected team alias.
- Two independent production Chrome sessions at 1440×900 and 390×844 created and joined a circle, verified the weekly schedule and calendar recurrence, reloaded a felt choice, shared a table, played twice and recorded two hands on one UTC day. Both temporary guest deletions returned HTTP 200.
- A separate live two-guest test verified reconnect, private reveals, duplicate commands, replay, referral attribution and chip conservation. Both accounts were anonymized.
- Local checks passed with 25 server tests, server and web TypeScript, production builds and the cohort query against synthetic fixtures. The web build still warns about main and analytics chunk sizes.
- Production retention rates and sustained capacity are unmeasured. Calendar events are static imports. Hosts open tables manually. No native app deployment.

## Reminders, mobile release and capacity
- [x] Inspect scheduling, native distribution settings and multiplayer constraints.
- [x] Implement opt-in reminders and validate rescheduling and cancellation.
- [x] Prepare iOS and Android production bundles and identify signing requirements.
- [x] Run isolated multiplayer load tests, address bottlenecks and report limits.
- [x] Verify release artifacts and deployment status.

### December 11 verification
- Deployed d0cceac to Vercel and Railway. Public readiness returned that version. Live desktop and mobile-browser guests joined a circle, played two hands and verified progress. Both guest deletions returned 200. Separate production smoke passed reconnect, replay, balances, referral and cleanup.
- Production worker registration, reminder status, synthetic token registration, cancellation and calendar alarm passed. Scheduled dispatch used a fake transport in tests. Physical push delivery remains unverified.
- Both native projects generated. Production Hermes exports and all 20 Expo Doctor checks passed. EAS belongs to durjoyace1. Store release remains held for signing, physical device testing, push credentials, link association and the mobile-only audit (4 high and 12 moderate findings). Web and server dependency gates passed.
- See docs/multiplayer-load-d0cceac.json for five isolated bursts. Across 840 hands, 6,160 commands completed with no failures or turn timeouts. At 160 clients, action p95 varied from 1.23 to 6.57 seconds. The first series shared the host with a memory-intensive dependency audit. Earlier code also experienced 15 table setup failures at 40 simultaneous tables. Local results do not establish production capacity.

## Store readiness and independent multiplayer
- [x] Resolve mobile advisories and verify exports, native generation and signing prerequisites.
- [x] Isolate table command queues and test ordering, membership, settlement and recovery.
- [x] Verify staging isolation, exercise concurrent multiplayer and record latency and integrity.
- [x] Record release evidence, limitations and store submission status.

### Staging and store checks
- The Railway staging job completed 2,580 hands across six bursts with 17,200 successful commands and no turn timeouts. At 100 tables action p95 was 425–486 ms. The staging job exited and stopped its disposable database. Production remains on the earlier coordinator.
- Direct user row locks and ordered command queues resolved the transaction conflicts observed in the first local 10-table run. The local 80-table repeat settled 240 hands with 386 ms action p95.
- The complete production dependency audit reported no known vulnerabilities. Both native exports, native prebuild, all 20 Expo Doctor checks and three dependency compatibility tests passed.
- EAS showed no builds or signing credentials. Confirm store records before creating any keys. See docs/store-release.md for publisher verification, policy review, signing, device tests and submission steps. No store upload or enrollment occurred.

## Battle Green publisher enrollment
- [x] Verify store requirements and locate company evidence without copying private identifiers.
- [x] Prepare both enrollment workflows and a reusable company website draft if needed.
- [x] Check links, privacy boundaries and outstanding owner actions.

Prepared offline enrollment guide and website draft. Public app and policy links returned HTTP 200. No store registrations, purchases, DNS changes or website publication.
