# mobile-responsive

## Why
Phones and installed PWAs cannot finish many ERP transactions: wide line grids, Save off-screen, 14px inputs (iOS zoom), hand-built overlays without height caps. Audit: `mobile-responsive-2026-12-17` on `main` @ `99e6458` / current.

## What
- Phase 1 shared: `inputClass` 16px on phone, `Modal`/`WideEntityModal` sheets, phone line cards on shared grids, shared pickers as sheets, `vh`→`dvh`.
- Phase 2: critical module line editors (Sales, Quotation, SO, PR, Stock Adj, Location Transfer).
- Later PRs: High then Medium/Low per scan checklist.

## Out of scope
NAV LOCK / shell / global theme, Baiko, API/data/permissions, desktop ≥1024 visual change. ECS unused (web-only).
