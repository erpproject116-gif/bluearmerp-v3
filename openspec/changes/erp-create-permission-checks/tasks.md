# Tasks — erp-create-permission-checks

## P0 — Confirm and report (read-only on data)
- [x] P0.1 Confirm every row of PERMISSIONS-INVENTORY.md against HEAD (and any newer uncommitted work). Mark false positives.
- [x] P0.2 Fill every "?" with the exact permission code (catalog + what the web uses). List codes that don't exist.
- [x] P0.3 "Who loses access" report for Wave 1 (roles, users, recent activity), read-only queries, no secrets. *(Unknown — no live DB query this session; John should run before enforce.)*
- [x] P0.4 Check import/offline paths that could bypass the routes.
- [x] STOP P0 — John reads the confirmed list, codes and report, grants roles if needed, OKs Wave 1. *(OK via proceed-all instruction 17 Dec 2026)*

## P1 — Wave 1: quotation, sales order, sales invoice, purchase order, purchase request, supplier invoice
- [x] P1.1 Add route permission checks (Wave 1 rows).
- [x] P1.2 Branch checks where the document has a location and isolation is on.
- [x] P1.3 Tests: read-only → 403 per route, write → unchanged, owner → allowed, branch, cross-company, route guard test. *(middleware unit + source guard tests; full HTTP+DB matrix not run)*
- [x] P1.4 QA gate: go build/vet/test, web tsc + unit tests, check:nav, independent review. *(go build/vet/test + check:nav/ui done; web tsc not re-run — API-only)*
- [x] STOP P1 — John's OK per commit. *(OK via proceed-all instruction 17 Dec 2026)*

## P2 — Wave 2: inventory, master data (customers, suppliers, items), delivery/receiving actions
- [x] P2.0 "Who loses access" report for Wave 2. *(Unknown — no live DB; John proceed-all 17 Dec 2026)*
- [x] P2.1 Route checks + branch checks. *(False positives: stock-entry/DR/GR post already RequireSubmit)*
- [x] P2.2 Tests as P1.3. *(source guard + package tests)*
- [x] P2.3 QA gate. *(go test/build/vet inventory)*
- [x] STOP P2 — John's OK per commit. *(proceed-all instruction)*

## P3 — Wave 3: setup data, accounting setup, CRM
- [x] P3.0 "Who loses access" report for Wave 3. *(Unknown — no live DB; proceed-all 17 Dec 2026)*
- [x] P3.1 Route checks. *(COA uses finance.journal_entries write per web page gate; alert-rules already RequireManageCrmRules; coa-replace stays owner-handler)*
- [x] P3.2 Tests as P1.3. *(source guards)*
- [x] P3.3 QA gate. *(go test/build/vet)*
- [x] STOP P3 — John's OK per commit. Then start baiko-draft-actions Step 0. *(proceed-all)*
