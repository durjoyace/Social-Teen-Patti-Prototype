# AGENTS.md

## What this repo is

Social Teen Patti: an adults-only social Teen Patti prototype with server-authoritative private tables, referral rewards and Club Points. Purchases are disabled by default.

## Stack

- pnpm 9 monorepo (`packageManager` pnpm@9.15.0). Node 22.
- `packages/web`: React 19, Vite, Tailwind, Framer Motion.
- `packages/mobile`: Expo SDK 55, React Native, Expo Router.
- `server`: Express 5, Socket.io, Prisma, PostgreSQL.
- `packages/shared`: pure TypeScript rules, types, economy and i18n.

## Commands

- Install: `pnpm install --frozen-lockfile`
- Generate Prisma client: `pnpm generate`
- Dev: `pnpm dev:server`, `pnpm dev:web`, `pnpm dev:mobile`
- Test: `pnpm test` (the database integration test runs when `TEST_DATABASE_URL` is set)
- Lint: `pnpm lint`
- Typecheck: `pnpm typecheck`
- Build: `pnpm build`
- Full verify: `pnpm verify`
- Production audit: `pnpm audit:prod`

## Deploy

- Web: Vercel (`vercel.json`: `buildCommand` `pnpm build:web`, `outputDirectory` `packages/web/dist`). Trigger not defined in the repo; assumed to be Vercel's Git integration.
- Server: Railway (`server/railway.json`, Dockerfile at `server/Dockerfile`, pre-deploy `npm run db:deploy`, health check `/ready`). `server/deploy.sh` runs `railway up` by hand. Single replica by design.
- Per the Dec 25 audit, production runs `codex/impeccable-10`, not `main`. Check which commit Railway runs before any deploy.

## Rules

- Never push to the default branch (`main`). Open PRs; do not merge them.
- Secrets come from environment variables only. Never commit `.env` files.
- No production database changes (Prisma migrations included) without the owner.
- Read `docs/production-runbook.md` (and `docs/durable-tables-release.md` for migrations) before deploying or scaling.

## Known open issues

1. Production runs `codex/impeccable-10`, which CI never checked; open a PR, let CI run, merge, and deploy only from `main`.
2. `main` carries production advisories that the branch already fixes; merging resolves them.
3. The stale root `package-lock.json` beside `pnpm-lock.yaml` is absent on this branch; keep it deleted and check `main` for it.
