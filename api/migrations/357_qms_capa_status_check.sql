-- CAPA statuses mirror NCR: open / in_review / closed.
begin;

update public.qms_capa_records
set status = 'open'
where status is null
   or trim(status) = ''
   or lower(trim(status)) not in ('open', 'in_review', 'closed');

update public.qms_capa_records
set status = lower(trim(status))
where status is distinct from lower(trim(status));

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'qms_capa_records_status_check'
  ) then
    alter table public.qms_capa_records
      add constraint qms_capa_records_status_check
      check (status in ('open', 'in_review', 'closed'));
  end if;
end $$;

commit;
