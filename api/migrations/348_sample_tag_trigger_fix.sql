-- Fix sample_tag_row_after PK extraction (record field access via JSON).
begin;

create or replace function public.sample_tag_row_after()
returns trigger
language plpgsql
as $$
declare
  batch_id bigint;
  pk_col text := coalesce(TG_ARGV[0], 'id');
  rid text;
  payload jsonb;
begin
  batch_id := nullif(current_setting('app.sample_write_batch', true), '')::bigint;
  if batch_id is null then
    return new;
  end if;
  payload := to_jsonb(new);
  rid := payload ->> pk_col;
  if rid is null or rid = '' then
    return new;
  end if;
  insert into public.sample_batch_rows (batch_id, table_name, row_id)
  values (batch_id, TG_TABLE_NAME, rid)
  on conflict do nothing;
  return new;
end;
$$;

commit;