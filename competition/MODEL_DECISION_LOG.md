# Model and Engineering Decision Log

Model identity and reasoning-effort controls are not exposed in the available session metadata; none are claimed.

## 2026-12-15 — Keep fresh target and reference audit distinct
- Problem: user says target is new and contains only the master prompt, while the prompt asks to inspect an existing target and a separate reference repository.
- Approaches: audit nonexistent target code; skip all repository inspection; inspect target contents and separately attempt reference retrieval.
- Chosen: inspect target, confirm no app code, and separately retrieve the reference before documenting findings.
- Why: follows the user's clarification and avoids fabricating reference findings.
- Trade-offs: external access was initially blocked; approval later enabled the read-only audit.
- Verification: target listing confirmed no source; reference cloned read-only and inspected at recorded commit.
- Follow-up: revisit behavior with browser only when needed.

## 2026-12-15 — Map the 17 phases accurately
- Problem: count the source-defined development phases.
- Approaches: treat phases 1–16 as all phases; inspect for an initial Phase 0.
- Chosen: preserve Phase 0 plus Phases 1–16 (17 total).
- Why: exact phase headings in the supplied prompt include Phase 0.
- Trade-offs: none; roadmap numbering begins at zero as in the source.
- Verification: phase headings searched in the complete prompt.
- Follow-up: continue Phase 0 and Phase 1; do not mark either complete prematurely.

## 2026-12-15 — Borrow reference hierarchy, preserve approved palette
- Problem: reference page uses orange tokens that conflict with the approved MECHNOW palette.
- Approaches: clone reference styling; ignore its hierarchy; reuse observed information architecture with navy/teal tokens.
- Chosen: service-focused hero/search, service tiles, steps, trust benefits and mechanic CTA in navy/teal.
- Why: keeps the approved brand while applying observed reference UX patterns.
- Trade-offs: visual details still need browser comparison at mobile and desktop sizes.
- Verification: source files inspected; local build and HTTP smoke check passed.
- Follow-up: refine after visual browser review.
