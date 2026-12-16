# Polishing BluearmERP alerts, statuses and signals

**Status:** proposal from 16 Dec 2026, answering "How do you think should you polish these?". Not yet approved for building. Based on `ALERTS-SIGNALS-REVIEW.md` (code @ `880b6731`).
**Rules:** approve-first; nothing posts or sends by itself; additive; NAV LOCK; alerts respect role and branch.

## Order
1. **Show each person only their own alerts.** Today CRM rule alerts, Baiko's `smart_notifications` and push go to the whole company. Use the saved `notify_role_codes` / `notify_user_ids` that are ignored today, and apply branch limits, copying how handoff notices pick recipients. First, because a user without finance access can currently see overdue customer names and balances.
2. **Give every alert a reason and a next step.** Instead of "12 low stock", say why it matters and what to do, e.g. "12 items below reorder level at Cebu, about 3 days of sales left". Where it fits, offer a draft to review (purchase request for low stock, follow-ups for top overdue customers). Nothing saved until Approve.
3. **Make alerts reach the right people.**
   - One morning briefing per user, filtered by role and branch, built from daily counts, red flags, stuck-order reasons and pending approvals.
   - Manila days instead of UTC; count overdue rather than only unpaid receivables.
   - Each user chooses bell, push or email; at most one briefing a day.
   - Extend push beyond stock transfers; send approval notices to the right branch.
   - Fix scheduled reports (still a broken stub).
   - Owner summaries stay opt-in (they were turned off to stop repeated emails).
4. **Detect unusual changes.** Compare today with what is normal for that company and branch: unusual discounts, sudden stock drops, duplicate supplier invoice numbers, sales or cash far from the usual level. Start with simple comparisons against recent averages; show the reason and numbers. Read-only hints.
5. **Make statuses more useful.** Document statuses show how long a record has been stuck, who it waits on, and the next step. Stuck-order reasons already do part of this.
6. **Improve the weaker signals.**
   - Low stock suggests a reorder amount from recent sales and supplier lead time.
   - Lot expiry raises an alert, not just a count.
   - Targets compare sales against a goal, not only the OKR rule.
   - Item suggestions use buying history instead of name search.
   - Customer health shows why the score dropped.
   - Reuse the plain-words style of Financial Insights and books health everywhere.
7. **Let each company tune it.** Move fixed thresholds (7 days stale serials, ₱1,000 or 5% big changes, 40% at-risk goals) into company settings. Users can snooze or dismiss alerts; track which alerts people act on so noisy ones can be tuned down.

## Link to Baiko
- Briefing and unusual-change hints fit Baiko Phase 3 (morning briefing, anomaly hints).
- The alert visibility fix (step 1) is a safety issue and can be done sooner, as its own small change.
