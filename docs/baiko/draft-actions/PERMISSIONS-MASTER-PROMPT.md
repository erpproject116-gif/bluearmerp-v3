# PERMISSIONS MASTER PROMPT — erp-create-permission-checks (paste into Cursor, in D:\PROJECTS\bluearmerp-v3)

John decided (17 Dec 2026, 12:22 PM Asia/Manila): fix the missing **server-side write-permission checks** as a separate change that runs **first**, before Baiko draft actions Phase A.

Read first: `docs/baiko/draft-actions/PERMISSIONS-INVENTORY.md`, `openspec/changes/erp-create-permission-checks/` (proposal, design, tasks, spec).

## Goal
Every create/edit/status/delete route in PERMISSIONS-INVENTORY.md checks the user's write permission on the server. A read-only user gets 403. Users who already have write see no change. Branch is checked where the document has a location and the company uses branch isolation.

## Hard rules
1. Work on a new local branch `fix/erp-create-permission-checks` from `fix/baiko-gap-fixes-step1` (or from `main` if John says so). Note: John's working tree had uncommitted Baiko UI changes on 17 Dec 12:23 PM — don't touch, stage or discard them.
2. Only add checks. Don't change handler logic, responses for allowed users, or the web UI.
3. Use existing permission codes only. "?" codes: confirm in P0. If a code doesn't exist, STOP and ask. No migration without asking John.
4. Before switching on each wave, write the "who loses access" report (read-only queries; no secrets, no passwords). John grants roles first.
5. NAV LOCK untouched: sidebar, top header, top navbars, `web/src/shell/**`, `web/src/App.tsx`, `web/src/routes/**`, global styles/theme tokens outside `<main>`, PWA manifest in `web/vite.config.ts` and `web/index.html`.
6. No copying from Odoo/ERPNext/IDURAR/Akaunting. No secrets printed. OpenSpec workflow.
7. No commit, push or merge without John's explicit OK per commit. Forward commits only.
8. Plain-English reports after each step.

## Steps
- **P0 (read-only):** confirm every inventory row; fill "?" codes; "who loses access" report for Wave 1; check import/offline paths. → **STOP P0**
- **P1 Wave 1:** quotation, sales order, sales invoice, purchase order, purchase request, supplier invoice: route checks (`r.With(auth.RequirePermission(code, auth.AccessWrite))`), branch checks, tests (read-only → 403 on each route, no access → 403, write → unchanged, owner → allowed, branch, cross-company, guard test that every write route has a check), QA gate. → **STOP P1** (John's OK per commit)
- **P2 Wave 2:** inventory, customers/suppliers/items, delivery/receiving actions. Report → checks → tests → QA gate. → **STOP P2**
- **P3 Wave 3:** setup data, accounting setup, CRM. Report → checks → tests → QA gate. → **STOP P3**, then start baiko-draft-actions Step 0.

## Report format
```text
Step: <id>
What changed: <plain words>
Routes protected: <count> (list)
Who would lose access: <summary; full list attached>
Tests: <passed/failed>; NEW failures: <none | list>
Needs John: <the STOP question>
```
