do $$ begin
  if nullif(current_setting('app.demo_tenant', true), '') is null then
    raise exception 'demo seed: app.demo_tenant not set';
  end if;
  if not exists (select 1 from public.tenants t
     where t.id = current_setting('app.demo_tenant')::bigint and t.is_demo) then
    raise exception 'demo seed: target tenant is not a demo tenant';
  end if;
end $$;

-- Verify demo quotation seed counts for target demo tenant (via app.demo_tenant).
select 'quo_quotations' as entity, count(*)::bigint as total
from public.quo_quotations q
join public.tenants t on t.id = q.tenant_id
where t.id = current_setting('app.demo_tenant')::bigint and q.deleted_at is null
union all
select 'quo_quotation_lines', count(*)::bigint
from public.quo_quotation_lines ln
join public.quo_quotations q on q.id = ln.quotation_id
join public.tenants t on t.id = q.tenant_id
where t.id = current_setting('app.demo_tenant')::bigint and q.deleted_at is null
union all
select 'quo_tax_types (active)', count(*)::bigint
from public.quo_tax_types tt
join public.tenants t on t.id = tt.tenant_id
where t.id = current_setting('app.demo_tenant')::bigint and tt.deleted_at is null and tt.status = 'active';

select q.reference_no, q.progress_status, p.company_name, q.grand_total::text
from public.quo_quotations q
join public.tenants t on t.id = q.tenant_id
join public.inv_partners p on p.id = q.partner_id
where t.id = current_setting('app.demo_tenant')::bigint and q.deleted_at is null
order by q.order_date desc, q.date_seq desc;