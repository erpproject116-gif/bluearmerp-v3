# Master switch for Simple view (owner decision, 10 Dec 2026)

> Owner: **"We should have a master switch to enable simple view, do not set simple view by default."** ([pt554u])

<!-- nav-keep-as-is -->
> **Do not modify sidebar/header/nav components.** The switch lives in a content-area panel, never in the sidebar, header, account menu or any shell file.

## The rule
1. **One master switch, app-wide:** "Enable Simple view". It turns Simple view on or off for every screen that has a Simple layout (reports, lists, forms, guided transactions).
2. **Default OFF.** OFF = **Full view = today's screens, exactly as they are now**. This is the default for **every user**: existing users, new users, and the demo persona. Nobody gets Simple view unless they turn the switch on themselves.
3. **No per-page Simple/Full toggles.** Decision: **removed**. One switch only, so there is no second place where the mode can disagree. (The owner allowed "only when the master switch is on" or "remove"; removing is simpler.)
4. **Presentation only.** The mode changes how the content area looks. It never changes API calls, data, permissions, module access, exports, posting or numbering. Same data and same permissions in both modes.
5. The build flag `VITE_SIMPLE_UI` only decides whether the Simple-view **code is included/available**. It never turns Simple view on for anyone. With the master switch OFF, screens render as today whatever the flag says.

## Where the switch lives (from code, cdd8234f — confirmed on the laptop, 10 Dec 2026 evening Asia/Manila)
- **Screen:** Home `/app/dashboard` → **Customize** button (in the Home content) → **Customize Home** panel (right-side panel).
- **File:** `web/src/modules/dashboard/HomeCustomizePanel.tsx`. Allowed change: **one line** adding `<SimpleViewMasterSwitch />` at the end of the scrollable panel body (after the widget list, before the Reset/Cancel/Save footer). Nothing else in the file changes.
- **Why this screen:** there is **no per-user "My preferences / My account" page or route** in code. The settings routes are `/app/settings/branding` (tenant-wide "Branding & appearance", managers only — `canManageBranding`, redirects others to `/app`), `/app/settings/sample-data` (permission `settings.sample_data`), `/app/settings/billing`. The Customize Home panel is the existing **per-user** preferences panel in the content area. The Customize button shows on the Home "dashboard" tab for every signed-in user (no permission check around it, `DashboardPage.tsx:111`). The closed Home page stays pixel-identical to today, because the switch only shows when the panel is opened.
- **Not allowed:** the sidebar account menu (`web/src/shell/UserAccountMenu.tsx` — it already holds the tips toggle and theme switcher, but it is shell = protected), the header, a new route (needs `App.tsx` = protected).
- **New files:** `web/src/modules/dashboard/SimpleViewMasterSwitch.tsx` (the control: label "Enable Simple view", help line "Off = today's screens. On = simpler screens with plain words.", a checkbox/switch with `role="switch"` and `aria-checked`) and `web/src/shared/uiMode.ts` (the store).

## How it is stored (from code)
- **Earlier choice (morning of 10 Dec, replaced by §Backend): browser localStorage, keyed per tenant + user**, the same pattern as `web/src/shared/OnboardingProminentPanel.tsx:18` (`${KEY}:${tenantId}:${userId}`):
  - key `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}`
  - value `"1"` = Simple on; missing, `"0"` or anything else = **OFF (Full)**.
  - `uiMode.ts` exports `simpleViewEnabled(): boolean` (false by default) and `setSimpleViewEnabled(on: boolean)`. Components read it; nothing else stores a mode.
- **Other existing per-user storage (checked, not used for this):**
  - theme `bluearm-theme` (`shared/theme-preference.ts:3`) and inline tips `bluearm:ui.inline_guides` (`shared/inlineGuides.tsx:12`) — localStorage per browser, not per user.
  - `public.usr_home_layouts` (migration `api/migrations/260_home_layout.sql`; `GET/PUT /api/v1/dashboard/home-layout`, `api/internal/modules/dashboard/home_layout.go`) — server-side per user, but only holds Home widget ids; reusing it means changing the API and DB.
  - `public.users` per-user columns (e.g. `avatar_hidden_from_others`, migration 310; onboarding/setup flags, migrations 126/127) — adding a column means a migration.
  - `public.bi_saved_views` — report filters only.
- **Updated 10 Dec 2026 20:13 (owner [pt555u]: "Yes" to the switch following the user across devices):** the switch is now **saved on the server, per user**. localStorage stays only as a **cache / fallback** for first paint and offline. See **§Backend** below. Placement stays the **Customize Home** panel (owner: "Yes").

## Backend — server-side per-user storage (owner [pt555u], 10 Dec 2026)
Checked against the box copy of **cdd8234f** (`/workspace/bluearmerp-uiux/src/api-cdd8234f.zip`); laptop offline. RP0/P02 re-check the latest code.

