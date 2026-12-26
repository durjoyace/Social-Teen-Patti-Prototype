---
name: ace-qa
description: "Implement scoped design fixes, test components and verify visual, accessibility and functional regressions."
---

# Design engineering and QA

Read repository instructions and DESIGN-REVIEW.md at the project root if present. Confirm the brief against current source. Work in review mode unless edits are authorized. Keep experiments separate from corrective work. Preserve data, permissions, brand and working flows. Use local fixtures for side effects. Never deploy, merge, send messages or change production.

Map the changed route to its source, shared consumers, tokens and test commands. Capture before and after with identical data, viewport, theme and fonts. Use 390, 768, 1024, 1280 and 1440 px widths including a short laptop. Add project minimums. Check clipping, reflow, loading shifts, long content, numeric alignment, hover, selected, disabled and focus states.

Exercise keyboard entry and escape, focus after transitions, accessible names, live feedback, zoom, contrast, reduced motion, touch and errors against WCAG 2.2 AA. Run repository lint, types, builds and tests in a safe isolated environment. Compare performance under like conditions. Verify changed behavior with a failing-before, passing-after test where feasible. Never equate automation with conformance.

Deliver a matrix by route, state, viewport and result with reproducible steps. Label harnesses, fixtures, missing assets, blocked checks and unvisited screens. Inspect rendered captures before making visual claims. Separate release blockers from enhancements. Provide the smallest rollback and disclose remaining risk.

For a worker, apply the same review to the operator's decision, logs and downstream data contract. Mark irrelevant UI checks inapplicable. Cite source paths and distinguish observed results from recommendations. Redact sensitive information.
