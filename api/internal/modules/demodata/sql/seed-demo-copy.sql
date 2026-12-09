-- Per-industry transactional copy overlay — BASE (no-op).
-- Industry folders (retail/pharmacy/restaurant) override this file to re-theme the
-- printed narrative (quotation validity/terms/notes, payment terms) on seeded
-- documents. Manufacturing and legacy/unspecified tenants keep the original base
-- document copy, so this base file intentionally does nothing.
do $$ begin
  if nullif(current_setting('app.demo_tenant', true), '') is null then
    raise exception 'demo seed: app.demo_tenant not set';
  end if;
  if not exists (select 1 from public.tenants t
     where t.id = current_setting('app.demo_tenant')::bigint and t.is_demo) then
    raise exception 'demo seed: target tenant is not a demo tenant';
  end if;
end $$;

begin;

do $$
begin
  raise notice 'seed-demo-copy: base no-op (default document copy retained)';
end $$;
commit;