### Chosen design (least invasive, matches existing patterns)
1. **One boolean column on `public.users`:** `simple_view_enabled boolean not null default false`.
   - Why: `public.users` has **one row per (auth_user_id, tenant_id)** (`api/migrations/110_multi_tenant_membership.sql:2`), so the column is per user **and** per tenant. The same "per-user flag on users" pattern already exists: `avatar_hidden_from_others boolean not null default false` (migration `310_avatar_hidden_from_others.sql`), changed by the self-only `PATCH /api/v1/users/me/avatar-visibility` (`api/internal/platform/branding/assets.go:95`, `where id = $1 and tenant_id = $2` with ids from `auth.FromContext`).
   - A separate prefs table would add a table, keys and joins for one boolean → more invasive.
   - Postgres 15 (`docker-compose.yml`, `supabase/config.toml`): adding a column with a constant default is metadata-only (no table rewrite), but `ALTER TABLE` still needs a short ACCESS EXCLUSIVE lock → use `set local lock_timeout`.
2. **Migration (new):** `api/migrations/354_user_simple_view_enabled.sql` — next number after `353_sample_guard_role_grants.sql` in cdd8234f (the older audit copy stops at 352). Idempotent (`if not exists`).
   ```sql
   -- Per-user "Enable Simple view" master switch. Default OFF for every existing and new user.
   set local lock_timeout = '5s';
   alter table public.users
     add column if not exists simple_view_enabled boolean not null default false;
   comment on column public.users.simple_view_enabled is 'Master switch: user opted in to Simple view. Default false = Full view (the screens as they are today).';
   ```
   (The runner `api/internal/platform/migrate/migrate.go:97` already wraps each file in a transaction, so no `begin/commit` is needed; `set local` works inside it.)
