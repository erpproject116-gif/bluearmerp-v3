# P07 confirm-first (guest demo)

## Anonymous sign-in (B1)

**Result:** Not verified in this environment. Staging `signInAnonymously()` was not exercised here; `supabase/config.toml` does not enable anonymous sign-ins.

**Shipped default:** `GUEST_SESSION_MODE=server` — `POST /api/v1/demo/guest` creates a throwaway Supabase user with the admin API, signs in once, returns session tokens. Cleanup deletes `guest_auth_user_id` via `POST /api/v1/demo/jobs/cleanup`.

**Optional path:** Set `GUEST_SESSION_MODE=anonymous` after enabling anonymous sign-ins on the Supabase project and verifying JWT acceptance in `auth.NewJWTValidator`.

## Operational toggles

| Variable | Default | Notes |
|----------|---------|-------|
| `GUEST_DEMO_ENABLED` | `false` | Hides web button when off |
| `GUEST_POOL_SIZE` | `5` | Ready retail workspaces |
| `GUEST_POOL_GLOBAL_CAP_HR` | `60` | Global claims per hour |
| `TURNSTILE_SECRET_KEY` | empty | Required when guest demo enabled in production |
| `VITE_TURNSTILE_SITE_KEY` | empty | Invisible widget on `/demo/guest` |

## Jobs

- `POST /api/v1/demo/jobs/pool-refill` — warm pool (`X-Demo-Job-Secret`)
- `POST /api/v1/demo/jobs/cleanup` — expired demos + guest auth user deletion (existing)