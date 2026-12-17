# Proposal — baiko-staging-fixes

## Why
The overnight build on `fix/baiko-gap-fixes-step1` added most of the Baiko gap fixes. A read-only review (17 Dec 2026) found the following:
- Locked navigation changed without approval: X3 in `web/src/shell/FloorBottomNav.tsx`, X2 in `web/vite.config.ts`. Shared file changed: X1 in `FloatingActionDock.tsx`.
- The ₱500 monthly cap misses voice and the help/compose path, and uses ₱58/USD instead of about ₱64.05.
- An admin can set a limit to 0, which removes the limit.
- The uncommitted privacy gate can block Baiko for everyone.
- Smaller gaps: a stale permission window, older tools with no branch check, runs written only for ops answers, a broken voice usage query, fake eval scores, an alert that nobody receives, a voice length that trusts the browser, a placeholder safety test, and a still-failing O2 test.
- No staging measurement exists, and there is no easy way to fill the worksheets.

## What changes
1. Revert X2 and X3; redo the X1 label (with John's screenshot OK); correct the PREFLIGHT claims; fix the O2 test; check:nav also watches `web/vite.config.ts` and `web/index.html`.
2. Fix the money, privacy and safety blockers listed in PLAN.md Step 2.
3. Add real safety tests.
4. Add a read-only export script that fills the P4.1 and D10 tables from existing tables. No new table or migration.
5. QA gate, staging measurement, and John's sign-off before any PR to main.

## Out of scope
New Baiko features, nav or shell changes (other than the two reverts), changing the D5 numbers, and final D11 wording.

## Impact
API: `api/internal/modules/copilot/**`, `api/internal/modules/helpassistant/**`, `api/internal/modules/cms/generate.go`, a new small shared budget package (`api/internal/platform/aibudget`), new `api/cmd/baiko-eval-export`.
Web: `web/src/modules/help-assistant/**`, `web/src/shared/FloatingActionDock.tsx` (X1, with OK), `web/src/shared/requestWaste.guard.test.ts`, `web/scripts/check-nav-unchanged.mjs`, `web/e2e/baiko-safety.spec.ts`. Reverts touch `web/vite.config.ts` and `web/src/shell/FloorBottomNav.tsx` back to `4c550401`.
DB: no new migration expected. If one is truly needed, stop and ask John first.
