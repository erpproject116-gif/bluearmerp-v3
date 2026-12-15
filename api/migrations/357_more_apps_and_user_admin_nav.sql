-- Run the More Apps enable again, and restore User Management.
-- 356 only updated tenants with status = 'active' and did not touch
-- user_management. This covers every company that can still sign in,
-- including the operator company, and gives store admin the Module & Features permission.
begin;

insert into public.tenant_modules (tenant_id, module_code, is_enabled, enabled_at, disabled_at)
select t.id, m.module_code, true, now(), null
from public.tenants t
cross join (
  values
    ('crm'),
    ('booking'),
    ('comms'),
    ('operations'),
    ('sop'),
    ('cms'),
    ('okr'),
    ('quality'),
    ('support'),
    ('pos'),
    ('hr'),
    ('user_management')
) as m(module_code)
where t.status not in ('suspended', 'cancelled')
  and exists (
    select 1
    from public.module_registry mr
    where mr.module_code = m.module_code
  )
on conflict (tenant_id, module_code) do update
set is_enabled = true,
    enabled_at = coalesce(public.tenant_modules.enabled_at, now()),
    disabled_at = null;

insert into public.tenant_role_permissions (tenant_id, role_code, permission_code, access_level)
select t.id, 'store_admin', pr.permission_code, 'write'
from public.tenants t
join public.tenant_roles tr
  on tr.tenant_id = t.id and tr.role_code = 'store_admin'
cross join public.permission_registry pr
where t.status not in ('suspended', 'cancelled')
  and (
    pr.module_code in (
      'crm',
      'booking',
      'comms',
      'operations',
      'sop',
      'cms',
      'okr',
      'quality',
      'support',
      'pos',
      'hr',
      'user_management'
    )
    or pr.permission_code = 'settings.tenant_modules'
  )
on conflict (tenant_id, role_code, permission_code) do update
set access_level = excluded.access_level;

commit;
