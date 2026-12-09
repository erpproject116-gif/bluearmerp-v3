do $$ begin
  if nullif(current_setting('app.demo_tenant', true), '') is null then
    raise exception 'demo seed: app.demo_tenant not set';
  end if;
  if not exists (select 1 from public.tenants t
     where t.id = current_setting('app.demo_tenant')::bigint and t.is_demo) then
    raise exception 'demo seed: target tenant is not a demo tenant';
  end if;
end $$;

-- Verify demo inventory seed counts for target demo tenant (via app.demo_tenant).
select t.company_code, 'partners' as entity, count(*)::bigint as row_count
from public.inv_partners p
join public.tenants t on t.id = p.tenant_id
where t.id = current_setting('app.demo_tenant')::bigint and p.deleted_at is null
group by t.company_code
union all
select t.company_code, 'locations', count(*)::bigint
from public.inv_locations l
join public.tenants t on t.id = l.tenant_id
where t.id = current_setting('app.demo_tenant')::bigint and l.deleted_at is null
group by t.company_code
union all
select t.company_code, 'projects', count(*)::bigint
from public.inv_projects p
join public.tenants t on t.id = p.tenant_id
where t.id = current_setting('app.demo_tenant')::bigint and p.deleted_at is null
group by t.company_code
union all
select t.company_code, 'departments', count(*)::bigint
from public.inv_departments d
join public.tenants t on t.id = d.tenant_id
where t.id = current_setting('app.demo_tenant')::bigint and d.deleted_at is null
group by t.company_code
union all
select t.company_code, 'items', count(*)::bigint
from public.inv_items i
join public.tenants t on t.id = i.tenant_id
where t.id = current_setting('app.demo_tenant')::bigint and i.deleted_at is null
group by t.company_code
order by company_code, entity;