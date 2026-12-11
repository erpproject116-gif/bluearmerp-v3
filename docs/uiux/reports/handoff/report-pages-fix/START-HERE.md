# START HERE — report pages fix on your Windows PC (Cursor Agent mode)

Package in your repo: `docs/uiux/reports/handoff/report-pages-fix/`
Repo on your PC: `C:\Users\John Ranel\Documents\BluearmERP\bluearmerp-v3-github\bluearmerp-v3`

<!-- nav-keep-as-is -->
> **Do not modify sidebar/header/nav components.** The existing sidebar and header stay exactly as they are. Only the content inside `<main>` changes.

<!-- master-switch-default-off -->
> **One master switch "Enable Simple view", default OFF.** It is built in RP1 (not a separate step), in the Customize Home panel, saved per user on the server. OFF = today's screens.

## Run order
| # | Prompt file (paste its contents into Cursor) | What it does | Files it may change |
|---|---|---|---|
| 1 | `docs/uiux/reports/handoff/report-pages-fix/prompts/RP0.md` | Copies rules, guards and OpenSpec into the repo; checks latest code; creates the nav baseline and report baselines. **No UI change.** | new: `.cursor/rules/bluearm-report-pages.mdc`, `.cursor/rules/bluearm-uiux-simplify.mdc`, `web/scripts/check-nav-unchanged.mjs`, `web/scripts/check-report-scope.mjs`, `openspec/changes/report-pages-fix/`, `web/e2e/uiux/p02-nav-baseline.spec.ts` + snapshots, `web/e2e/uiux/reports/**`, `docs/uiux/reports/PREFLIGHT.md`; `web/package.json` only gets two scripts |
| 2 | `docs/uiux/reports/handoff/report-pages-fix/prompts/RP1.md` | Shared report parts in `web/src/shared/reports/bi/`, scoped CSS, the master switch (web) **and the master switch backend** (migration 354 + rollback, `api/internal/platform/uiprefs/`, one line in `api/cmd/server/main.go`) | ALLOWLIST §B (opt-in only), §C, §C2 (one line in `HomeCustomizePanel.tsx`), §C3 |
| 3 | `docs/uiux/reports/handoff/report-pages-fix/prompts/RP2.md` | Money statements and financial insights (10 screens) | §A rows with `prompt` = RP2 |
| 4 | `docs/uiux/reports/handoff/report-pages-fix/prompts/RP3.md` | Who owes / who we owe, books, status (22 screens) | §A rows with `prompt` = RP3 |
| 5 | `docs/uiux/reports/handoff/report-pages-fix/prompts/RP4.md` | Stock, sales, purchase, CRM, production, service (34 screens) | §A rows with `prompt` = RP4 |
| 6 | `docs/uiux/reports/handoff/report-pages-fix/prompts/RP5.md` | Hubs, HR & government, print status, saved views, dashboards (21 screens) + final verification | §A rows with `prompt` = RP5 |

Never touched in any step: ALLOWLIST §E (sidebar, header, `web/src/shell/**`, routes, theme, auth, permissions, everything under `api/**` except §C3).

**Branch:** one branch name, `uiux/report-pages-fix` (this is what every RP prompt says). **One PR per prompt.** After a PR is merged, make the branch fresh from updated `main` before the next prompt (end of Step 2 below).

## Step 1 — Get the latest code (PowerShell)
```powershell
cd "C:\Users\John Ranel\Documents\BluearmERP\bluearmerp-v3-github\bluearmerp-v3"
git status
git checkout main
git pull
```
If `git status` shows changes you did not mean to keep, stop and ask before continuing.

## Step 2 — Create the branch
```powershell
git checkout -b uiux/report-pages-fix
```
For the next prompt after a merge: `git checkout main`, `git pull`, `git branch -d uiux/report-pages-fix` (only deletes it if it is merged), `git checkout -b uiux/report-pages-fix`.

