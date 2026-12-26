# Private table feedback

Focused design review · 2026-12-26 · source snapshot 4dbaddac. Recheck these findings against the current branch before reuse.

## $ace-strategy

An invited adult needs to recognize whether the friend table joined or the invitation failed. Protect legible, immediate feedback.

## $ace-research

[Discord invite recovery](https://support.discord.com/hc/en-us/articles/360001556852-Invalid-Invite-Links) distinguishes expired invitations. [Zoom joining](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0065180) centers the link. Preserve a way back without assuming every failure is expiry.

## $ace-direction

Keep the dark table palette and semantic status icons. The notification should remain still when reduced motion is selected.

## $ace-journeys

packages/web/src/App.tsx reports link failures through the toast surface. In packages/web/src/components/Toast.tsx suppress layout motion, entrance and traveling exit for reduced motion.

## $ace-voice

Keep “Dismiss notification” and the existing distinction between joining and waiting for a deal. Investigate persistent recovery after the five-second error expires.

## $ace-discovery

Test a fictional expired link locally. Never expose table codes in previews or analytics. Keep adult eligibility and server-side checks unchanged.

## $ace-simplify

Reuse the current alert, status and dismiss controls. Keep default spring behavior when motion is allowed.

## $ace-qa

Mounted the web component with a motion-prop test double and synthetic store. Checked no entrance, layout disabled and dismiss handling with reduced motion. Actual Framer Motion transitions, native apps, authenticated joins and game state were not tested.

The isolated Chromium checks covered 390, 768, 1024, 1280 and 1440 px. They test behavior with partial dependencies. Full visual fidelity, accessibility conformance and end-to-end integration remain open.

## Proposed experiment

Measure correct join-state identification per simulated invitation. Reject if dismissibility or accessible feedback worsens. No conversion impact has been measured.

Use the eight named skills in .agents/skills for the next review. Reference observations are based on documentation or source excerpts, accessed December 26, 2026.