3. **Rollback (manual):** `api/migrations/rollback/354_user_simple_view_enabled.down.sql` → `alter table public.users drop column if exists simple_view_enabled;` The runner globs `api/migrations/*.sql` non-recursively (`migrate.go:57`), so the rollback file is never applied automatically. Rolling back loses saved choices → everyone is OFF (today's screens).
4. **API (new package):** `api/internal/platform/uiprefs/` (`routes.go`, `ui_prefs.go`, `ui_prefs_test.go`).
   - `GET /api/v1/users/me/ui-preferences` → `{ "simple_view_enabled": false }`
   - `PATCH /api/v1/users/me/ui-preferences` body `{ "simple_view_enabled": true }` → returns the saved value.
   - Registered inside the existing **protected** group in `api/cmd/server/main.go` (one added line `uiprefs.RegisterRoutes(protected, pool)` after `branding.RegisterRoutes(protected, pool)`, line 171, plus the import) so it gets the same auth middleware (`auth.Middleware`), guest, support-session and role-preview rails as the other signed-in routes.
   - **Self only:** user id and tenant id come **only** from `auth.FromContext(r.Context())` (`tu.AppUserID`, `tu.TenantID`). No `{id}` in the path, no `user_id`/`tenant_id` in the body or query. SQL: `select coalesce(simple_view_enabled, false) from public.users where id = $1 and tenant_id = $2` and `update public.users set simple_view_enabled = $3 where id = $1 and tenant_id = $2`.
   - **Strict body:** decode with `json.Decoder.DisallowUnknownFields()` into a struct with the single field `simple_view_enabled *bool`; missing field → 400; body limited with `http.MaxBytesReader` (1 KB). This blocks mass-assignment of other `users` columns.
   - Not authenticated → 401. 0 rows → 404. DB error → 500 (web treats it as OFF unless a cache exists, see below).
   - **Authorization note (honest):** the repo's RLS (migration 349 and later) separates **sample vs live data** for the `bluearm_app` role; it is not per-user row security, and `public.users` is not in that list. Per-user isolation for this endpoint is enforced in the handler by the `id` + `tenant_id` filter from the auth context. No RLS change.
   - Do **not** add the field to `/auth/me` (`api/internal/platform/auth/me.go`) and do not touch user-management update handlers (`api/internal/modules/usermgmt/users.go`).

### Web behaviour (`web/src/shared/uiMode.ts`)
- Signal `simpleViewEnabled()`; default **false**.
- **First paint:** read the localStorage cache `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` (same tenant+user key as before) so the screen doesn't flicker. Missing cache → OFF.
- **On load / sign-in:** `GET /api/v1/users/me/ui-preferences`. **Server wins:** the server value replaces the signal and the cache. Only the literal `true` counts as ON.
  - Server answered but value missing / bad JSON / 4xx / 5xx → **OFF** (clear that user's cache).
  - No answer (offline / network error) → keep the cached value for this browser (offline fallback); no cache → **OFF**. The next successful GET replaces it (server wins).
- **On toggle:** update the signal + cache at once, then `PATCH`. **Last write wins:** the last PATCH the server accepts is the stored value. If PATCH fails, revert the switch to the last known server value and show "Couldn't save. Try again." (no silent drift).
- **Cross-device:** another device gets the new value on its next load/sign-in (or when the tab becomes visible again — optional refetch on `visibilitychange`). No realtime push.
- **Sign-out / user switch:** clear the in-memory signal; caches are keyed by tenant+user so another user never reads the previous user's cache.
- Call the API through the existing `apiFetch` in `web/src/shared/api.ts` (read-only file; import only).

### Acceptance checks (backend)
- **B1 Default OFF after migration:** right after `354` runs, every existing user has `simple_view_enabled = false`; new users and new demo/guest users get `false`. GET returns `false`.
- **B2 Cross-device sync:** turn ON on device A → device B (same user, fresh browser) shows ON after load; turn OFF on B → A shows OFF after load.
- **B3 Self only:** there is no way to name another user: path has no id; a body/query with `user_id` or `tenant_id` → 400 (unknown field). Two users in the same tenant: A changing theirs never changes B's.
- **B4 Tenant isolation:** the same person in two tenants (two `users` rows) has two independent values; tenant 1 can never read/write tenant 2's row.
- **B5 Unauthenticated:** GET/PATCH without a valid session → 401.
- **B6 OFF = today:** with the stored value false, every screen matches its "before" screenshot (content) — server value OFF and cache OFF both give today's screens.
- **B7 Reversible migration:** apply `354`, then run the rollback script on a copy of the DB → column gone, app still works (web GET fails → OFF), re-apply `354` → works again.
- **B8 Lock-safe migration:** on a large `users` table the migration finishes quickly; with `lock_timeout = 5s` it fails fast instead of blocking traffic (test on a staging copy).

### Red-team (backend)
- **IDOR on the pref endpoint:** any id in path/query/body? Any SQL missing `tenant_id`? Test with user B's id in every place.
- **Mass assignment on users:** can the PATCH body set `tenant_role`, `status`, `is_tenant_owner`, `avatar_hidden_from_others`…? Strict decoding must reject unknown fields. Also check that admin user-management updates don't accidentally reset `simple_view_enabled` (they list columns explicitly — confirm).
- **Migration locking a large users table:** long-running transactions holding locks on `users` → `lock_timeout`; run in a low-traffic window; check no table rewrite.
- **Stale cache showing ON:** cache says ON, server says OFF → server wins on load; cache from another user/tenant → key includes tenant+user; sign-out clears signal. Test: user A ON, sign out, user B signs in on same browser → B OFF.
- **Support / role preview / guest demo:** support sessions and role preview already block writes in read-only modes (auth middleware); confirm PATCH is blocked there. Guest demo pool tenants (`351_guest_demo_pool.sql`) are deleted when stale, so their flag disappears with them — fine.
- **Race on toggle:** fast ON→OFF clicks → last PATCH wins; responses arriving out of order must not flip the UI back (ignore stale responses by request order).

## Acceptance checks (add to every phase and RP prompt)
- **M1 Switch off = today:** with the master switch OFF (or never set), every screen in scope matches its "before" screenshot at 1440 and 390 (`maxDiffPixels: 0` for content, nav masked separately by `p02-nav-baseline.spec.ts`), and shows today's Run/filters/columns. Full-mode DOM has no Simple-only elements (KPI answer sentence, question cards, short-form "More details" wrappers, Simple labels from the glossary) — assert with `toHaveCount(0)` on their test ids.
- **M2 Default:** a fresh browser profile, a new user and the demo persona all start with the switch OFF.
- **M3 One switch:** no per-page Simple/Full control exists anywhere (`git grep -n "reportMode\|Simple view / Full view" web/src` returns nothing except the master switch).
- **M4 Same data/permissions:** network calls recorded with the switch OFF and ON are identical (method, path, query keys); the same user sees the same rows, the same drill links and the same export in both modes; a user without module access gets the same `ModuleAccessGate` screen in both modes.
- **M5 Placement:** `docs/uiux/reports/handoff/report-pages-fix/check-nav-unchanged.mjs` passes; the only existing file touched for the switch is `HomeCustomizePanel.tsx`, and its diff is the one added line plus the import.
- **M6 Persistence:** turning it on, reloading, and signing out and back in on the same browser keeps it on for that user; another user on the same browser starts OFF.

## Red-team (master switch)
- Does any Simple-only code path run when the switch is OFF (default props, CSS under a missing class, "runs on open" replacing the Run button, Simple labels)? If yes, gate it behind `simpleViewEnabled()`.
- Is there a second mode store (`reportMode.ts`, query param `?mode=`, a per-page toggle) that could turn Simple on? Remove it.
- Does the mode change which data is fetched, which columns are exported, or which drill links are allowed? Mode is presentation only.
- Did the switch end up in the sidebar/account menu/header, or did its host panel change beyond the one line?
- Is the default accidentally ON for new users or the demo persona (e.g. a build flag or onboarding step setting it)?
