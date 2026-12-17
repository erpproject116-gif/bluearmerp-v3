# Spec — baiko-nav

## Requirement: NAV LOCK holds
`npm run check:nav -- --base 880b6731` SHALL pass. Protected: `web/src/shell/**`, `web/src/App.tsx`, `web/src/routes/**`, global styles/theme files, `web/vite.config.ts`, `web/index.html` (new), and the existing shared auth/branding files.
- Scenario: X2 and X3 reverted → no protected file differs from `880b6731` (apart from changes already on main).
- Scenario: a scratch edit to `web/index.html` makes the check fail.
