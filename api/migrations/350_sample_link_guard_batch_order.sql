-- P03B: link guard must see write batch before sample_tag_row_before sets sample_batch_id.
begin;

create or replace function public.sample_link_guard() returns trigger
language plpgsql as $$
declare
  parent_tbl text := TG_ARGV[0];
  fk_col text := TG_ARGV[1];
  parent_pk text := coalesce(TG_ARGV[2], 'id');
  ref_val bigint;
  child_batch bigint;
  parent_batch bigint;
  shared_parents text[] := array[
    'tenants','users','fin_accounts','quo_tax_types','tenant_settings',
    'tenant_modules','inv_units','tenant_standard_field_settings','tenant_branding'
  ];
begin
  if TG_TABLE_NAME = any(shared_parents) then
    return new;
  end if;
  child_batch := coalesce(
    new.sample_batch_id,
    nullif(current_setting('app.sample_write_batch', true), '')::bigint
  );
  execute format('select ($1).%I', fk_col) into ref_val using new;
  if ref_val is null then
    return new;
  end if;
  if parent_tbl = any(shared_parents) then
    return new;
  end if;
  execute format(
    'select sample_batch_id from public.%I where %I = $1',
    parent_tbl, parent_pk) into parent_batch using ref_val;
  if child_batch is null and parent_batch is not null then
    raise exception 'SAMPLE_LINK_BLOCKED' using errcode = 'SMP01';
  end if;
  if child_batch is not null and parent_batch is null then
    raise exception 'SAMPLE_LINK_BLOCKED' using errcode = 'SMP01';
  end if;
  if child_batch is not null and parent_batch is not null and child_batch is distinct from parent_batch then
    raise exception 'SAMPLE_LINK_BLOCKED' using errcode = 'SMP01';
  end if;
  return new;
end;
$$;

commit;