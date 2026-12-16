-- Baiko agent v2: copilot.use (read = ask, write = approve drafts).
-- Grant write to every existing role that already has any module read, so nobody loses Baiko on day one.
begin;
set local lock_timeout = '5s';

insert into public.permission_registry (permission_code, module_code, feature_key, label, sort_order)
values ('copilot.use', 'dashboard', 'baiko', 'Baiko assistant', 58)
on conflict (permission_code) do nothing;

insert into public.tenant_role_permissions (tenant_id, role_code, permission_code, access_level)
select distinct tr.tenant_id, tr.role_code, 'copilot.use', 'write'
from public.tenant_roles tr
where exists (
  select 1
  from public.tenant_role_permissions p
  where p.tenant_id = tr.tenant_id
    and p.role_code = tr.role_code
    and p.access_level in ('read', 'write')
)
on conflict (tenant_id, role_code, permission_code) do update
set access_level = excluded.access_level;

commit;
