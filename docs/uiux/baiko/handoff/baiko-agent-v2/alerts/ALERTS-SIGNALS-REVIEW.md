# BluearmERP alerts, statuses and signals: how smart are they today?

- **Repo checked:** read-only clone \`/workspace/bluearmerp-ghl-gap/repo\`, commit \`880b6731b0a3e2968d13a0f3892b1d60b7575886\` (2026-12-15 09:25 PHT). The working tree was clean before and after, and nothing was changed or run against the repo.
- **Method:** code search and reading only. Nothing was run against a live system, so scheduling, mail delivery and push are judged from the code and the example crontab, not from production behaviour.
- **Question from the user:** "How smart is bluearmerp's alerts, status, and signals now?"
- **Context:** Baiko AI agent plan, \`/workspace/bluearmerp-uiux/baiko-agent-plan/PLAN.md\` Phase 3 (lines 123-132): morning briefing reusing \`platform/notify/daily_ops.go\` and push, plus read-only anomaly hints (unusual discounts, sudden stock drops, duplicate supplier invoices).

## Grading scale

| Grade | Meaning |
|---|---|
| **smart** | Works from the data, explains why, suggests a next step, respects who can see what, and reaches the user without being asked |
| **partial** | Computed from data and useful, but missing some of: explanation, suggested action, per-company tuning, permissions/branch scope, or delivery |
| **basic** | Fixed rules, counts or labels; little or no explanation or action |
| **missing** | Not found by code search (absence is based on search only) |

## Overall verdict (plain words)

BluearmERP already counts and flags a lot: overdue invoices, low stock, stuck orders, bookkeeping gaps and budget overruns. Its dashboards and Financial Insights also put some of that into plain words with a link to fix it. But almost everything is fixed rules and counts. It does not notice unusual changes compared with normal behaviour. Most alerts wait for someone to open the app, or for a once-a-day job. The owner emails are switched off by default. Alerts are not tailored to each user's branch or role, except for a few handoff and approval notices. So today it is **a solid rule-based monitor, not a smart or proactive assistant**. It is a good base for Baiko's morning briefing, because the counts and links already exist.

## Summary table

| # | Area | Grade | One-line evidence |
|---|---|---|---|
| A1 | CRM alert rules → in-app bell (low stock, overdue AR, quotes, warranty, reconciliation) | partial | 6 rule types computed daily from data, per-company on/off and lead days (\`crm/job_evaluator.go:122-157\`); rule alerts go to the whole company (\`user_id\` null) |
| A2 | Activity and handoff bell | partial | Real-time from audit events; handoffs go only to users with the right permission, customer and location scope (\`notify/activity_handoff.go:109-152\`) |
| A3 | Baiko \`smart_notifications\` tool | basic | Returns the latest 15 rows of \`crm_notifications\` plus an unread count; no ranking or reasoning (\`copilot/action_catalog.go:265-312\`) |
| A4 | Web push | basic | Only stock-transfer handoffs send push, to every subscription in the company; off unless VAPID keys are set (\`inventory/push_notify.go:15-26\`) |
| A5 | Owner email digests (hourly change digest, daily ops, weekly/monthly BI) | partial | Scheduled and computed from data with links, but owner-only and off by default since migration 294; daily ops uses UTC days |
| A6 | Approval notifications | partial | Email to users holding the approver permission, only when SMTP is set; in-app notice for stock-adjustment approvals; no branch scope found |
| A7 | Low stock / reorder | basic | Fixed per-item reorder level compared with on hand; no suggested reorder quantity or purchase draft found |
| A8 | Overdue receivables reminders | basic (internal only) | Internal alerts with balance and days past due; no reminder emails to customers found |
| A9 | Lot expiry / serial alerts | partial | Expired and expiring lots counted in stock reconciliation (default 7 days, URL override); no expiry alert rule or bell notification found |
| A10 | Scheduled reports | missing (stub) | Migration 077 is labelled "stub"; the handler builds a CSV path but writes no file and looks up a different table (\`reports/outbox.go:32,43\`); no cron entry |
| S1 | Document statuses and workflow | basic | Fixed progress states (unconfirmed / e_approval / in_progress / completed) with list tabs; amount-threshold approval is configurable per company |
| S2 | Ops Intelligence reason labels | partial | Open sales and purchase orders grouped by reason ("Released, not delivered", "Received, not billed") with links (\`dashboard/ops_reason.go:12-26, 59-110\`) |
| S3 | Dashboard red flags | partial | 12 rule-based categories with counts and "Fix" links; tenant-wide; no explanation of cause |
| S4 | Financial Insights and BI | partial → closest to smart | Period comparison, "material" movers, plain-words reading with suggested actions from fixed rules; optional Baiko/Qwen paragraph |
| S5 | Books health / ready to close | partial | Block/warn exceptions with labels and links, plus a sign-off checklist (\`finance/books_health.go\`) |
| S6 | Setup readiness | basic | Setup checklist with percent done and next step (\`setupreadiness/readiness.go:28\`) |
| G1 | Anomaly detection (unusual discounts, sudden stock drops, duplicate supplier invoices) | missing | No anomaly/outlier/stddev logic found in backend search; duplicate checks only block duplicate lines inside one payment/bill |
| G2 | KPI targets | basic | OKR targets with a fixed at-risk rule (progress < 40% and end within 30 days); budget overrun red flag; no sales targets found |
| G3 | "Smart" recommendations (recommend_items, compare_pricing) | basic | Name/code search sorted by stock on hand; price lists side by side; no learned or personal recommendations |
| G4 | Customer health score | basic | Fixed point deductions, described in code as "a fixed rule table (not ML)" (\`crm/clients.go:277\`) |

## 1. Notifications and alerts

### A1. CRM alert rules and the in-app bell — partial
- **Rules:** six types are evaluated: warranty follow-up, quote expiring, low stock, quote unconverted, reconciliation gap and overdue AR (\`api/internal/modules/crm/job_evaluator.go:122-157\`). \`custom_kpi\` is allowed by the table (\`api/migrations/206_financial_health.sql:11\`) and labelled in the settings page (\`web/src/modules/crm/AlertRulesSettingsPage.tsx:13\`), but the evaluator has no case for it, so it does nothing.
- **Computed from data:** yes. Low stock compares on hand with the location or item reorder level (\`job_evaluator.go:399-402\`). Overdue AR computes balance and days past due, marks >60 days as critical, and adds "Follow up to protect cash flow." (\`job_evaluator.go:542-563\`). Warranty follow-up also creates a follow-up task (\`job_evaluator.go:291-329\`).
- **Configurable per company:** yes. Rules can be enabled or disabled, and lead days and thresholds can be changed (\`crm/alert_rules.go:81-160\`; changing them needs \`crm.settings_alert_rules\`). Overdue AR has \`min_age_days\` and \`min_balance\` (\`job_evaluator.go:505-522\`).
- **Scheduled:** once a day at 10:30 UTC (18:30 PHT) in the example crontab (\`deploy/alibaba/ecs-crontab.example:23-24\`). Dedupe keys include the date, so an alert can repeat daily (\`job_evaluator.go:399, 561\`).
- **Explains why:** partly, in the body text (numbers, dates). **Suggests an action:** a generic sentence for overdue AR, otherwise a link to the record (\`crm/notification_href.go\`).
- **Permissions / branch:** rule alerts are inserted with \`user_id\` null, except warranty alerts, which go to the person in charge (\`job_evaluator.go:402\`, and the warranty insert). The inbox shows every \`user_id\`-null row to every user in the company (\`crm/notifications.go:46\`), and the route is "tenant-wide ... not CRM-module gated" (\`crm/routes.go:16-17\`). The per-rule \`notify_role_codes\` / \`notify_user_ids\` columns are stored and editable (\`alert_rules.go:26-27, 128-134\`) but are not read by the evaluator (search found no use outside \`alert_rules.go\`). So a user without finance access can see overdue customer names and balances in the bell.
- **Email:** each new rule alert can email the business owners (\`job_evaluator.go:202, 209-213\`).
- **Wired to UI:** yes, the bell in the app shell (\`web/src/shell/AppShell.tsx:7,600\`) and the CRM notifications page.

### A2. Activity and handoff bell — partial
- Audit events for important verbs (confirm, post, progress and similar) and new-document handoffs write bell rows (\`notify/activity.go:17-44, 54-80\`).
- Handoffs are real-time and respect permissions, customer scope and branch isolation (\`notify/activity_handoff.go:109-152\`). Other activity rows go to users with matching permissions (\`notify/activity_bell_audience.go:16-47\`).
- These are event notices, not signals: they say what happened, not whether it is unusual.

### A3. Baiko \`smart_notifications\` — basic
- Checks \`crm.notifications\` or \`dashboard.kpis\` permission, then returns the latest 15 notifications for the user or company-wide rows, with an unread count and links (\`copilot/action_catalog.go:265-312\`). It inherits the company-wide visibility of rule alerts (\`action_catalog.go:274\`). It is triggered by the words "notification" or "alert" (\`copilot/ask.go:125-126\`) and is listed as a "Smart alerts" shortcut (\`web/src/modules/help-assistant/copilotWorkflows.ts:28\`). It does not rank, summarise or explain.

### A4. Web push — basic
- The browser subscribes when \`VITE_VAPID_PUBLIC_KEY\` is set (\`web/src/shared/pushSubscribe.ts:3-7\`, called from \`AppShell.tsx:301\`).
- The only sender is the stock-transfer handoff (\`inventory/stock_transfer_handoff.go:430\`). It sends to **every** subscription in the company (\`inventory/push_notify.go:23-26\`) and does nothing without VAPID keys (\`push_notify.go:16\`). Whether production has the keys is unverified.

### A5. Owner email digests — partial
- **Daily ops digest:** counts sales completed, pending SO/PO/PR, open receivables and payables, zero stock, below reorder and reconciliation gaps. Each has a link, risk numbers are highlighted, and the subject says "N risk signals" or "quiet day" (\`platform/notify/daily_ops.go:40-135, 205-212\`).
  - Counts, not amounts, for receivables and payables.
  - "Open receivables" means any unpaid balance, not only overdue (\`daily_ops.go:61-89\`).
  - "Today" is the UTC day (\`daily_ops.go:42, 233\`), while the cron runs at 10:10 UTC = 18:10 PHT (\`ecs-crontab.example:14-15\`).
  - Whole company, owners only (\`daily_ops.go:275\`), no branch split.
- **Weekly / monthly BI email:** sales, cash, AR/AP totals and overdue, pipeline, low/zero stock, top customers and items, and risk signals (\`platform/periodbi/mail.go:51-186\`; cron \`ecs-crontab.example:17-21\`).
- **Hourly change digest:** owner change alerts queued from audit events, with prefs for hourly, immediate or off (\`notify/digest.go:21-60\`; cron hourly).
- **Default off:** migration 294 set the defaults for daily ops, weekly BI, monthly BI and the change digest to off, and switched them off for existing companies (\`api/migrations/294_epic10_owner_email_defaults.sql:7-26\`). Companies must opt in.
- **No AI:** none of the notify or dashboard code calls Qwen (search for qwen/dashscope/llm found nothing there).

### A6. Approval notifications — partial
- Pending approvals are queued in the same transaction and emailed to active users whose role has the approver permission; the owner is added for inventory adjustments and transfers (\`platform/approval/outbox.go:24-75, 92-150\`). Nothing is sent if SMTP is not configured (\`outbox.go:45-47\`). Unknown entity types fall back to the purchase-request approver permission (\`outbox.go:104\`).
- Stock-adjustment approvals also write per-user in-app notices (\`inventory/stock_adjustment_approval.go:251\`).
- Approval can be required above a per-company amount threshold (\`platform/approval/amount_threshold.go:18-42\`).
- No branch filtering of approver emails was found.

### A7. Low stock / reorder — basic
- Fixed per-item or per-location reorder level (\`job_evaluator.go:399-402\`, \`dashboard/red_flags_load.go\`). There are low-stock reports in the UI (\`web/src/modules/crm/reports/LowStockReportPage.tsx\`).
- No suggested reorder quantity, demand-based reorder point or purchase-request draft from low stock was found (search only).

### A8. Overdue receivables reminders — basic, internal only
- Internal alerts (A1) and dashboard overdue lists (\`dashboard/financial_health.go\`, \`overdueInvoiceAlert\`).
- No automatic reminder or statement emails to customers were found (search for reminder/dunning/overdue email). Statements of account exist as reports.

### A9. Lot expiry / serial alerts — partial
- Stock reconciliation counts expired lots and lots expiring within N days (default 7, \`expiry_days\` URL override) (\`inventory/reconciliation.go:200-222, 870-889\`).
- POS skips expired lots and picks the earliest expiry first (\`pos/lot_fefo.go:29-56\`).
- No expiry alert rule in the CRM evaluator and no bell notification for expiry were found.

### A10. Scheduled reports — missing (stub)
- \`api/migrations/077_report_schedules.sql:1\` says "Scheduled report exports (stub)".
- The tick job queues events and moves \`next_run_at\` forward by 1 day whatever the frequency (\`platform/reports/schedules.go:106\`).
- The handler builds a CSV path string, does not generate a file, and looks up recipients in \`bi_report_schedules\`, not \`report_schedules\` (\`platform/reports/outbox.go:32, 43\`).
- The tick job is not in the example crontab. The HR reports page shows scheduling as "Needs backend" (\`web/src/modules/hr/HrReportsPage.tsx:403-407\`).

## 2. Statuses

### S1. Document statuses and workflow — basic
- Progress states are fixed: e-Approval, Unconfirmed, In Progress, Completed list tabs (\`web/src/shared/docProgressStatusTabs.ts:3-10\`); PO and supplier invoice progress is constrained to unconfirmed / e_approval / completed (\`api/migrations/131_po_si_e_approval.sql:9-10, 21-22\`).
- Other documents use draft/posted or confirmed/received labels (\`web/src/shared/openSlipDocStatusLabel.ts:9-35\`). Many status reports exist (sales, SO, PO, PR, quotation, receipts).
- These are labels. The "why is it stuck" view is in S2.

### S2. Ops Intelligence reason labels — partial
- Open sales orders are sorted into reasons: waiting approval, unconfirmed, not released, released not delivered, delivered not invoiced (\`dashboard/ops_reason.go:12-19, 59-83\`). Purchase orders get waiting approval, unconfirmed, awaiting receipt, received not billed (\`ops_reason.go:21-26, 98-110\`). Each reason links to the next screen.
- Also shows stale reserved serials (7 days, \`dashboard/dashboard.go:67\`), trends and top lists (\`ops_intelligence.go\`). Wired to \`web/src/modules/dashboard/OpsIntelligencePanel.tsx\` and the Reports BI page. Needs \`dashboard.kpis\` (\`dashboard/routes.go:17-21\`). Whole company, no branch filter found.

### S3. Dashboard red flags — partial
- 12 categories: low stock, expired quotes, serial mismatch, stale reserved serials, open PO lines, SO release gap, released not delivered, delivered not invoiced, GR not billed, AP over-applied, budget overrun, overdue AR (\`dashboard/red_flags_load.go:10-23\`).
- Shown in the "My day" panel with counts and "Fix" links (\`web/src/shared/DayJobsPanel.tsx:171-238\`) and the simple dashboard. Needs \`dashboard.red_flags\` (\`routes.go:34\`).
- The link map has no entry for \`overdue_ar\` (\`DayJobsPanel.tsx\` redFlagLinks), so that row shows no "Fix" link there.
- Fixed rules, counts only, no cause or trend.

### S4. Financial Insights and BI — partial, closest to smart
- Compares this period with the previous one and flags "material" changes (≥ ₱1,000 or ≥ 5%, fixed defaults) (\`finance/financial_insights_contributors.go:24-67\`).
- Writes a plain-words reading from fixed rules, for example: receivables rose much more than cash → "The profit is uncollected. Collect the largest balances before spending the profit." Also warns when shop costs may be missing, and when payables rose (\`finance/financial_insights_narrative.go:13-46\`). Includes a data-quality warning.
- The page can ask Baiko (\`/api/v1/copilot/ask\`) for a plain-words story, estimate and action plan, and only shows it if AI was used (\`web/src/modules/finance/insights/FinancialInsightsPage.tsx:278, 420-433, 480-493\`). This is on request or on page load, not pushed.
- Needs \`finance.journal_entries\` read (\`financial_insights.go:78-81\`). No branch filter found.

### S5. Books health — partial
- Lists block/warn exceptions (draft journals, missing journal entries, unmatched bank lines, inventory vs GL difference and others) with labels and links, a ready-to-close flag and a sign-off checklist (\`finance/books_health.go:19-30, 285-347\`). Shown in the Bookkeeping hub (\`web/src/modules/finance/bookkeeping/BookkeepingHubPage.tsx:125-147\`).

### S6. Setup readiness — basic
- Setup steps with percent done, ready flag and next step (\`platform/setupreadiness/readiness.go:21-66\`).

## 3. Signals

### G1. Anomaly detection — missing (search only)
- Searched the backend for anomaly, outlier, unusual, spike, z-score and stddev: no detection logic found.
- Duplicate checks exist only as input validation (duplicate line in one payment or bill, \`finance/payment_vouchers.go:310\`, \`finance/supplier_invoices.go:1151-1176\`), not as a flag for duplicate supplier invoice numbers across bills.
- Discounts have a status report (\`sales/sales_discount_status.go\`) but no "unusual discount" flag. Stock drops are not compared with normal movement.

### G2. KPI targets — basic
- OKR key results have targets; an objective is at risk when active, progress < 40%, and the end is within 30 days (\`okr/objectives.go:536-543\`). Budget overrun is a red flag. No sales-target vs actual signal was found.

### G3. "Smart" recommendations — basic
- \`recommend_items\`: searches item code/name/spec and sorts by stock on hand (\`copilot/action_catalog.go:316-372\`).
- \`compare_pricing\`: lists purchase, sales, VIP and OE prices for matching items (\`action_catalog.go:377-430\`).
- Neither learns from buying history or customers.

### G4. Customer health score — basic
- Starts at 100 and subtracts fixed points for open AR, credit hold, overdue tasks and days since last activity (\`crm/clients.go:277-306\`).

## 4. Cross-cutting findings

| Question | Finding |
|---|---|
| Rule-based or learned? | All rule-based or counted. No learned baselines (search only). |
| Configurable per company? | CRM alert rules (on/off, lead days, thresholds), approval amount thresholds, owner email prefs, lot expiry window via URL. Dashboard thresholds (7-day stale serials, material ₱1,000 / 5%, OKR 40%) are fixed in code. |
| Scheduled or real-time? | Activity, handoff, approval and transfer notices are real-time. CRM rule alerts are daily. Digests are hourly, daily, weekly and monthly. Dashboards are computed on load with a short cache. |
| Explains why? | Partly: alert bodies include numbers; ops reasons and insights readings explain more. |
| Suggests an action? | Links to the next screen ("Fix", KPI links); insights gives action sentences. No drafts are prepared from alerts. |
| Permissions / branch | Dashboards and insights check a permission but are company-wide. Handoffs and some activity rows respect permission and branch. CRM rule alerts and push are company-wide. |
| Wired to UI? | Yes for bell, dashboards, insights, books health and settings. Scheduled reports are a stub. Digests are email only. |

## 5. Top gaps

1. **No anomaly detection.** Nothing compares today with normal behaviour (unusual discounts, sudden stock drops, duplicate supplier invoices). The Baiko Phase 3 anomaly hints would be new work.
2. **Alerts are company-wide for most users.** CRM rule alerts and Baiko's \`smart_notifications\` show rows to every company user regardless of role or branch; the saved \`notify_role_codes\` / \`notify_user_ids\` are not used. Push goes to every subscription in the company.
3. **Proactive delivery is weak.** Rule alerts run once a day; owner digests are off by default; push covers only transfers; scheduled reports are a stub; no customer reminders for overdue invoices.
4. **Little explanation or next step.** Most alerts are counts and links. Only Financial Insights writes plain-words reasons and actions, and no alert prepares a draft (for example a reorder purchase request or a follow-up).
5. **Daily ops digest limits.** It counts unpaid rather than overdue receivables, uses UTC days, is owner-only and has no branch split, so it is not yet a per-user morning briefing.

## 6. What Baiko's proactive plan can reuse

- **Daily ops metrics** (\`platform/notify/daily_ops.go:40-135\`): sales completed, pending SO/PO/PR, open AR/AP, zero and low stock, reconciliation gaps, with links. Good base for the briefing, but needs overdue counts, Manila-day boundaries and branch filtering.
- **Red flags** (\`dashboard/red_flags_load.go\`): 12 categories including budget overrun and AP over-application, already with "Fix" links.
- **Ops Intelligence reasons** (\`dashboard/ops_reason.go\`): explains why orders are stuck, useful for "what needs attention and why".
- **Financial health** (\`dashboard/financial_health.go\`): cash pulse, AR/AP aging, overdue invoice list, recurring burn.
- **Financial Insights reading and key changes** (\`financial_insights_narrative.go\`, \`financial_insights_contributors.go\`): plain-words reasons and actions that Baiko can quote; the page already calls \`/copilot/ask\`.
- **Books health** (\`finance/books_health.go\`): bookkeeping exceptions for a bookkeeping section of the briefing.
- **CRM alert rules and notifications** (\`crm/job_evaluator.go\`, \`crm_notifications\`): per-company rules, dedupe keys, severity and record links; the bell and Baiko tool already read them.
- **Recipient targeting** from handoffs and approvals (\`notify/activity_handoff.go:109-152\`, \`approval/outbox.go:109-150\`): permission- and scope-aware recipient logic Baiko can copy for per-user, per-branch briefings.
- **Delivery channels:** email outbox (\`outbox.DeliverHTMLToManyUnlessDemo\`), owner prefs table (\`owner_change_alert_prefs\`), web push plumbing (\`push_notify.go\`, \`pushSubscribe.ts\`), cron endpoints with job secrets.
- **Pending approvals count** in ops intelligence (\`ops_intelligence.go:611-613\`).
- **Lot expiry counts** (\`inventory/reconciliation.go\`) for expiry hints.

## 7. Unverified

- Whether the example ECS crontab is actually installed in production, and whether mail (SMTP/Resend/Gmail) and VAPID keys are configured.
- Which companies have opted back into the owner digests.
- How the screens look; no UI was opened.
- "Missing" items are based on code search of this commit only; a feature under a different name could exist.
