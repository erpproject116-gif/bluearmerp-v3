-- P09: track demo expiry reminder emails (11 / 4 / 1 days left).
create table if not exists public.demo_reminders (
  id bigserial primary key,
  demo_signup_id bigint not null references public.demo_signups (id) on delete cascade,
  tier smallint not null check (tier in (11, 4, 1)),
  sent_at timestamptz not null default now(),
  unique (demo_signup_id, tier)
);

create index if not exists idx_demo_reminders_signup on public.demo_reminders (demo_signup_id);