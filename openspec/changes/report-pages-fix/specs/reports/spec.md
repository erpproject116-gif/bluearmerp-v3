# Spec delta: reports

## ADDED Requirements

### Requirement: Existing navigation is unchanged
The sidebar, header, header feature tabs, module sub-navs and FloorBottomNav SHALL render exactly as before this change.

#### Scenario: Nav screenshot
- **WHEN** the nav baseline spec captures `aside` and `header` at 1440, 1100 and 390 px (drawer open and closed) on report routes
- **THEN** the images match the RP0 baseline with 0 different pixels

#### Scenario: Protected files
- **WHEN** `docs/uiux/reports/handoff/report-pages-fix/check-nav-unchanged.mjs` runs against `origin/main`
- **THEN** no file under `web/src/shell/**`, `App.tsx`, `routes/**`, theme/branding CSS, auth or permission helpers has changed

### Requirement: Only allowlisted files change
The change SHALL only modify files listed in `docs/uiux/reports/handoff/report-pages-fix/ALLOWLIST.md` §A–§C.

#### Scenario: Scope guard
- **WHEN** `docs/uiux/reports/handoff/report-pages-fix/check-report-scope.mjs` runs
- **THEN** it passes; any other file fails the build

### Requirement: Master switch for Simple view, default OFF
There SHALL be one app-wide master switch "Enable Simple view", placed in the content-area Customize Home panel, default OFF for every user including new users and the demo persona. Reports SHALL show the Simple layout only when the master switch is ON.

#### Scenario: Default OFF
- **WHEN** a user (existing, new or demo persona) who never touched the switch opens any report
- **THEN** the report renders exactly as today, with today's Run Report button and filters, and matches the RP0 "before" screenshot

#### Scenario: Switch ON
- **WHEN** the user turns on "Enable Simple view" in the Customize Home panel and opens a report
- **THEN** the report shows the Simple layout: key number(s), a short plain sentence and the main table

#### Scenario: No per-page toggle
- **WHEN** a report is opened in either mode
- **THEN** there is no Simple/Full control in the report's own header, and the page has a single `h1` (the shell's)

#### Scenario: Remembered choice
- **WHEN** the user turns the master switch on and reloads or signs in again on the same browser
- **THEN** Simple view stays on for that user; another user on the same browser starts OFF

### Requirement: Mode is presentation only
The master switch SHALL NOT change API calls, data, permissions or module access.

#### Scenario: Same calls in both modes
- **WHEN** the same report is opened with the switch OFF and ON by the same user
- **THEN** the recorded API calls (method, path, query keys) are identical, and the rows, drill links and export are the same

### Requirement: Same data and permissions
Converted reports SHALL call the same API endpoints with the same query keys and SHALL keep the same permission checks.

#### Scenario: API baseline
- **WHEN** the report e2e suite records network calls
- **THEN** they match `api-baseline.json` (method, path, query keys)

#### Scenario: No module access
- **WHEN** a user without the module opens a report URL
- **THEN** the existing ModuleAccessGate screen shows, unchanged

### Requirement: Safe drill-downs
A number or row SHALL link to a source document or ledger only when the user has read permission for that target.

#### Scenario: Not allowed
- **WHEN** `hasPermission(me, permissionCodeForHref(href), "read")` is false
- **THEN** the value renders as plain text with no link, no prefetch and no document id in the DOM

#### Scenario: No extra data
- **WHEN** a drill popover opens
- **THEN** it shows only fields already in the report's API response

### Requirement: Honest states
Reports SHALL show real loading, empty, error and no-permission states and SHALL NOT present unavailable features as working.

#### Scenario: Government generators
- **WHEN** a user opens HR government reports
- **THEN** generators not built yet say "Not yet available"

#### Scenario: Saved views
- **WHEN** a user opens saved views
- **THEN** only their own views show; share, pin-for-team and scheduled email are absent or labelled as proposals

### Requirement: Works on phones
Report content SHALL fit 390 px width under the existing header/drawer.

#### Scenario: Wide table
- **WHEN** a ledger with many columns opens at 390 px
- **THEN** the page has no sideways scroll; the table scrolls inside its own box, and no content is hidden behind FloorBottomNav where it shows

### Requirement: Export and print unchanged in what they include
Export and print SHALL use the existing export paths and SHALL include the same rows the user can see.

#### Scenario: Export
- **WHEN** a user exports a report
- **THEN** the request goes through the existing `/bi/export/{reportKey}` proxy or `downloadReportCsv`, with no extra columns beyond Full mode

### Requirement: Server-side per-user storage of the master switch
The master switch SHALL be stored per user on the server in `public.users.simple_view_enabled` (boolean, not null, default false) and SHALL follow the user across devices. localStorage SHALL be only a cache/offline fallback.

#### Scenario: Default after migration
- **WHEN** migration `354_user_simple_view_enabled.sql` has run
- **THEN** every existing user, and every new or demo user created later, has `simple_view_enabled = false`

#### Scenario: Cross-device
- **WHEN** a user turns the switch ON on one device and later opens the app on another device
- **THEN** the other device shows Simple view after loading the server value

#### Scenario: Self only
- **WHEN** a request to `/api/v1/users/me/ui-preferences` includes a user id or tenant id in the path, query or body
- **THEN** it is rejected (400 for unknown body fields) or ignored; the handler uses only the authenticated user's id and tenant

#### Scenario: Tenant isolation
- **WHEN** the same person belongs to two tenants
- **THEN** each tenant's `users` row keeps its own value

#### Scenario: Unauthenticated
- **WHEN** the endpoint is called without a valid session
- **THEN** the response is 401

#### Scenario: Server wins on load
- **WHEN** the cached value and the server value differ
- **THEN** the server value is used and the cache is updated

#### Scenario: Missing or error
- **WHEN** the server value is missing or the server returns an error
- **THEN** Simple view is OFF

#### Scenario: Reversible
- **WHEN** the manual rollback script drops the column
- **THEN** the app still works and every user sees Full view (today's screens)
