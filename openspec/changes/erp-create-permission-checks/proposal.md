# Proposal — erp-create-permission-checks

**Decision:** John, 17 Dec 2026, 12:22 PM (Asia/Manila): fix the missing server-side write-permission checks as a **separate change that runs FIRST**, before baiko-draft-actions Phase A.

## Why
Many create, edit, status and delete routes in the core modules have no write-permission check on the server (PERMISSIONS-INVENTORY.md; based on code search). A signed-in user whose role is read-only for, say, quotations can still create, edit or delete quotations by calling the API directly. The web screens hide buttons, but the server doesn't enforce it. Baiko's drafts end on these same forms, so this should be fixed first.

## What changes
- Add the per-module write permission to every route in PERMISSIONS-INVENTORY.md, on the route (`r.With(auth.RequirePermission(code, auth.AccessWrite))`), the same way journal entries, expenses and receipts already do it.
- For documents with a location, check the branch when the company's branch-isolation policy is on, the same way sales invoices already do (`branchiso.AssertCommercialLocationAccess`).
- **Before switching on:** a report listing which roles and users would lose access (roles with read-only or no access on that permission that created/edited such records in the last 90 days, from the audit log if available). John grants roles first.
- No change for users who already have write permission. No UI change.

## Out of scope
Read routes, job endpoints (job secret), employee self-service, Baiko code, NAV LOCK files, new migrations (unless the report needs one — stop and ask).

## Waves and stops
P0 inventory confirmation + "who loses access" report → **STOP P0** → Wave 1 (Phase A documents) → **STOP P1** → Wave 2 (inventory, master data, delivery/receiving actions) → **STOP P2** → Wave 3 (setup, accounting setup, CRM) → **STOP P3**. John's OK per commit. Then baiko-draft-actions Step 0.
