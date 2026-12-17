# Design — erp-create-permission-checks

## How a route is protected today (examples to copy)
- `finance/journal_entries.go:87`: `r.With(auth.RequirePermission("finance.journal_entries_new", auth.AccessWrite)).Post("/journal-entries", …)`
- `inventory/stock_entries.go:138`: same pattern with `inventory.stock_entries`.
- `sales/sales.go:531`: branch check inside the handler with `branchiso.AssertCommercialLocationAccess`.
- Approve routes check inside the handler with a constant (`purchaserequest/purchase_request_approval.go:105`).

## Approach
1. **Route middleware first.** Put `r.With(auth.RequirePermission(<code>, auth.AccessWrite))` on each route in PERMISSIONS-INVENTORY.md. Owners and platform superadmins always pass (`auth.PermissionLevel`). Keep existing checks inside handlers.
2. **Permission codes.** Use the code the web screen uses to show the "New"/"Edit"/"Delete" button where one exists; otherwise the code from the catalog. Codes marked "?" are confirmed by Cursor in P0 and listed for John. Don't invent new permission codes (that would need a migration and role setup). If a needed code doesn't exist, STOP and ask.
3. **Branch.** For documents with `location_id`: when the company's branch-isolation policy is on (`branchiso.LoadFlags`), reject a location the user can't use, on create and when editing a record in another branch. Companies without isolation: no change.
4. **403 message:** "You don't have permission to <create/edit/delete> <document>. Ask your admin for <module> → write." Same error code as other 403s (`ERR_FORBIDDEN`).
5. **Rollout safety.** Before enabling a wave, produce the "who loses access" report:
   - per company, per role: roles without write on the permission;
   - users in those roles who created/edited/deleted that document in the last 90 days (from the audit log / `created_by` columns, read-only query);
   - John grants the roles first, then the wave is switched on.
   Optional staged switch: an env flag per wave (`ERP_WRITE_PERM_WAVE1=enforce|report`). In `report` mode a missing permission is logged (no secrets) but allowed. Default after John's OK: `enforce`. This needs no migration.
6. **Mobile / offline / imports:** check that Migration Center imports and offline sync call the same routes or handlers with the user's own session, so they follow the same rule; report any path that bypasses it.

## Tests
- For every route in the wave: user with **read** on the permission → 403; user with **no** access → 403; user with **write** → same status and body as before (compare with the pre-change result); owner → allowed.
- Branch: branch-limited user with write, location in another branch, isolation on → 403; isolation off → unchanged.
- Cross-company: a record id of another company still returns 404 as today.
- Table-driven test listing every protected route so a new route can't be added without a check (a guard test that scans route registrations).
- Full `go test ./...`; existing tests must stay green. Web: no change expected; run tsc + unit tests anyway.
