# Baiko agent v2 — Preflight (P0)

**Branch:** `feat/baiko-agent-v2-p0` from `origin/main` @ `81c09dc7`  
**Handoff baseline:** `880b6731` (package). **Live main has moved** (e.g. migrations through **357**).  
**Date:** 16 Dec 2026 (Asia/Manila)

## Decisions (treated as confirmed by John's "proceed with the implementation")

| # | Decision | Confirmed default |
|---|---|---|
| 1 | Masking | Mask **contacts** (phones, emails, TINs, bank); names stay; optional mask-all-names |
| 2 | Retention | **180 days** chats/runs; approve/deny **audits kept** (not deleted with chats) |
| 3 | OpenAI-compat | **Off by default** |
| 4 | Admin UI | Tabs inside Help feedback page content (NAV LOCK) |
| 5 | Voice | Decided — VOICE-PLAN; after core agent |
| 6 | PWA start | Keep `/app/production` |
| 7 | Commercial lock | Ask/read OK; **cannot approve** drafts |
| 8 | Backend + migrations | **In scope** |

## Open checks

| Check | Status |
|---|---|
| Production `DASHSCOPE_BASE_URL` Singapore workspace | **Unknown** — code/docs default includes intl; runbook prefers `https://{workspace-id}.ap-southeast-1.maas.aliyuncs.com/compatible-mode/v1`. Confirm in staging/prod env (do not print secrets). |
| Alibaba data terms | Still unchecked (Blocker B2 for privacy-notice copy in P3) |
| Tool calling spike | Still unchecked (Blocker B3 before P1 model choice) |
| Phone screenshot of today's Baiko | Still unchecked (before P4) |

## Migration numbers

Next free: **358**, **359**, … (357 is latest on this branch tip).

## Commercial gate (Observed)

`api/internal/platform/middleware/commercial.go` exempts `/copilot` from write blocking. P0 must refuse **approve** when `day1commercial.WriteBlocked` is true while leaving Ask/tools available.

## Audit retention (Blocker B1 note)

No numeric “finance audit retention days” found in handoff. P0 retention job **deletes** `copilot_messages`, `copilot_runs` (+steps), expired/decided drafts per `copilot_settings.retention_days`; **does not delete** `copilot_action_audits`.

## FILE-MAP path check

All listed backend/frontend paths from the handoff FILE-MAP exist on current main (spot-checked). Package copied to `docs/uiux/baiko/handoff/baiko-agent-v2/` and `openspec/changes/baiko-agent-v2/`.

## Baseline tests (Observed this session)

```
ok  github.com/bluearm/bluearm-erp-v3/api/internal/modules/copilot
ok  github.com/bluearm/bluearm-erp-v3/api/internal/modules/helpassistant
ok  github.com/bluearm/bluearm-erp-v3/api/internal/platform/auth/datascope
check-nav-unchanged: OK
```

Migrations **358** / **359** are written but **not applied** in this session (no migrate run without John's OK for DB).

## STOP P0 status

Core safety foundations are on branch `feat/baiko-agent-v2-p0`. Remaining before claiming full STOP P0: 0.8 branch id re-check on approve, 0.12 wire fencing into compose prompts, 0.17/0.17a budgets, DB integration tests, apply migrations on staging.
