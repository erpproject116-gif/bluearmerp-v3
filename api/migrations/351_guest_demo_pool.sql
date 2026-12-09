-- P07: one-click guest demo pool (demo_kind, pool_status, anchor date for Manila freshness).
begin;

alter table public.tenants
  add column if not exists demo_kind text,
  add column if not exists pool_status text,
  add column if not exists guest_pool_anchor_date date,
  add column if not exists guest_auth_user_id uuid;

alter table public.tenants drop constraint if exists tenants_demo_kind_check;
alter table public.tenants add constraint tenants_demo_kind_check
  check (demo_kind is null or demo_kind in ('email', 'guest'));

alter table public.tenants drop constraint if exists tenants_pool_status_check;
alter table public.tenants add constraint tenants_pool_status_check
  check (
    pool_status is null
    or pool_status in ('warming', 'ready', 'claimed', 'expired')
  );

create index if not exists tenants_guest_pool_ready_idx
  on public.tenants (guest_pool_anchor_date, id)
  where demo_kind = 'guest' and pool_status = 'ready';

create index if not exists tenants_guest_pool_kind_status_idx
  on public.tenants (demo_kind, pool_status)
  where demo_kind = 'guest';

commit;