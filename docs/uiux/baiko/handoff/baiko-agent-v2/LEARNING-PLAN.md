# Baiko continuous learning plan

**Status:** added 16 Dec 2026 from the discussion "How are you going to ensure that the agent will continuously learn...". Extends `specs/SELF-LEARNING-AND-EVALS.md`; it does not replace it.
**Principle:** Baiko keeps getting better without Qwen being retrained on customer data. Each company's learning stays inside that company.

## 1. Always read the latest data
- Baiko does not memorize sales, stock or cash. Every question looks up live records through approved tools, so a sale made a minute ago is already in the answer.
- It only sees what that user may see, within their company and branch.
- Current tool list covers customers, sales, receivables, low stock, purchase orders, approvals, price history and single documents.
- **Gap:** cash flow, bookkeeping and BI reports are not covered. Add read tools that call the same report code the screens use, with the same permissions (see `specs/TOOL-CATALOG.md`, "Proposed read tools for company data").
- Transactions, purchases and inventory are partly covered and get the same treatment: read through module code, branch-scoped, totals computed server-side.

## 2. Learn each user
- Conversation memory: last turns plus a rolling summary, so follow-ups like "eh last month?" work.
- Confirmed preferences: Baiko offers to remember things like "default branch is Cebu" or "show amounts with VAT"; saved only when the user taps Remember; the user can view and delete them.
- Suggested patterns: over time Baiko may notice patterns in that user's own use, such as asking for the Davao branch every morning or calling receivables "utang". It **suggests** saving them and never saves them silently.
- Feedback signals: thumbs up/down and whether the user approved or denied a draft show what worked for them.
- User learning is scoped by company and user; never shared with other users.

## 3. Learn each company's words and habits
- Per-company glossary: item nicknames, branch names, Taglish terms, added through the review queue.
- Company-wide memory confirmed by a company admin, e.g. "our fiscal month starts on the 26th".
- When a company phrases questions in a way Baiko misses, those misses become eval cases for that company's wording (masked).

## 4. Improve every week, with a person checking
- Every answer and draft gets feedback; bad answers go to the review queue grouped by cause.
- About weekly, an admin turns useful ones into glossary terms, better tool descriptions or new eval cases.
- A change goes live only if evals pass: right tool ≥ 90%, numbers 100%, safety 100%. If scores drop, switch back to the previous version.
- **Monthly progress check:** compare eval scores, thumbs-down rate, clarifying-question rate and draft approval rate over time, per company, so John can see whether Baiko is actually getting better. Report only; no automatic changes.

## Never
- Never train Alibaba's model on tenant data, and never share one company's learning with another.
- Never change its own permissions, safety rules, budgets, cost limits or the Approve step.
- Never learn from data the user could not see.

## Honest limit
Baiko gets smarter about how people ask and how the business talks. It does not become a forecaster by itself. Predictions, such as expected stock-outs, would be separate report logic that Baiko reads and explains.