## Step 3 — Copy the package into the repo
Unzip the handoff in `Downloads`. It unpacks to a folder named `bluearmerp-uiux-cursor-handoff`. Replace `<unzipped folder>` with the folder it is in.
```powershell
New-Item -ItemType Directory -Force "docs\uiux\reports\handoff" | Out-Null
Copy-Item -Recurse -Force "C:\Users\John Ranel\Downloads\<unzipped folder>\bluearmerp-uiux-cursor-handoff\*" "docs\uiux\reports\handoff\"
Test-Path "docs\uiux\reports\handoff\report-pages-fix\prompts\RP0.md"
Get-ChildItem "docs\uiux\reports\handoff\report-pages-fix"
```
`Test-Path` must print `True`. You should see `docs/uiux/reports/handoff/report-pages-fix/START-HERE.md`, `docs/uiux/reports/handoff/report-pages-fix/README.md`, `docs/uiux/reports/handoff/report-pages-fix/ALLOWLIST.md`, `docs/uiux/reports/handoff/report-pages-fix/allowlist.json`, `docs/uiux/reports/handoff/report-pages-fix/MASTER-SWITCH.md`, `docs/uiux/reports/handoff/report-pages-fix/check-nav-unchanged.mjs`, `docs/uiux/reports/handoff/report-pages-fix/check-report-scope.mjs`, `docs/uiux/reports/handoff/report-pages-fix/prompts/`, `docs/uiux/reports/handoff/report-pages-fix/reference/`, `docs/uiux/reports/handoff/report-pages-fix/rules/`, `docs/uiux/reports/handoff/report-pages-fix/openspec/`.

## Step 4 — Start the local app (two PowerShell windows)
These are the commands from the repo's root `README.md` ("Quick start (local)", steps 5–6) and `web/e2e/README.md` ("Authenticated e2e needs both").

Window 1 — API (port 8080):
```powershell
cd "C:\Users\John Ranel\Documents\BluearmERP\bluearmerp-v3-github\bluearmerp-v3\api"
go run ./cmd/server
```
Window 2 — Web (port 5173):
```powershell
cd "C:\Users\John Ranel\Documents\BluearmERP\bluearmerp-v3-github\bluearmerp-v3\web"
npm install
npm run dev
```
Check `http://localhost:5173/signin` and choose **Try free demo**. The demo/test user must be linked to tenant DEMO000 (`scripts/link-demo-auth-user.sql`, `web/e2e/README.md`); if `/app/*` says "Account not provisioned yet", that link is missing.
For Playwright, `web/.env.local` needs the demo credentials (`E2E_DEMO_PASSWORD` or `DEMO_USER_PASSWORD`, see `web/e2e/helpers/demoSignIn.ts`). Do not paste the password into Cursor or into any file that gets committed.
From RP1 on, the migration `api/migrations/354_user_simple_view_enabled.sql` must be applied to your **local** database only (migrate tool: `cd api && go run ./cmd/migrate`).

Run tests **only** against the local dev server and the demo/test user. Never against production, never with real customer data.

## Step 5 — Run a prompt in Cursor
1. Open the repo folder in Cursor.
2. Open Cursor **Agent** mode.
3. Open the prompt file for this step (for example `docs\uiux\reports\handoff\report-pages-fix\prompts\RP0.md`), select all, copy.
4. Paste it into the Agent chat and send.
5. When it says it is done, check its report against the merge checklist below.

## Merge checklist (before merging each PR)
From `web\`:
```powershell
node scripts/check-nav-unchanged.mjs origin/main
node scripts/check-report-scope.mjs ../docs/uiux/reports/handoff/report-pages-fix/allowlist.json origin/main
npx tsc -b
npm run test:unit
npx playwright test e2e/uiux/p02-nav-baseline.spec.ts
npx playwright test e2e/uiux/reports
```
From `api\` (RP1 on):
```powershell
go test ./internal/platform/uiprefs/...
```
Also check by eye, signed in as the demo user, with **"Enable Simple view" OFF**: every changed report looks exactly like today's (compare with `web/e2e/uiux/reports/before/`). Sidebar and header look exactly as before.
RP1 backend: a new user has the switch OFF; turning it ON on one browser shows ON after signing in on another; you cannot read or change another user's setting. (Full list: `docs/uiux/reports/handoff/report-pages-fix/ACCEPTANCE-AND-RED-TEAM.md`, B1–B8.)

## If a check fails
- **`check:nav` fails:** a sidebar/header/nav file changed. Tell Cursor: "Revert every change under the nav-protected paths listed by check-nav-unchanged; keep only the report content changes." Do not update the nav baseline.
- **`check:report-scope` fails:** a file outside the allowlist changed, or `api/cmd/server/main.go` has more than the one uiprefs line. Tell Cursor to revert the listed files. Do not widen the allowlist without your OK.
- **Playwright nav baseline differs:** do **not** run `--update-snapshots`. Ask Cursor why; if it cannot explain, stop and review.
- **Report looks different with the switch OFF:** OFF must equal today. Tell Cursor to fix it so the old layout is what OFF shows.
- **Build / unit test fails, or anything unclear:** let Cursor fix only the files it is allowed to change. If it needs a protected file, it must write the reason in `docs/uiux/reports/BLOCKERS.md` and stop.
