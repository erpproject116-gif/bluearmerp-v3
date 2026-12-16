# Scheduled report exports (Phase 3A)

## Cron
Call once per hour (or more often):

```
POST /api/v1/reports/jobs/tick-schedules
Header: X-Reports-Job-Secret: <REPORTS_JOB_SECRET or CRM_JOB_SECRET>
```

## Behaviour
- Creator-only schedules (`created_by_user_id`).
- Email goes to that user’s `users.email` with a CSV attachment (filter snapshot + report link).
- Files over 5 MiB are not attached; the email tells the user to export in-app.
- `next_run_at` advances by daily / weekly / monthly at `schedule_time` (Asia/Manila).
- Outbox drain only processes `report.scheduled_export`.

## CRUD
Authenticated: `GET/POST/PATCH/DELETE /api/v1/reports/schedules`.
