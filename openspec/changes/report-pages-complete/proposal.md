# Change: report-pages-complete

Complete three open report-UI items: OFF=classic, v1.3 pixel pass ON-only, scheduled exports + light builder.

## Why
"Enable New Report Pages" OFF must restore classic trust; remaining screens need v1.3 polish; scheduled exports are a stub; owners need a light builder without a full designer.

## Locked decisions (16 Dec 2026)
- D1: OpenSpec in-repo; `api/**` only after unlock 3A, limited to `api/internal/platform/reports/**` (+ tests).
- D2: Restore "Sales this year" on BI ON; keep "Sales this month".
- D3: Schedules v1 — creator-only; attach export (size-capped); cron → tick-schedules; email via `created_by_user_id` → `users.email`.
- D4: Builder under namespaced `builder` key in `bi_saved_views.filters`.
- D5: Classic vs check:ui — stop and ask; do not weaken the checker.

## Scope
Phases 0–2 web presentation under report allowlist. Phases 3A/3B backend after unlock.
