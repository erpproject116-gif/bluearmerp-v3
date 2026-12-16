# Design: report-pages-complete

## Gate
`ReportPagesGate` binds `bindUiMode` and switches on `simpleReportsEnabled()`. Additive pages hide `.rpt-root` when OFF; rebuilt pages pass classic `fallback` from git history.

## Schedules (3A)
- Advance `next_run_at` by frequency (daily/weekly/monthly) at `schedule_time` Asia/Manila.
- Recipient: `report_schedules.created_by_user_id` → `users.email`.
- Attach CSV/Excel bytes from catalog `ExportPath` (size-capped); drain only `report.scheduled_export`.
- Cron: `POST /reports/jobs/tick-schedules` + job secret.

## Builder (3B)
Save `{ builder: { columns, groupBy, chart } }` inside `bi_saved_views.filters`; enforce catalog read permission on open.
