# Private circles and game nights

Use **My circles** in the web lobby. Create a circle and share its 16-character key privately. Only the host sees the key and can replace it. A member can leave. The host can disband the circle. Deleting the host account also disbands it. Save guest progress before changing devices.

The host sets a weekly local time. Calendar downloads repeat in that time zone for one hour each week. They are static imports. Reimport changes and remove canceled events manually. At game time the host opens a normal private table and selects **Share this table with circle**. Members can refresh or wait for the open panel to update. Unlisting stops publication. Anyone who already has the room code can still use it until the table closes.

## Measurement

Run `psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f server/scripts/retention.sql` with read-only access. A player enters a cohort on the first UTC date with a settled hand containing at least two human accounts. One daily row per account tracks volume and the social level. A repeated command cannot count a second settlement. The migration backfills existing settlements for non-banned users. Account deletion removes the player's activity rows.

For each cohort, divide accounts that played on the exact return day by eligible accounts. Day 1, 7 and 30 appear only after that whole UTC day closes. Missing rows are unobserved, not zero. Guest accounts count separately until upgraded in place. This measures accounts, not verified unique people. Internal test accounts must be cleaned up. The report excludes practice with bots alone and is not a measure of revenue, acquisition or startup valuation.

## Release checks

Apply Prisma migrations and verify the server before switching the web client. Run the repository smoke with two temporary guests and cleanup. Check a second browser can join a posted table, see the correct schedule and replay. The mobile native apps do not yet expose the circles panel.
