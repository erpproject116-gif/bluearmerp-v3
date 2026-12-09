-- P03B: central sample guard (RLS + link guards). Generated; re-run script after TaggedTables changes.
begin;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'bluearm_app') then
    create role bluearm_app nologin nobypassrls;
  end if;
end $$;
grant bluearm_app to postgres;
grant usage on schema public to bluearm_app;
grant select, insert, update, delete on all tables in schema public to bluearm_app;
grant usage, select on all sequences in schema public to bluearm_app;
grant execute on all functions in schema public to bluearm_app;
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to bluearm_app;
alter default privileges for role postgres in schema public
  grant usage, select on sequences to bluearm_app;
alter default privileges for role postgres in schema public
  grant execute on functions to bluearm_app;

create or replace function public.sample_link_guard() returns trigger
language plpgsql as $$
declare
  parent_tbl text := TG_ARGV[0];
  fk_col text := TG_ARGV[1];
  parent_pk text := coalesce(TG_ARGV[2], 'id');
  ref_val bigint;
  child_batch bigint;
  parent_batch bigint;
  shared_parents text[] := array['fin_accounts','inv_units','quo_tax_types','tenant_branding','tenant_modules','tenant_settings','tenant_standard_field_settings','tenants','users'];
begin
  if TG_TABLE_NAME = any(shared_parents) then
    return new;
  end if;
  child_batch := new.sample_batch_id;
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

alter table public.approval_requests enable row level security;
drop policy if exists bluearm_app_all on public.approval_requests;
create policy bluearm_app_all on public.approval_requests as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.approval_requests;
create policy sample_world on public.approval_requests as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.book_bookings enable row level security;
drop policy if exists bluearm_app_all on public.book_bookings;
create policy bluearm_app_all on public.book_bookings as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.book_bookings;
create policy sample_world on public.book_bookings as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.chat_channel_members enable row level security;
drop policy if exists bluearm_app_all on public.chat_channel_members;
create policy bluearm_app_all on public.chat_channel_members as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.chat_channel_members;
create policy sample_world on public.chat_channel_members as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.chat_channels enable row level security;
drop policy if exists bluearm_app_all on public.chat_channels;
create policy bluearm_app_all on public.chat_channels as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.chat_channels;
create policy sample_world on public.chat_channels as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.chat_message_links enable row level security;
drop policy if exists bluearm_app_all on public.chat_message_links;
create policy bluearm_app_all on public.chat_message_links as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.chat_message_links;
create policy sample_world on public.chat_message_links as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.chat_messages enable row level security;
drop policy if exists bluearm_app_all on public.chat_messages;
create policy bluearm_app_all on public.chat_messages as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.chat_messages;
create policy sample_world on public.chat_messages as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.com_email_templates enable row level security;
drop policy if exists bluearm_app_all on public.com_email_templates;
create policy bluearm_app_all on public.com_email_templates as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.com_email_templates;
create policy sample_world on public.com_email_templates as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.com_mail_messages enable row level security;
drop policy if exists bluearm_app_all on public.com_mail_messages;
create policy bluearm_app_all on public.com_mail_messages as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.com_mail_messages;
create policy sample_world on public.com_mail_messages as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.com_sent_messages enable row level security;
drop policy if exists bluearm_app_all on public.com_sent_messages;
create policy bluearm_app_all on public.com_sent_messages as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.com_sent_messages;
create policy sample_world on public.com_sent_messages as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.com_thread_links enable row level security;
drop policy if exists bluearm_app_all on public.com_thread_links;
create policy bluearm_app_all on public.com_thread_links as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.com_thread_links;
create policy sample_world on public.com_thread_links as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.crm_alert_rules enable row level security;
drop policy if exists bluearm_app_all on public.crm_alert_rules;
create policy bluearm_app_all on public.crm_alert_rules as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.crm_alert_rules;
create policy sample_world on public.crm_alert_rules as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.crm_follow_up_tasks enable row level security;
drop policy if exists bluearm_app_all on public.crm_follow_up_tasks;
create policy bluearm_app_all on public.crm_follow_up_tasks as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.crm_follow_up_tasks;
create policy sample_world on public.crm_follow_up_tasks as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.crm_leads enable row level security;
drop policy if exists bluearm_app_all on public.crm_leads;
create policy bluearm_app_all on public.crm_leads as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.crm_leads;
create policy sample_world on public.crm_leads as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.crm_notifications enable row level security;
drop policy if exists bluearm_app_all on public.crm_notifications;
create policy bluearm_app_all on public.crm_notifications as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.crm_notifications;
create policy sample_world on public.crm_notifications as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.crm_opportunities enable row level security;
drop policy if exists bluearm_app_all on public.crm_opportunities;
create policy bluearm_app_all on public.crm_opportunities as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.crm_opportunities;
create policy sample_world on public.crm_opportunities as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.crm_warranty_assets enable row level security;
drop policy if exists bluearm_app_all on public.crm_warranty_assets;
create policy bluearm_app_all on public.crm_warranty_assets as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.crm_warranty_assets;
create policy sample_world on public.crm_warranty_assets as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.dl_delivery_trips enable row level security;
drop policy if exists bluearm_app_all on public.dl_delivery_trips;
create policy bluearm_app_all on public.dl_delivery_trips as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.dl_delivery_trips;
create policy sample_world on public.dl_delivery_trips as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.dr_delivery_receipt_lines enable row level security;
drop policy if exists bluearm_app_all on public.dr_delivery_receipt_lines;
create policy bluearm_app_all on public.dr_delivery_receipt_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.dr_delivery_receipt_lines;
create policy sample_world on public.dr_delivery_receipt_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.dr_delivery_receipts enable row level security;
drop policy if exists bluearm_app_all on public.dr_delivery_receipts;
create policy bluearm_app_all on public.dr_delivery_receipts as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.dr_delivery_receipts;
create policy sample_world on public.dr_delivery_receipts as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_accounts enable row level security;
drop policy if exists bluearm_app_all on public.fin_accounts;
create policy bluearm_app_all on public.fin_accounts as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_accounts;
create policy sample_world on public.fin_accounts as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_bank_accounts enable row level security;
drop policy if exists bluearm_app_all on public.fin_bank_accounts;
create policy bluearm_app_all on public.fin_bank_accounts as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_bank_accounts;
create policy sample_world on public.fin_bank_accounts as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_bank_statement_lines enable row level security;
drop policy if exists bluearm_app_all on public.fin_bank_statement_lines;
create policy bluearm_app_all on public.fin_bank_statement_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_bank_statement_lines;
create policy sample_world on public.fin_bank_statement_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_bir_2307_certificates enable row level security;
drop policy if exists bluearm_app_all on public.fin_bir_2307_certificates;
create policy bluearm_app_all on public.fin_bir_2307_certificates as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_bir_2307_certificates;
create policy sample_world on public.fin_bir_2307_certificates as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_bir_vat_workpaper enable row level security;
drop policy if exists bluearm_app_all on public.fin_bir_vat_workpaper;
create policy bluearm_app_all on public.fin_bir_vat_workpaper as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_bir_vat_workpaper;
create policy sample_world on public.fin_bir_vat_workpaper as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_budget_headers enable row level security;
drop policy if exists bluearm_app_all on public.fin_budget_headers;
create policy bluearm_app_all on public.fin_budget_headers as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_budget_headers;
create policy sample_world on public.fin_budget_headers as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_budget_lines enable row level security;
drop policy if exists bluearm_app_all on public.fin_budget_lines;
create policy bluearm_app_all on public.fin_budget_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_budget_lines;
create policy sample_world on public.fin_budget_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_credit_note_lines enable row level security;
drop policy if exists bluearm_app_all on public.fin_credit_note_lines;
create policy bluearm_app_all on public.fin_credit_note_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_credit_note_lines;
create policy sample_world on public.fin_credit_note_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_credit_notes enable row level security;
drop policy if exists bluearm_app_all on public.fin_credit_notes;
create policy bluearm_app_all on public.fin_credit_notes as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_credit_notes;
create policy sample_world on public.fin_credit_notes as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_depreciation_runs enable row level security;
drop policy if exists bluearm_app_all on public.fin_depreciation_runs;
create policy bluearm_app_all on public.fin_depreciation_runs as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_depreciation_runs;
create policy sample_world on public.fin_depreciation_runs as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_expenses enable row level security;
drop policy if exists bluearm_app_all on public.fin_expenses;
create policy bluearm_app_all on public.fin_expenses as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_expenses;
create policy sample_world on public.fin_expenses as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_fiscal_periods enable row level security;
drop policy if exists bluearm_app_all on public.fin_fiscal_periods;
create policy bluearm_app_all on public.fin_fiscal_periods as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_fiscal_periods;
create policy sample_world on public.fin_fiscal_periods as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_fiscal_years enable row level security;
drop policy if exists bluearm_app_all on public.fin_fiscal_years;
create policy bluearm_app_all on public.fin_fiscal_years as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_fiscal_years;
create policy sample_world on public.fin_fiscal_years as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_fixed_assets enable row level security;
drop policy if exists bluearm_app_all on public.fin_fixed_assets;
create policy bluearm_app_all on public.fin_fixed_assets as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_fixed_assets;
create policy sample_world on public.fin_fixed_assets as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_journal_entries enable row level security;
drop policy if exists bluearm_app_all on public.fin_journal_entries;
create policy bluearm_app_all on public.fin_journal_entries as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_journal_entries;
create policy sample_world on public.fin_journal_entries as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_journal_entry_lines enable row level security;
drop policy if exists bluearm_app_all on public.fin_journal_entry_lines;
create policy bluearm_app_all on public.fin_journal_entry_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_journal_entry_lines;
create policy sample_world on public.fin_journal_entry_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_official_receipts enable row level security;
drop policy if exists bluearm_app_all on public.fin_official_receipts;
create policy bluearm_app_all on public.fin_official_receipts as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_official_receipts;
create policy sample_world on public.fin_official_receipts as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_payment_applications enable row level security;
drop policy if exists bluearm_app_all on public.fin_payment_applications;
create policy bluearm_app_all on public.fin_payment_applications as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_payment_applications;
create policy sample_world on public.fin_payment_applications as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_payment_vouchers enable row level security;
drop policy if exists bluearm_app_all on public.fin_payment_vouchers;
create policy bluearm_app_all on public.fin_payment_vouchers as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_payment_vouchers;
create policy sample_world on public.fin_payment_vouchers as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_receipt_applications enable row level security;
drop policy if exists bluearm_app_all on public.fin_receipt_applications;
create policy bluearm_app_all on public.fin_receipt_applications as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_receipt_applications;
create policy sample_world on public.fin_receipt_applications as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_receipt_journal_lines enable row level security;
drop policy if exists bluearm_app_all on public.fin_receipt_journal_lines;
create policy bluearm_app_all on public.fin_receipt_journal_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_receipt_journal_lines;
create policy sample_world on public.fin_receipt_journal_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_recurring_expenses enable row level security;
drop policy if exists bluearm_app_all on public.fin_recurring_expenses;
create policy bluearm_app_all on public.fin_recurring_expenses as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_recurring_expenses;
create policy sample_world on public.fin_recurring_expenses as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_recurring_invoices enable row level security;
drop policy if exists bluearm_app_all on public.fin_recurring_invoices;
create policy bluearm_app_all on public.fin_recurring_invoices as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_recurring_invoices;
create policy sample_world on public.fin_recurring_invoices as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_supplier_invoice_lines enable row level security;
drop policy if exists bluearm_app_all on public.fin_supplier_invoice_lines;
create policy bluearm_app_all on public.fin_supplier_invoice_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_supplier_invoice_lines;
create policy sample_world on public.fin_supplier_invoice_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_supplier_invoices enable row level security;
drop policy if exists bluearm_app_all on public.fin_supplier_invoices;
create policy bluearm_app_all on public.fin_supplier_invoices as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_supplier_invoices;
create policy sample_world on public.fin_supplier_invoices as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_vendor_credits enable row level security;
drop policy if exists bluearm_app_all on public.fin_vendor_credits;
create policy bluearm_app_all on public.fin_vendor_credits as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_vendor_credits;
create policy sample_world on public.fin_vendor_credits as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_withholding_tax_codes enable row level security;
drop policy if exists bluearm_app_all on public.fin_withholding_tax_codes;
create policy bluearm_app_all on public.fin_withholding_tax_codes as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_withholding_tax_codes;
create policy sample_world on public.fin_withholding_tax_codes as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.fin_withholding_tax_lines enable row level security;
drop policy if exists bluearm_app_all on public.fin_withholding_tax_lines;
create policy bluearm_app_all on public.fin_withholding_tax_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.fin_withholding_tax_lines;
create policy sample_world on public.fin_withholding_tax_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.gr_goods_receipt_line_lots enable row level security;
drop policy if exists bluearm_app_all on public.gr_goods_receipt_line_lots;
create policy bluearm_app_all on public.gr_goods_receipt_line_lots as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.gr_goods_receipt_line_lots;
create policy sample_world on public.gr_goods_receipt_line_lots as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.gr_goods_receipt_lines enable row level security;
drop policy if exists bluearm_app_all on public.gr_goods_receipt_lines;
create policy bluearm_app_all on public.gr_goods_receipt_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.gr_goods_receipt_lines;
create policy sample_world on public.gr_goods_receipt_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.gr_goods_receipt_serials enable row level security;
drop policy if exists bluearm_app_all on public.gr_goods_receipt_serials;
create policy bluearm_app_all on public.gr_goods_receipt_serials as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.gr_goods_receipt_serials;
create policy sample_world on public.gr_goods_receipt_serials as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.gr_goods_receipt_slip_lines enable row level security;
drop policy if exists bluearm_app_all on public.gr_goods_receipt_slip_lines;
create policy bluearm_app_all on public.gr_goods_receipt_slip_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.gr_goods_receipt_slip_lines;
create policy sample_world on public.gr_goods_receipt_slip_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.gr_goods_receipts enable row level security;
drop policy if exists bluearm_app_all on public.gr_goods_receipts;
create policy bluearm_app_all on public.gr_goods_receipts as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.gr_goods_receipts;
create policy sample_world on public.gr_goods_receipts as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.hr_dtr_entries enable row level security;
drop policy if exists bluearm_app_all on public.hr_dtr_entries;
create policy bluearm_app_all on public.hr_dtr_entries as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.hr_dtr_entries;
create policy sample_world on public.hr_dtr_entries as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.hr_employees enable row level security;
drop policy if exists bluearm_app_all on public.hr_employees;
create policy bluearm_app_all on public.hr_employees as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.hr_employees;
create policy sample_world on public.hr_employees as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.hr_holidays enable row level security;
drop policy if exists bluearm_app_all on public.hr_holidays;
create policy bluearm_app_all on public.hr_holidays as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.hr_holidays;
create policy sample_world on public.hr_holidays as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.hr_leave_balances enable row level security;
drop policy if exists bluearm_app_all on public.hr_leave_balances;
create policy bluearm_app_all on public.hr_leave_balances as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.hr_leave_balances;
create policy sample_world on public.hr_leave_balances as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.hr_leave_requests enable row level security;
drop policy if exists bluearm_app_all on public.hr_leave_requests;
create policy bluearm_app_all on public.hr_leave_requests as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.hr_leave_requests;
create policy sample_world on public.hr_leave_requests as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.hr_pay_periods enable row level security;
drop policy if exists bluearm_app_all on public.hr_pay_periods;
create policy bluearm_app_all on public.hr_pay_periods as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.hr_pay_periods;
create policy sample_world on public.hr_pay_periods as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.hr_payslip_lines enable row level security;
drop policy if exists bluearm_app_all on public.hr_payslip_lines;
create policy bluearm_app_all on public.hr_payslip_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.hr_payslip_lines;
create policy sample_world on public.hr_payslip_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.hr_payslips enable row level security;
drop policy if exists bluearm_app_all on public.hr_payslips;
create policy bluearm_app_all on public.hr_payslips as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.hr_payslips;
create policy sample_world on public.hr_payslips as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.hr_remittance_batches enable row level security;
drop policy if exists bluearm_app_all on public.hr_remittance_batches;
create policy bluearm_app_all on public.hr_remittance_batches as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.hr_remittance_batches;
create policy sample_world on public.hr_remittance_batches as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.hr_time_punches enable row level security;
drop policy if exists bluearm_app_all on public.hr_time_punches;
create policy bluearm_app_all on public.hr_time_punches as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.hr_time_punches;
create policy sample_world on public.hr_time_punches as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_departments enable row level security;
drop policy if exists bluearm_app_all on public.inv_departments;
create policy bluearm_app_all on public.inv_departments as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_departments;
create policy sample_world on public.inv_departments as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_item_categories enable row level security;
drop policy if exists bluearm_app_all on public.inv_item_categories;
create policy bluearm_app_all on public.inv_item_categories as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_item_categories;
create policy sample_world on public.inv_item_categories as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_item_location_balances enable row level security;
drop policy if exists bluearm_app_all on public.inv_item_location_balances;
create policy bluearm_app_all on public.inv_item_location_balances as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_item_location_balances;
create policy sample_world on public.inv_item_location_balances as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_items enable row level security;
drop policy if exists bluearm_app_all on public.inv_items;
create policy bluearm_app_all on public.inv_items as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_items;
create policy sample_world on public.inv_items as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_locations enable row level security;
drop policy if exists bluearm_app_all on public.inv_locations;
create policy bluearm_app_all on public.inv_locations as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_locations;
create policy sample_world on public.inv_locations as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_lot_batches enable row level security;
drop policy if exists bluearm_app_all on public.inv_lot_batches;
create policy bluearm_app_all on public.inv_lot_batches as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_lot_batches;
create policy sample_world on public.inv_lot_batches as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_partners enable row level security;
drop policy if exists bluearm_app_all on public.inv_partners;
create policy bluearm_app_all on public.inv_partners as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_partners;
create policy sample_world on public.inv_partners as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_price_list_items enable row level security;
drop policy if exists bluearm_app_all on public.inv_price_list_items;
create policy bluearm_app_all on public.inv_price_list_items as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_price_list_items;
create policy sample_world on public.inv_price_list_items as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_price_lists enable row level security;
drop policy if exists bluearm_app_all on public.inv_price_lists;
create policy bluearm_app_all on public.inv_price_lists as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_price_lists;
create policy sample_world on public.inv_price_lists as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_projects enable row level security;
drop policy if exists bluearm_app_all on public.inv_projects;
create policy bluearm_app_all on public.inv_projects as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_projects;
create policy sample_world on public.inv_projects as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_repair_order_lines enable row level security;
drop policy if exists bluearm_app_all on public.inv_repair_order_lines;
create policy bluearm_app_all on public.inv_repair_order_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_repair_order_lines;
create policy sample_world on public.inv_repair_order_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_repair_orders enable row level security;
drop policy if exists bluearm_app_all on public.inv_repair_orders;
create policy bluearm_app_all on public.inv_repair_orders as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_repair_orders;
create policy sample_world on public.inv_repair_orders as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_serial_events enable row level security;
drop policy if exists bluearm_app_all on public.inv_serial_events;
create policy bluearm_app_all on public.inv_serial_events as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_serial_events;
create policy sample_world on public.inv_serial_events as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_serial_unit_sales_lines enable row level security;
drop policy if exists bluearm_app_all on public.inv_serial_unit_sales_lines;
create policy bluearm_app_all on public.inv_serial_unit_sales_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_serial_unit_sales_lines;
create policy sample_world on public.inv_serial_unit_sales_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_serial_units enable row level security;
drop policy if exists bluearm_app_all on public.inv_serial_units;
create policy bluearm_app_all on public.inv_serial_units as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_serial_units;
create policy sample_world on public.inv_serial_units as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_stock_adjustment_requests enable row level security;
drop policy if exists bluearm_app_all on public.inv_stock_adjustment_requests;
create policy bluearm_app_all on public.inv_stock_adjustment_requests as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_stock_adjustment_requests;
create policy sample_world on public.inv_stock_adjustment_requests as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_stock_entries enable row level security;
drop policy if exists bluearm_app_all on public.inv_stock_entries;
create policy bluearm_app_all on public.inv_stock_entries as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_stock_entries;
create policy sample_world on public.inv_stock_entries as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_stock_entry_lines enable row level security;
drop policy if exists bluearm_app_all on public.inv_stock_entry_lines;
create policy bluearm_app_all on public.inv_stock_entry_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_stock_entry_lines;
create policy sample_world on public.inv_stock_entry_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.inv_stock_movements enable row level security;
drop policy if exists bluearm_app_all on public.inv_stock_movements;
create policy bluearm_app_all on public.inv_stock_movements as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.inv_stock_movements;
create policy sample_world on public.inv_stock_movements as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.job_cost_projects enable row level security;
drop policy if exists bluearm_app_all on public.job_cost_projects;
create policy bluearm_app_all on public.job_cost_projects as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.job_cost_projects;
create policy sample_world on public.job_cost_projects as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.mfg_bom_lines enable row level security;
drop policy if exists bluearm_app_all on public.mfg_bom_lines;
create policy bluearm_app_all on public.mfg_bom_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.mfg_bom_lines;
create policy sample_world on public.mfg_bom_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.mfg_boms enable row level security;
drop policy if exists bluearm_app_all on public.mfg_boms;
create policy bluearm_app_all on public.mfg_boms as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.mfg_boms;
create policy sample_world on public.mfg_boms as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.mfg_work_orders enable row level security;
drop policy if exists bluearm_app_all on public.mfg_work_orders;
create policy bluearm_app_all on public.mfg_work_orders as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.mfg_work_orders;
create policy sample_world on public.mfg_work_orders as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.po_purchase_order_lines enable row level security;
drop policy if exists bluearm_app_all on public.po_purchase_order_lines;
create policy bluearm_app_all on public.po_purchase_order_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.po_purchase_order_lines;
create policy sample_world on public.po_purchase_order_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.po_purchase_orders enable row level security;
drop policy if exists bluearm_app_all on public.po_purchase_orders;
create policy bluearm_app_all on public.po_purchase_orders as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.po_purchase_orders;
create policy sample_world on public.po_purchase_orders as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.pos_cash_movements enable row level security;
drop policy if exists bluearm_app_all on public.pos_cash_movements;
create policy bluearm_app_all on public.pos_cash_movements as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.pos_cash_movements;
create policy sample_world on public.pos_cash_movements as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.pos_sessions enable row level security;
drop policy if exists bluearm_app_all on public.pos_sessions;
create policy bluearm_app_all on public.pos_sessions as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.pos_sessions;
create policy sample_world on public.pos_sessions as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.pos_settings enable row level security;
drop policy if exists bluearm_app_all on public.pos_settings;
create policy bluearm_app_all on public.pos_settings as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.pos_settings;
create policy sample_world on public.pos_settings as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.pos_tenders enable row level security;
drop policy if exists bluearm_app_all on public.pos_tenders;
create policy bluearm_app_all on public.pos_tenders as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.pos_tenders;
create policy sample_world on public.pos_tenders as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.pr_approvals enable row level security;
drop policy if exists bluearm_app_all on public.pr_approvals;
create policy bluearm_app_all on public.pr_approvals as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.pr_approvals;
create policy sample_world on public.pr_approvals as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.pr_purchase_request_lines enable row level security;
drop policy if exists bluearm_app_all on public.pr_purchase_request_lines;
create policy bluearm_app_all on public.pr_purchase_request_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.pr_purchase_request_lines;
create policy sample_world on public.pr_purchase_request_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.pr_purchase_request_slip_lines enable row level security;
drop policy if exists bluearm_app_all on public.pr_purchase_request_slip_lines;
create policy bluearm_app_all on public.pr_purchase_request_slip_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.pr_purchase_request_slip_lines;
create policy sample_world on public.pr_purchase_request_slip_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.pr_purchase_requests enable row level security;
drop policy if exists bluearm_app_all on public.pr_purchase_requests;
create policy bluearm_app_all on public.pr_purchase_requests as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.pr_purchase_requests;
create policy sample_world on public.pr_purchase_requests as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.prt_purchase_returns enable row level security;
drop policy if exists bluearm_app_all on public.prt_purchase_returns;
create policy bluearm_app_all on public.prt_purchase_returns as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.prt_purchase_returns;
create policy sample_world on public.prt_purchase_returns as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.qms_ncrs enable row level security;
drop policy if exists bluearm_app_all on public.qms_ncrs;
create policy bluearm_app_all on public.qms_ncrs as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.qms_ncrs;
create policy sample_world on public.qms_ncrs as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.quo_currencies enable row level security;
drop policy if exists bluearm_app_all on public.quo_currencies;
create policy bluearm_app_all on public.quo_currencies as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.quo_currencies;
create policy sample_world on public.quo_currencies as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.quo_quotation_lines enable row level security;
drop policy if exists bluearm_app_all on public.quo_quotation_lines;
create policy bluearm_app_all on public.quo_quotation_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.quo_quotation_lines;
create policy sample_world on public.quo_quotation_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.quo_quotation_slip_lines enable row level security;
drop policy if exists bluearm_app_all on public.quo_quotation_slip_lines;
create policy bluearm_app_all on public.quo_quotation_slip_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.quo_quotation_slip_lines;
create policy sample_world on public.quo_quotation_slip_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.quo_quotations enable row level security;
drop policy if exists bluearm_app_all on public.quo_quotations;
create policy bluearm_app_all on public.quo_quotations as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.quo_quotations;
create policy sample_world on public.quo_quotations as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.quo_tax_types enable row level security;
drop policy if exists bluearm_app_all on public.quo_tax_types;
create policy bluearm_app_all on public.quo_tax_types as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.quo_tax_types;
create policy sample_world on public.quo_tax_types as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.rfq_requests enable row level security;
drop policy if exists bluearm_app_all on public.rfq_requests;
create policy bluearm_app_all on public.rfq_requests as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.rfq_requests;
create policy sample_world on public.rfq_requests as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.rfq_supplier_quotations enable row level security;
drop policy if exists bluearm_app_all on public.rfq_supplier_quotations;
create policy bluearm_app_all on public.rfq_supplier_quotations as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.rfq_supplier_quotations;
create policy sample_world on public.rfq_supplier_quotations as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.sa_collective_invoice_sales enable row level security;
drop policy if exists bluearm_app_all on public.sa_collective_invoice_sales;
create policy bluearm_app_all on public.sa_collective_invoice_sales as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.sa_collective_invoice_sales;
create policy sample_world on public.sa_collective_invoice_sales as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.sa_collective_invoices enable row level security;
drop policy if exists bluearm_app_all on public.sa_collective_invoices;
create policy bluearm_app_all on public.sa_collective_invoices as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.sa_collective_invoices;
create policy sample_world on public.sa_collective_invoices as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.sa_commission_accruals enable row level security;
drop policy if exists bluearm_app_all on public.sa_commission_accruals;
create policy bluearm_app_all on public.sa_commission_accruals as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.sa_commission_accruals;
create policy sample_world on public.sa_commission_accruals as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.sa_commission_rules enable row level security;
drop policy if exists bluearm_app_all on public.sa_commission_rules;
create policy bluearm_app_all on public.sa_commission_rules as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.sa_commission_rules;
create policy sample_world on public.sa_commission_rules as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.sa_sales enable row level security;
drop policy if exists bluearm_app_all on public.sa_sales;
create policy bluearm_app_all on public.sa_sales as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.sa_sales;
create policy sample_world on public.sa_sales as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.sa_sales_lines enable row level security;
drop policy if exists bluearm_app_all on public.sa_sales_lines;
create policy bluearm_app_all on public.sa_sales_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.sa_sales_lines;
create policy sample_world on public.sa_sales_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.sh_shipping_orders enable row level security;
drop policy if exists bluearm_app_all on public.sh_shipping_orders;
create policy bluearm_app_all on public.sh_shipping_orders as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.sh_shipping_orders;
create policy sample_world on public.sh_shipping_orders as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.so_sales_order_lines enable row level security;
drop policy if exists bluearm_app_all on public.so_sales_order_lines;
create policy bluearm_app_all on public.so_sales_order_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.so_sales_order_lines;
create policy sample_world on public.so_sales_order_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.so_sales_order_release_lines enable row level security;
drop policy if exists bluearm_app_all on public.so_sales_order_release_lines;
create policy bluearm_app_all on public.so_sales_order_release_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.so_sales_order_release_lines;
create policy sample_world on public.so_sales_order_release_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.so_sales_order_slip_lines enable row level security;
drop policy if exists bluearm_app_all on public.so_sales_order_slip_lines;
create policy bluearm_app_all on public.so_sales_order_slip_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.so_sales_order_slip_lines;
create policy sample_world on public.so_sales_order_slip_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.so_sales_orders enable row level security;
drop policy if exists bluearm_app_all on public.so_sales_orders;
create policy bluearm_app_all on public.so_sales_orders as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.so_sales_orders;
create policy sample_world on public.so_sales_orders as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.sr_sales_return_lines enable row level security;
drop policy if exists bluearm_app_all on public.sr_sales_return_lines;
create policy bluearm_app_all on public.sr_sales_return_lines as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.sr_sales_return_lines;
create policy sample_world on public.sr_sales_return_lines as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.sr_sales_returns enable row level security;
drop policy if exists bluearm_app_all on public.sr_sales_returns;
create policy bluearm_app_all on public.sr_sales_returns as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.sr_sales_returns;
create policy sample_world on public.sr_sales_returns as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.svc_jobs enable row level security;
drop policy if exists bluearm_app_all on public.svc_jobs;
create policy bluearm_app_all on public.svc_jobs as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.svc_jobs;
create policy sample_world on public.svc_jobs as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.tenant_code_sequences enable row level security;
drop policy if exists bluearm_app_all on public.tenant_code_sequences;
create policy bluearm_app_all on public.tenant_code_sequences as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.tenant_code_sequences;
create policy sample_world on public.tenant_code_sequences as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.tenant_daily_sequences enable row level security;
drop policy if exists bluearm_app_all on public.tenant_daily_sequences;
create policy bluearm_app_all on public.tenant_daily_sequences as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.tenant_daily_sequences;
create policy sample_world on public.tenant_daily_sequences as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.wm_automation_rules enable row level security;
drop policy if exists bluearm_app_all on public.wm_automation_rules;
create policy bluearm_app_all on public.wm_automation_rules as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.wm_automation_rules;
create policy sample_world on public.wm_automation_rules as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.wm_columns enable row level security;
drop policy if exists bluearm_app_all on public.wm_columns;
create policy bluearm_app_all on public.wm_columns as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.wm_columns;
create policy sample_world on public.wm_columns as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.wm_dashboard_widgets enable row level security;
drop policy if exists bluearm_app_all on public.wm_dashboard_widgets;
create policy bluearm_app_all on public.wm_dashboard_widgets as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.wm_dashboard_widgets;
create policy sample_world on public.wm_dashboard_widgets as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.wm_dashboards enable row level security;
drop policy if exists bluearm_app_all on public.wm_dashboards;
create policy bluearm_app_all on public.wm_dashboards as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.wm_dashboards;
create policy sample_world on public.wm_dashboards as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.wm_work_items enable row level security;
drop policy if exists bluearm_app_all on public.wm_work_items;
create policy bluearm_app_all on public.wm_work_items as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.wm_work_items;
create policy sample_world on public.wm_work_items as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

alter table public.wm_workspaces enable row level security;
drop policy if exists bluearm_app_all on public.wm_workspaces;
create policy bluearm_app_all on public.wm_workspaces as permissive for all to bluearm_app
  using (true) with check (true);
drop policy if exists sample_world on public.wm_workspaces;
create policy sample_world on public.wm_workspaces as restrictive for all to bluearm_app
  using (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end)
  with check (case current_setting('app.sample_view', true)
            when 'engine' then true
            when 'sample' then sample_batch_id is not null
            else sample_batch_id is null end);

drop trigger if exists trg_sample_link_book_bookings_location_id on public.book_bookings;
create trigger trg_sample_link_book_bookings_location_id before insert or update of location_id on public.book_bookings
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_book_bookings_partner_id on public.book_bookings;
create trigger trg_sample_link_book_bookings_partner_id before insert or update of partner_id on public.book_bookings
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_book_bookings_quotation_id on public.book_bookings;
create trigger trg_sample_link_book_bookings_quotation_id before insert or update of quotation_id on public.book_bookings
  for each row execute function public.sample_link_guard('quo_quotations', 'quotation_id', 'id');
drop trigger if exists trg_sample_link_chat_channel_members_channel_id on public.chat_channel_members;
create trigger trg_sample_link_chat_channel_members_channel_id before insert or update of channel_id on public.chat_channel_members
  for each row execute function public.sample_link_guard('chat_channels', 'channel_id', 'id');
drop trigger if exists trg_sample_link_chat_message_links_message_id on public.chat_message_links;
create trigger trg_sample_link_chat_message_links_message_id before insert or update of message_id on public.chat_message_links
  for each row execute function public.sample_link_guard('chat_messages', 'message_id', 'id');
drop trigger if exists trg_sample_link_chat_messages_channel_id on public.chat_messages;
create trigger trg_sample_link_chat_messages_channel_id before insert or update of channel_id on public.chat_messages
  for each row execute function public.sample_link_guard('chat_channels', 'channel_id', 'id');
drop trigger if exists trg_sample_link_chat_messages_forwarded_from_message_id on public.chat_messages;
create trigger trg_sample_link_chat_messages_forwarded_from_message_id before insert or update of forwarded_from_message_id on public.chat_messages
  for each row execute function public.sample_link_guard('chat_messages', 'forwarded_from_message_id', 'id');
drop trigger if exists trg_sample_link_chat_messages_parent_message_id on public.chat_messages;
create trigger trg_sample_link_chat_messages_parent_message_id before insert or update of parent_message_id on public.chat_messages
  for each row execute function public.sample_link_guard('chat_messages', 'parent_message_id', 'id');
drop trigger if exists trg_sample_link_com_mail_messages_sent_message_id on public.com_mail_messages;
create trigger trg_sample_link_com_mail_messages_sent_message_id before insert or update of sent_message_id on public.com_mail_messages
  for each row execute function public.sample_link_guard('com_sent_messages', 'sent_message_id', 'id');
drop trigger if exists trg_sample_link_com_thread_links_sent_message_id on public.com_thread_links;
create trigger trg_sample_link_com_thread_links_sent_message_id before insert or update of sent_message_id on public.com_thread_links
  for each row execute function public.sample_link_guard('com_sent_messages', 'sent_message_id', 'id');
drop trigger if exists trg_sample_link_crm_follow_up_tasks_partner_id on public.crm_follow_up_tasks;
create trigger trg_sample_link_crm_follow_up_tasks_partner_id before insert or update of partner_id on public.crm_follow_up_tasks
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_crm_follow_up_tasks_purchase_request_id on public.crm_follow_up_tasks;
create trigger trg_sample_link_crm_follow_up_tasks_purchase_request_id before insert or update of purchase_request_id on public.crm_follow_up_tasks
  for each row execute function public.sample_link_guard('pr_purchase_requests', 'purchase_request_id', 'id');
drop trigger if exists trg_sample_link_crm_follow_up_tasks_quotation_id on public.crm_follow_up_tasks;
create trigger trg_sample_link_crm_follow_up_tasks_quotation_id before insert or update of quotation_id on public.crm_follow_up_tasks
  for each row execute function public.sample_link_guard('quo_quotations', 'quotation_id', 'id');
drop trigger if exists trg_sample_link_crm_follow_up_tasks_sales_id on public.crm_follow_up_tasks;
create trigger trg_sample_link_crm_follow_up_tasks_sales_id before insert or update of sales_id on public.crm_follow_up_tasks
  for each row execute function public.sample_link_guard('sa_sales', 'sales_id', 'id');
drop trigger if exists trg_sample_link_crm_follow_up_tasks_warranty_asset_id on public.crm_follow_up_tasks;
create trigger trg_sample_link_crm_follow_up_tasks_warranty_asset_id before insert or update of warranty_asset_id on public.crm_follow_up_tasks
  for each row execute function public.sample_link_guard('crm_warranty_assets', 'warranty_asset_id', 'id');
drop trigger if exists trg_sample_link_crm_leads_partner_id on public.crm_leads;
create trigger trg_sample_link_crm_leads_partner_id before insert or update of partner_id on public.crm_leads
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_crm_notifications_rule_id on public.crm_notifications;
create trigger trg_sample_link_crm_notifications_rule_id before insert or update of rule_id on public.crm_notifications
  for each row execute function public.sample_link_guard('crm_alert_rules', 'rule_id', 'id');
drop trigger if exists trg_sample_link_crm_opportunities_lead_id on public.crm_opportunities;
create trigger trg_sample_link_crm_opportunities_lead_id before insert or update of lead_id on public.crm_opportunities
  for each row execute function public.sample_link_guard('crm_leads', 'lead_id', 'id');
drop trigger if exists trg_sample_link_crm_opportunities_partner_id on public.crm_opportunities;
create trigger trg_sample_link_crm_opportunities_partner_id before insert or update of partner_id on public.crm_opportunities
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_crm_opportunities_quotation_id on public.crm_opportunities;
create trigger trg_sample_link_crm_opportunities_quotation_id before insert or update of quotation_id on public.crm_opportunities
  for each row execute function public.sample_link_guard('quo_quotations', 'quotation_id', 'id');
drop trigger if exists trg_sample_link_crm_warranty_assets_goods_receipt_line_id on public.crm_warranty_assets;
create trigger trg_sample_link_crm_warranty_assets_goods_receipt_line_id before insert or update of goods_receipt_line_id on public.crm_warranty_assets
  for each row execute function public.sample_link_guard('gr_goods_receipt_lines', 'goods_receipt_line_id', 'id');
drop trigger if exists trg_sample_link_crm_warranty_assets_item_id on public.crm_warranty_assets;
create trigger trg_sample_link_crm_warranty_assets_item_id before insert or update of item_id on public.crm_warranty_assets
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_crm_warranty_assets_partner_id on public.crm_warranty_assets;
create trigger trg_sample_link_crm_warranty_assets_partner_id before insert or update of partner_id on public.crm_warranty_assets
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_crm_warranty_assets_sales_id on public.crm_warranty_assets;
create trigger trg_sample_link_crm_warranty_assets_sales_id before insert or update of sales_id on public.crm_warranty_assets
  for each row execute function public.sample_link_guard('sa_sales', 'sales_id', 'id');
drop trigger if exists trg_sample_link_crm_warranty_assets_sales_line_id on public.crm_warranty_assets;
create trigger trg_sample_link_crm_warranty_assets_sales_line_id before insert or update of sales_line_id on public.crm_warranty_assets
  for each row execute function public.sample_link_guard('sa_sales_lines', 'sales_line_id', 'id');
drop trigger if exists trg_sample_link_crm_warranty_assets_serial_unit_id on public.crm_warranty_assets;
create trigger trg_sample_link_crm_warranty_assets_serial_unit_id before insert or update of serial_unit_id on public.crm_warranty_assets
  for each row execute function public.sample_link_guard('inv_serial_units', 'serial_unit_id', 'id');
drop trigger if exists trg_sample_link_dr_delivery_receipt_lines_delivery_receipt_id on public.dr_delivery_receipt_lines;
create trigger trg_sample_link_dr_delivery_receipt_lines_delivery_receipt_id before insert or update of delivery_receipt_id on public.dr_delivery_receipt_lines
  for each row execute function public.sample_link_guard('dr_delivery_receipts', 'delivery_receipt_id', 'id');
drop trigger if exists trg_sample_link_dr_delivery_receipt_lines_item_id on public.dr_delivery_receipt_lines;
create trigger trg_sample_link_dr_delivery_receipt_lines_item_id before insert or update of item_id on public.dr_delivery_receipt_lines
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_dr_delivery_receipt_lines_sales_order_line_id on public.dr_delivery_receipt_lines;
create trigger trg_sample_link_dr_delivery_receipt_lines_sales_order_line_id before insert or update of sales_order_line_id on public.dr_delivery_receipt_lines
  for each row execute function public.sample_link_guard('so_sales_order_lines', 'sales_order_line_id', 'id');
drop trigger if exists trg_sample_link_678596522986 on public.dr_delivery_receipt_lines;
create trigger trg_sample_link_678596522986 before insert or update of sales_order_release_line_id on public.dr_delivery_receipt_lines
  for each row execute function public.sample_link_guard('so_sales_order_release_lines', 'sales_order_release_line_id', 'id');
drop trigger if exists trg_sample_link_dr_delivery_receipts_location_id on public.dr_delivery_receipts;
create trigger trg_sample_link_dr_delivery_receipts_location_id before insert or update of location_id on public.dr_delivery_receipts
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_dr_delivery_receipts_partner_id on public.dr_delivery_receipts;
create trigger trg_sample_link_dr_delivery_receipts_partner_id before insert or update of partner_id on public.dr_delivery_receipts
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_dr_delivery_receipts_sales_order_id on public.dr_delivery_receipts;
create trigger trg_sample_link_dr_delivery_receipts_sales_order_id before insert or update of sales_order_id on public.dr_delivery_receipts
  for each row execute function public.sample_link_guard('so_sales_orders', 'sales_order_id', 'id');
drop trigger if exists trg_sample_link_fin_accounts_parent_id on public.fin_accounts;
create trigger trg_sample_link_fin_accounts_parent_id before insert or update of parent_id on public.fin_accounts
  for each row execute function public.sample_link_guard('fin_accounts', 'parent_id', 'id');
drop trigger if exists trg_sample_link_fin_bank_statement_lines_bank_account_id on public.fin_bank_statement_lines;
create trigger trg_sample_link_fin_bank_statement_lines_bank_account_id before insert or update of bank_account_id on public.fin_bank_statement_lines
  for each row execute function public.sample_link_guard('fin_bank_accounts', 'bank_account_id', 'id');
drop trigger if exists trg_sample_link_fin_bir_2307_certificates_payee_partner_id on public.fin_bir_2307_certificates;
create trigger trg_sample_link_fin_bir_2307_certificates_payee_partner_id before insert or update of payee_partner_id on public.fin_bir_2307_certificates
  for each row execute function public.sample_link_guard('inv_partners', 'payee_partner_id', 'id');
drop trigger if exists trg_sample_link_fin_budget_lines_account_id on public.fin_budget_lines;
create trigger trg_sample_link_fin_budget_lines_account_id before insert or update of account_id on public.fin_budget_lines
  for each row execute function public.sample_link_guard('fin_accounts', 'account_id', 'id');
drop trigger if exists trg_sample_link_fin_budget_lines_budget_id on public.fin_budget_lines;
create trigger trg_sample_link_fin_budget_lines_budget_id before insert or update of budget_id on public.fin_budget_lines
  for each row execute function public.sample_link_guard('fin_budget_headers', 'budget_id', 'id');
drop trigger if exists trg_sample_link_fin_budget_lines_department_id on public.fin_budget_lines;
create trigger trg_sample_link_fin_budget_lines_department_id before insert or update of department_id on public.fin_budget_lines
  for each row execute function public.sample_link_guard('inv_departments', 'department_id', 'id');
drop trigger if exists trg_sample_link_fin_budget_lines_project_id on public.fin_budget_lines;
create trigger trg_sample_link_fin_budget_lines_project_id before insert or update of project_id on public.fin_budget_lines
  for each row execute function public.sample_link_guard('inv_projects', 'project_id', 'id');
drop trigger if exists trg_sample_link_fin_credit_note_lines_credit_note_id on public.fin_credit_note_lines;
create trigger trg_sample_link_fin_credit_note_lines_credit_note_id before insert or update of credit_note_id on public.fin_credit_note_lines
  for each row execute function public.sample_link_guard('fin_credit_notes', 'credit_note_id', 'id');
drop trigger if exists trg_sample_link_fin_credit_note_lines_item_id on public.fin_credit_note_lines;
create trigger trg_sample_link_fin_credit_note_lines_item_id before insert or update of item_id on public.fin_credit_note_lines
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_fin_credit_notes_journal_entry_id on public.fin_credit_notes;
create trigger trg_sample_link_fin_credit_notes_journal_entry_id before insert or update of journal_entry_id on public.fin_credit_notes
  for each row execute function public.sample_link_guard('fin_journal_entries', 'journal_entry_id', 'id');
drop trigger if exists trg_sample_link_fin_credit_notes_partner_id on public.fin_credit_notes;
create trigger trg_sample_link_fin_credit_notes_partner_id before insert or update of partner_id on public.fin_credit_notes
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_fin_credit_notes_refund_payment_voucher_id on public.fin_credit_notes;
create trigger trg_sample_link_fin_credit_notes_refund_payment_voucher_id before insert or update of refund_payment_voucher_id on public.fin_credit_notes
  for each row execute function public.sample_link_guard('fin_payment_vouchers', 'refund_payment_voucher_id', 'id');
drop trigger if exists trg_sample_link_fin_credit_notes_source_sales_id on public.fin_credit_notes;
create trigger trg_sample_link_fin_credit_notes_source_sales_id before insert or update of source_sales_id on public.fin_credit_notes
  for each row execute function public.sample_link_guard('sa_sales', 'source_sales_id', 'id');
drop trigger if exists trg_sample_link_fin_credit_notes_source_sales_return_id on public.fin_credit_notes;
create trigger trg_sample_link_fin_credit_notes_source_sales_return_id before insert or update of source_sales_return_id on public.fin_credit_notes
  for each row execute function public.sample_link_guard('sr_sales_returns', 'source_sales_return_id', 'id');
drop trigger if exists trg_sample_link_fin_depreciation_runs_journal_entry_id on public.fin_depreciation_runs;
create trigger trg_sample_link_fin_depreciation_runs_journal_entry_id before insert or update of journal_entry_id on public.fin_depreciation_runs
  for each row execute function public.sample_link_guard('fin_journal_entries', 'journal_entry_id', 'id');
drop trigger if exists trg_sample_link_fin_expenses_journal_entry_id on public.fin_expenses;
create trigger trg_sample_link_fin_expenses_journal_entry_id before insert or update of journal_entry_id on public.fin_expenses
  for each row execute function public.sample_link_guard('fin_journal_entries', 'journal_entry_id', 'id');
drop trigger if exists trg_sample_link_fin_expenses_partner_id on public.fin_expenses;
create trigger trg_sample_link_fin_expenses_partner_id before insert or update of partner_id on public.fin_expenses
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_fin_expenses_recurring_expense_id on public.fin_expenses;
create trigger trg_sample_link_fin_expenses_recurring_expense_id before insert or update of recurring_expense_id on public.fin_expenses
  for each row execute function public.sample_link_guard('fin_recurring_expenses', 'recurring_expense_id', 'id');
drop trigger if exists trg_sample_link_fin_fiscal_periods_fiscal_year_id on public.fin_fiscal_periods;
create trigger trg_sample_link_fin_fiscal_periods_fiscal_year_id before insert or update of fiscal_year_id on public.fin_fiscal_periods
  for each row execute function public.sample_link_guard('fin_fiscal_years', 'fiscal_year_id', 'id');
drop trigger if exists trg_sample_link_fin_journal_entries_reversal_of_entry_id on public.fin_journal_entries;
create trigger trg_sample_link_fin_journal_entries_reversal_of_entry_id before insert or update of reversal_of_entry_id on public.fin_journal_entries
  for each row execute function public.sample_link_guard('fin_journal_entries', 'reversal_of_entry_id', 'id');
drop trigger if exists trg_sample_link_fin_journal_entries_reversed_by_entry_id on public.fin_journal_entries;
create trigger trg_sample_link_fin_journal_entries_reversed_by_entry_id before insert or update of reversed_by_entry_id on public.fin_journal_entries
  for each row execute function public.sample_link_guard('fin_journal_entries', 'reversed_by_entry_id', 'id');
drop trigger if exists trg_sample_link_fin_journal_entry_lines_account_id on public.fin_journal_entry_lines;
create trigger trg_sample_link_fin_journal_entry_lines_account_id before insert or update of account_id on public.fin_journal_entry_lines
  for each row execute function public.sample_link_guard('fin_accounts', 'account_id', 'id');
drop trigger if exists trg_sample_link_fin_journal_entry_lines_journal_entry_id on public.fin_journal_entry_lines;
create trigger trg_sample_link_fin_journal_entry_lines_journal_entry_id before insert or update of journal_entry_id on public.fin_journal_entry_lines
  for each row execute function public.sample_link_guard('fin_journal_entries', 'journal_entry_id', 'id');
drop trigger if exists trg_sample_link_fin_journal_entry_lines_party_id on public.fin_journal_entry_lines;
create trigger trg_sample_link_fin_journal_entry_lines_party_id before insert or update of party_id on public.fin_journal_entry_lines
  for each row execute function public.sample_link_guard('inv_partners', 'party_id', 'id');
drop trigger if exists trg_sample_link_fin_journal_entry_lines_project_id on public.fin_journal_entry_lines;
create trigger trg_sample_link_fin_journal_entry_lines_project_id before insert or update of project_id on public.fin_journal_entry_lines
  for each row execute function public.sample_link_guard('inv_projects', 'project_id', 'id');
drop trigger if exists trg_sample_link_fin_official_receipts_currency_id on public.fin_official_receipts;
create trigger trg_sample_link_fin_official_receipts_currency_id before insert or update of currency_id on public.fin_official_receipts
  for each row execute function public.sample_link_guard('quo_currencies', 'currency_id', 'id');
drop trigger if exists trg_sample_link_fin_official_receipts_department_id on public.fin_official_receipts;
create trigger trg_sample_link_fin_official_receipts_department_id before insert or update of department_id on public.fin_official_receipts
  for each row execute function public.sample_link_guard('inv_departments', 'department_id', 'id');
drop trigger if exists trg_sample_link_fin_official_receipts_location_id on public.fin_official_receipts;
create trigger trg_sample_link_fin_official_receipts_location_id before insert or update of location_id on public.fin_official_receipts
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_fin_official_receipts_partner_id on public.fin_official_receipts;
create trigger trg_sample_link_fin_official_receipts_partner_id before insert or update of partner_id on public.fin_official_receipts
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_fin_official_receipts_project_id on public.fin_official_receipts;
create trigger trg_sample_link_fin_official_receipts_project_id before insert or update of project_id on public.fin_official_receipts
  for each row execute function public.sample_link_guard('inv_projects', 'project_id', 'id');
drop trigger if exists trg_sample_link_fin_payment_applications_payment_voucher_id on public.fin_payment_applications;
create trigger trg_sample_link_fin_payment_applications_payment_voucher_id before insert or update of payment_voucher_id on public.fin_payment_applications
  for each row execute function public.sample_link_guard('fin_payment_vouchers', 'payment_voucher_id', 'id');
drop trigger if exists trg_sample_link_fin_payment_applications_supplier_invoice_id on public.fin_payment_applications;
create trigger trg_sample_link_fin_payment_applications_supplier_invoice_id before insert or update of supplier_invoice_id on public.fin_payment_applications
  for each row execute function public.sample_link_guard('fin_supplier_invoices', 'supplier_invoice_id', 'id');
drop trigger if exists trg_sample_link_fin_payment_vouchers_currency_id on public.fin_payment_vouchers;
create trigger trg_sample_link_fin_payment_vouchers_currency_id before insert or update of currency_id on public.fin_payment_vouchers
  for each row execute function public.sample_link_guard('quo_currencies', 'currency_id', 'id');
drop trigger if exists trg_sample_link_fin_payment_vouchers_partner_id on public.fin_payment_vouchers;
create trigger trg_sample_link_fin_payment_vouchers_partner_id before insert or update of partner_id on public.fin_payment_vouchers
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_fin_receipt_applications_official_receipt_id on public.fin_receipt_applications;
create trigger trg_sample_link_fin_receipt_applications_official_receipt_id before insert or update of official_receipt_id on public.fin_receipt_applications
  for each row execute function public.sample_link_guard('fin_official_receipts', 'official_receipt_id', 'id');
drop trigger if exists trg_sample_link_fin_receipt_applications_sales_id on public.fin_receipt_applications;
create trigger trg_sample_link_fin_receipt_applications_sales_id before insert or update of sales_id on public.fin_receipt_applications
  for each row execute function public.sample_link_guard('sa_sales', 'sales_id', 'id');
drop trigger if exists trg_sample_link_fin_receipt_journal_lines_bank_account_id on public.fin_receipt_journal_lines;
create trigger trg_sample_link_fin_receipt_journal_lines_bank_account_id before insert or update of bank_account_id on public.fin_receipt_journal_lines
  for each row execute function public.sample_link_guard('fin_bank_accounts', 'bank_account_id', 'id');
drop trigger if exists trg_sample_link_fin_receipt_journal_lines_official_receipt_id on public.fin_receipt_journal_lines;
create trigger trg_sample_link_fin_receipt_journal_lines_official_receipt_id before insert or update of official_receipt_id on public.fin_receipt_journal_lines
  for each row execute function public.sample_link_guard('fin_official_receipts', 'official_receipt_id', 'id');
drop trigger if exists trg_sample_link_fin_receipt_journal_lines_partner_id on public.fin_receipt_journal_lines;
create trigger trg_sample_link_fin_receipt_journal_lines_partner_id before insert or update of partner_id on public.fin_receipt_journal_lines
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_fin_recurring_expenses_partner_id on public.fin_recurring_expenses;
create trigger trg_sample_link_fin_recurring_expenses_partner_id before insert or update of partner_id on public.fin_recurring_expenses
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_fin_recurring_invoices_last_sales_id on public.fin_recurring_invoices;
create trigger trg_sample_link_fin_recurring_invoices_last_sales_id before insert or update of last_sales_id on public.fin_recurring_invoices
  for each row execute function public.sample_link_guard('sa_sales', 'last_sales_id', 'id');
drop trigger if exists trg_sample_link_fin_recurring_invoices_partner_id on public.fin_recurring_invoices;
create trigger trg_sample_link_fin_recurring_invoices_partner_id before insert or update of partner_id on public.fin_recurring_invoices
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_123458067448 on public.fin_supplier_invoice_lines;
create trigger trg_sample_link_123458067448 before insert or update of goods_receipt_line_id on public.fin_supplier_invoice_lines
  for each row execute function public.sample_link_guard('gr_goods_receipt_lines', 'goods_receipt_line_id', 'id');
drop trigger if exists trg_sample_link_fin_supplier_invoice_lines_item_id on public.fin_supplier_invoice_lines;
create trigger trg_sample_link_fin_supplier_invoice_lines_item_id before insert or update of item_id on public.fin_supplier_invoice_lines
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_402507983372 on public.fin_supplier_invoice_lines;
create trigger trg_sample_link_402507983372 before insert or update of purchase_order_line_id on public.fin_supplier_invoice_lines
  for each row execute function public.sample_link_guard('po_purchase_order_lines', 'purchase_order_line_id', 'id');
drop trigger if exists trg_sample_link_fin_supplier_invoice_lines_supplier_invoice_id on public.fin_supplier_invoice_lines;
create trigger trg_sample_link_fin_supplier_invoice_lines_supplier_invoice_id before insert or update of supplier_invoice_id on public.fin_supplier_invoice_lines
  for each row execute function public.sample_link_guard('fin_supplier_invoices', 'supplier_invoice_id', 'id');
drop trigger if exists trg_sample_link_fin_supplier_invoices_currency_id on public.fin_supplier_invoices;
create trigger trg_sample_link_fin_supplier_invoices_currency_id before insert or update of currency_id on public.fin_supplier_invoices
  for each row execute function public.sample_link_guard('quo_currencies', 'currency_id', 'id');
drop trigger if exists trg_sample_link_fin_supplier_invoices_invoice_journal_entry_id on public.fin_supplier_invoices;
create trigger trg_sample_link_fin_supplier_invoices_invoice_journal_entry_id before insert or update of invoice_journal_entry_id on public.fin_supplier_invoices
  for each row execute function public.sample_link_guard('fin_journal_entries', 'invoice_journal_entry_id', 'id');
drop trigger if exists trg_sample_link_fin_supplier_invoices_location_id on public.fin_supplier_invoices;
create trigger trg_sample_link_fin_supplier_invoices_location_id before insert or update of location_id on public.fin_supplier_invoices
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_fin_supplier_invoices_partner_id on public.fin_supplier_invoices;
create trigger trg_sample_link_fin_supplier_invoices_partner_id before insert or update of partner_id on public.fin_supplier_invoices
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_fin_supplier_invoices_project_id on public.fin_supplier_invoices;
create trigger trg_sample_link_fin_supplier_invoices_project_id before insert or update of project_id on public.fin_supplier_invoices
  for each row execute function public.sample_link_guard('inv_projects', 'project_id', 'id');
drop trigger if exists trg_sample_link_fin_supplier_invoices_purchase_account_id on public.fin_supplier_invoices;
create trigger trg_sample_link_fin_supplier_invoices_purchase_account_id before insert or update of purchase_account_id on public.fin_supplier_invoices
  for each row execute function public.sample_link_guard('fin_accounts', 'purchase_account_id', 'id');
drop trigger if exists trg_sample_link_fin_supplier_invoices_tax_type_id on public.fin_supplier_invoices;
create trigger trg_sample_link_fin_supplier_invoices_tax_type_id before insert or update of tax_type_id on public.fin_supplier_invoices
  for each row execute function public.sample_link_guard('quo_tax_types', 'tax_type_id', 'id');
drop trigger if exists trg_sample_link_fin_supplier_invoices_withdrawal_account_id on public.fin_supplier_invoices;
create trigger trg_sample_link_fin_supplier_invoices_withdrawal_account_id before insert or update of withdrawal_account_id on public.fin_supplier_invoices
  for each row execute function public.sample_link_guard('fin_accounts', 'withdrawal_account_id', 'id');
drop trigger if exists trg_sample_link_fin_vendor_credits_journal_entry_id on public.fin_vendor_credits;
create trigger trg_sample_link_fin_vendor_credits_journal_entry_id before insert or update of journal_entry_id on public.fin_vendor_credits
  for each row execute function public.sample_link_guard('fin_journal_entries', 'journal_entry_id', 'id');
drop trigger if exists trg_sample_link_fin_vendor_credits_partner_id on public.fin_vendor_credits;
create trigger trg_sample_link_fin_vendor_credits_partner_id before insert or update of partner_id on public.fin_vendor_credits
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_fin_vendor_credits_refund_official_receipt_id on public.fin_vendor_credits;
create trigger trg_sample_link_fin_vendor_credits_refund_official_receipt_id before insert or update of refund_official_receipt_id on public.fin_vendor_credits
  for each row execute function public.sample_link_guard('fin_official_receipts', 'refund_official_receipt_id', 'id');
drop trigger if exists trg_sample_link_fin_vendor_credits_source_supplier_invoice_id on public.fin_vendor_credits;
create trigger trg_sample_link_fin_vendor_credits_source_supplier_invoice_id before insert or update of source_supplier_invoice_id on public.fin_vendor_credits
  for each row execute function public.sample_link_guard('fin_supplier_invoices', 'source_supplier_invoice_id', 'id');
drop trigger if exists trg_sample_link_fin_withholding_tax_lines_tax_code_id on public.fin_withholding_tax_lines;
create trigger trg_sample_link_fin_withholding_tax_lines_tax_code_id before insert or update of tax_code_id on public.fin_withholding_tax_lines
  for each row execute function public.sample_link_guard('fin_withholding_tax_codes', 'tax_code_id', 'id');
drop trigger if exists trg_sample_link_453530526342 on public.gr_goods_receipt_line_lots;
create trigger trg_sample_link_453530526342 before insert or update of goods_receipt_line_id on public.gr_goods_receipt_line_lots
  for each row execute function public.sample_link_guard('gr_goods_receipt_lines', 'goods_receipt_line_id', 'id');
drop trigger if exists trg_sample_link_gr_goods_receipt_lines_goods_receipt_id on public.gr_goods_receipt_lines;
create trigger trg_sample_link_gr_goods_receipt_lines_goods_receipt_id before insert or update of goods_receipt_id on public.gr_goods_receipt_lines
  for each row execute function public.sample_link_guard('gr_goods_receipts', 'goods_receipt_id', 'id');
drop trigger if exists trg_sample_link_gr_goods_receipt_lines_purchase_order_line_id on public.gr_goods_receipt_lines;
create trigger trg_sample_link_gr_goods_receipt_lines_purchase_order_line_id before insert or update of purchase_order_line_id on public.gr_goods_receipt_lines
  for each row execute function public.sample_link_guard('po_purchase_order_lines', 'purchase_order_line_id', 'id');
drop trigger if exists trg_sample_link_gr_goods_receipt_serials_goods_receipt_line_id on public.gr_goods_receipt_serials;
create trigger trg_sample_link_gr_goods_receipt_serials_goods_receipt_line_id before insert or update of goods_receipt_line_id on public.gr_goods_receipt_serials
  for each row execute function public.sample_link_guard('gr_goods_receipt_lines', 'goods_receipt_line_id', 'id');
drop trigger if exists trg_sample_link_367020053212 on public.gr_goods_receipt_slip_lines;
create trigger trg_sample_link_367020053212 before insert or update of goods_receipt_line_id on public.gr_goods_receipt_slip_lines
  for each row execute function public.sample_link_guard('gr_goods_receipt_lines', 'goods_receipt_line_id', 'id');
drop trigger if exists trg_sample_link_gr_goods_receipt_slip_lines_supplier_invoice_id on public.gr_goods_receipt_slip_lines;
create trigger trg_sample_link_gr_goods_receipt_slip_lines_supplier_invoice_id before insert or update of supplier_invoice_id on public.gr_goods_receipt_slip_lines
  for each row execute function public.sample_link_guard('fin_supplier_invoices', 'supplier_invoice_id', 'id');
drop trigger if exists trg_sample_link_gr_goods_receipts_location_id on public.gr_goods_receipts;
create trigger trg_sample_link_gr_goods_receipts_location_id before insert or update of location_id on public.gr_goods_receipts
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_gr_goods_receipts_purchase_order_id on public.gr_goods_receipts;
create trigger trg_sample_link_gr_goods_receipts_purchase_order_id before insert or update of purchase_order_id on public.gr_goods_receipts
  for each row execute function public.sample_link_guard('po_purchase_orders', 'purchase_order_id', 'id');
drop trigger if exists trg_sample_link_hr_dtr_entries_employee_id on public.hr_dtr_entries;
create trigger trg_sample_link_hr_dtr_entries_employee_id before insert or update of employee_id on public.hr_dtr_entries
  for each row execute function public.sample_link_guard('hr_employees', 'employee_id', 'id');
drop trigger if exists trg_sample_link_hr_dtr_entries_holiday_id on public.hr_dtr_entries;
create trigger trg_sample_link_hr_dtr_entries_holiday_id before insert or update of holiday_id on public.hr_dtr_entries
  for each row execute function public.sample_link_guard('hr_holidays', 'holiday_id', 'id');
drop trigger if exists trg_sample_link_hr_leave_balances_employee_id on public.hr_leave_balances;
create trigger trg_sample_link_hr_leave_balances_employee_id before insert or update of employee_id on public.hr_leave_balances
  for each row execute function public.sample_link_guard('hr_employees', 'employee_id', 'id');
drop trigger if exists trg_sample_link_hr_leave_requests_employee_id on public.hr_leave_requests;
create trigger trg_sample_link_hr_leave_requests_employee_id before insert or update of employee_id on public.hr_leave_requests
  for each row execute function public.sample_link_guard('hr_employees', 'employee_id', 'id');
drop trigger if exists trg_sample_link_hr_payslip_lines_payslip_id on public.hr_payslip_lines;
create trigger trg_sample_link_hr_payslip_lines_payslip_id before insert or update of payslip_id on public.hr_payslip_lines
  for each row execute function public.sample_link_guard('hr_payslips', 'payslip_id', 'id');
drop trigger if exists trg_sample_link_hr_payslips_employee_id on public.hr_payslips;
create trigger trg_sample_link_hr_payslips_employee_id before insert or update of employee_id on public.hr_payslips
  for each row execute function public.sample_link_guard('hr_employees', 'employee_id', 'id');
drop trigger if exists trg_sample_link_hr_payslips_journal_entry_id on public.hr_payslips;
create trigger trg_sample_link_hr_payslips_journal_entry_id before insert or update of journal_entry_id on public.hr_payslips
  for each row execute function public.sample_link_guard('fin_journal_entries', 'journal_entry_id', 'id');
drop trigger if exists trg_sample_link_hr_payslips_pay_period_id on public.hr_payslips;
create trigger trg_sample_link_hr_payslips_pay_period_id before insert or update of pay_period_id on public.hr_payslips
  for each row execute function public.sample_link_guard('hr_pay_periods', 'pay_period_id', 'id');
drop trigger if exists trg_sample_link_hr_remittance_batches_pay_period_id on public.hr_remittance_batches;
create trigger trg_sample_link_hr_remittance_batches_pay_period_id before insert or update of pay_period_id on public.hr_remittance_batches
  for each row execute function public.sample_link_guard('hr_pay_periods', 'pay_period_id', 'id');
drop trigger if exists trg_sample_link_hr_time_punches_employee_id on public.hr_time_punches;
create trigger trg_sample_link_hr_time_punches_employee_id before insert or update of employee_id on public.hr_time_punches
  for each row execute function public.sample_link_guard('hr_employees', 'employee_id', 'id');
drop trigger if exists trg_sample_link_inv_item_location_balances_item_id on public.inv_item_location_balances;
create trigger trg_sample_link_inv_item_location_balances_item_id before insert or update of item_id on public.inv_item_location_balances
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_inv_item_location_balances_location_id on public.inv_item_location_balances;
create trigger trg_sample_link_inv_item_location_balances_location_id before insert or update of location_id on public.inv_item_location_balances
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_inv_items_default_location_id on public.inv_items;
create trigger trg_sample_link_inv_items_default_location_id before insert or update of default_location_id on public.inv_items
  for each row execute function public.sample_link_guard('inv_locations', 'default_location_id', 'id');
drop trigger if exists trg_sample_link_inv_items_item_category_id on public.inv_items;
create trigger trg_sample_link_inv_items_item_category_id before insert or update of item_category_id on public.inv_items
  for each row execute function public.sample_link_guard('inv_item_categories', 'item_category_id', 'id');
drop trigger if exists trg_sample_link_inv_lot_batches_goods_receipt_line_id on public.inv_lot_batches;
create trigger trg_sample_link_inv_lot_batches_goods_receipt_line_id before insert or update of goods_receipt_line_id on public.inv_lot_batches
  for each row execute function public.sample_link_guard('gr_goods_receipt_lines', 'goods_receipt_line_id', 'id');
drop trigger if exists trg_sample_link_inv_lot_batches_item_id on public.inv_lot_batches;
create trigger trg_sample_link_inv_lot_batches_item_id before insert or update of item_id on public.inv_lot_batches
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_inv_lot_batches_location_id on public.inv_lot_batches;
create trigger trg_sample_link_inv_lot_batches_location_id before insert or update of location_id on public.inv_lot_batches
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_inv_lot_batches_purchase_order_line_id on public.inv_lot_batches;
create trigger trg_sample_link_inv_lot_batches_purchase_order_line_id before insert or update of purchase_order_line_id on public.inv_lot_batches
  for each row execute function public.sample_link_guard('po_purchase_order_lines', 'purchase_order_line_id', 'id');
drop trigger if exists trg_sample_link_inv_partners_default_price_list_id on public.inv_partners;
create trigger trg_sample_link_inv_partners_default_price_list_id before insert or update of default_price_list_id on public.inv_partners
  for each row execute function public.sample_link_guard('inv_price_lists', 'default_price_list_id', 'id');
drop trigger if exists trg_sample_link_inv_price_list_items_item_id on public.inv_price_list_items;
create trigger trg_sample_link_inv_price_list_items_item_id before insert or update of item_id on public.inv_price_list_items
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_inv_price_list_items_price_list_id on public.inv_price_list_items;
create trigger trg_sample_link_inv_price_list_items_price_list_id before insert or update of price_list_id on public.inv_price_list_items
  for each row execute function public.sample_link_guard('inv_price_lists', 'price_list_id', 'id');
drop trigger if exists trg_sample_link_inv_price_lists_currency_id on public.inv_price_lists;
create trigger trg_sample_link_inv_price_lists_currency_id before insert or update of currency_id on public.inv_price_lists
  for each row execute function public.sample_link_guard('quo_currencies', 'currency_id', 'id');
drop trigger if exists trg_sample_link_inv_repair_order_lines_item_id on public.inv_repair_order_lines;
create trigger trg_sample_link_inv_repair_order_lines_item_id before insert or update of item_id on public.inv_repair_order_lines
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_inv_repair_order_lines_location_id on public.inv_repair_order_lines;
create trigger trg_sample_link_inv_repair_order_lines_location_id before insert or update of location_id on public.inv_repair_order_lines
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_inv_repair_order_lines_repair_order_id on public.inv_repair_order_lines;
create trigger trg_sample_link_inv_repair_order_lines_repair_order_id before insert or update of repair_order_id on public.inv_repair_order_lines
  for each row execute function public.sample_link_guard('inv_repair_orders', 'repair_order_id', 'id');
drop trigger if exists trg_sample_link_inv_repair_order_lines_serial_unit_id on public.inv_repair_order_lines;
create trigger trg_sample_link_inv_repair_order_lines_serial_unit_id before insert or update of serial_unit_id on public.inv_repair_order_lines
  for each row execute function public.sample_link_guard('inv_serial_units', 'serial_unit_id', 'id');
drop trigger if exists trg_sample_link_inv_repair_orders_location_id on public.inv_repair_orders;
create trigger trg_sample_link_inv_repair_orders_location_id before insert or update of location_id on public.inv_repair_orders
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_inv_repair_orders_partner_id on public.inv_repair_orders;
create trigger trg_sample_link_inv_repair_orders_partner_id before insert or update of partner_id on public.inv_repair_orders
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_inv_repair_orders_project_id on public.inv_repair_orders;
create trigger trg_sample_link_inv_repair_orders_project_id before insert or update of project_id on public.inv_repair_orders
  for each row execute function public.sample_link_guard('inv_projects', 'project_id', 'id');
drop trigger if exists trg_sample_link_inv_repair_orders_release_location_id on public.inv_repair_orders;
create trigger trg_sample_link_inv_repair_orders_release_location_id before insert or update of release_location_id on public.inv_repair_orders
  for each row execute function public.sample_link_guard('inv_locations', 'release_location_id', 'id');
drop trigger if exists trg_sample_link_inv_repair_orders_sales_id on public.inv_repair_orders;
create trigger trg_sample_link_inv_repair_orders_sales_id before insert or update of sales_id on public.inv_repair_orders
  for each row execute function public.sample_link_guard('sa_sales', 'sales_id', 'id');
drop trigger if exists trg_sample_link_inv_repair_orders_sales_line_id on public.inv_repair_orders;
create trigger trg_sample_link_inv_repair_orders_sales_line_id before insert or update of sales_line_id on public.inv_repair_orders
  for each row execute function public.sample_link_guard('sa_sales_lines', 'sales_line_id', 'id');
drop trigger if exists trg_sample_link_inv_repair_orders_serial_unit_id on public.inv_repair_orders;
create trigger trg_sample_link_inv_repair_orders_serial_unit_id before insert or update of serial_unit_id on public.inv_repair_orders
  for each row execute function public.sample_link_guard('inv_serial_units', 'serial_unit_id', 'id');
drop trigger if exists trg_sample_link_inv_serial_events_from_location_id on public.inv_serial_events;
create trigger trg_sample_link_inv_serial_events_from_location_id before insert or update of from_location_id on public.inv_serial_events
  for each row execute function public.sample_link_guard('inv_locations', 'from_location_id', 'id');
drop trigger if exists trg_sample_link_inv_serial_events_serial_unit_id on public.inv_serial_events;
create trigger trg_sample_link_inv_serial_events_serial_unit_id before insert or update of serial_unit_id on public.inv_serial_events
  for each row execute function public.sample_link_guard('inv_serial_units', 'serial_unit_id', 'id');
drop trigger if exists trg_sample_link_inv_serial_events_to_location_id on public.inv_serial_events;
create trigger trg_sample_link_inv_serial_events_to_location_id before insert or update of to_location_id on public.inv_serial_events
  for each row execute function public.sample_link_guard('inv_locations', 'to_location_id', 'id');
drop trigger if exists trg_sample_link_inv_serial_unit_sales_lines_sales_line_id on public.inv_serial_unit_sales_lines;
create trigger trg_sample_link_inv_serial_unit_sales_lines_sales_line_id before insert or update of sales_line_id on public.inv_serial_unit_sales_lines
  for each row execute function public.sample_link_guard('sa_sales_lines', 'sales_line_id', 'id');
drop trigger if exists trg_sample_link_inv_serial_unit_sales_lines_serial_unit_id on public.inv_serial_unit_sales_lines;
create trigger trg_sample_link_inv_serial_unit_sales_lines_serial_unit_id before insert or update of serial_unit_id on public.inv_serial_unit_sales_lines
  for each row execute function public.sample_link_guard('inv_serial_units', 'serial_unit_id', 'id');
drop trigger if exists trg_sample_link_inv_serial_units_goods_receipt_line_id on public.inv_serial_units;
create trigger trg_sample_link_inv_serial_units_goods_receipt_line_id before insert or update of goods_receipt_line_id on public.inv_serial_units
  for each row execute function public.sample_link_guard('gr_goods_receipt_lines', 'goods_receipt_line_id', 'id');
drop trigger if exists trg_sample_link_inv_serial_units_item_id on public.inv_serial_units;
create trigger trg_sample_link_inv_serial_units_item_id before insert or update of item_id on public.inv_serial_units
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_inv_serial_units_location_id on public.inv_serial_units;
create trigger trg_sample_link_inv_serial_units_location_id before insert or update of location_id on public.inv_serial_units
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_inv_serial_units_partner_id on public.inv_serial_units;
create trigger trg_sample_link_inv_serial_units_partner_id before insert or update of partner_id on public.inv_serial_units
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_inv_serial_units_project_id on public.inv_serial_units;
create trigger trg_sample_link_inv_serial_units_project_id before insert or update of project_id on public.inv_serial_units
  for each row execute function public.sample_link_guard('inv_projects', 'project_id', 'id');
drop trigger if exists trg_sample_link_inv_serial_units_purchase_order_line_id on public.inv_serial_units;
create trigger trg_sample_link_inv_serial_units_purchase_order_line_id before insert or update of purchase_order_line_id on public.inv_serial_units
  for each row execute function public.sample_link_guard('po_purchase_order_lines', 'purchase_order_line_id', 'id');
drop trigger if exists trg_sample_link_inv_serial_units_sales_line_id on public.inv_serial_units;
create trigger trg_sample_link_inv_serial_units_sales_line_id before insert or update of sales_line_id on public.inv_serial_units
  for each row execute function public.sample_link_guard('sa_sales_lines', 'sales_line_id', 'id');
drop trigger if exists trg_sample_link_inv_serial_units_sales_order_release_line_id on public.inv_serial_units;
create trigger trg_sample_link_inv_serial_units_sales_order_release_line_id before insert or update of sales_order_release_line_id on public.inv_serial_units
  for each row execute function public.sample_link_guard('so_sales_order_release_lines', 'sales_order_release_line_id', 'id');
drop trigger if exists trg_sample_link_inv_stock_adjustment_requests_item_id on public.inv_stock_adjustment_requests;
create trigger trg_sample_link_inv_stock_adjustment_requests_item_id before insert or update of item_id on public.inv_stock_adjustment_requests
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_inv_stock_adjustment_requests_location_id on public.inv_stock_adjustment_requests;
create trigger trg_sample_link_inv_stock_adjustment_requests_location_id before insert or update of location_id on public.inv_stock_adjustment_requests
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_inv_stock_entries_from_location_id on public.inv_stock_entries;
create trigger trg_sample_link_inv_stock_entries_from_location_id before insert or update of from_location_id on public.inv_stock_entries
  for each row execute function public.sample_link_guard('inv_locations', 'from_location_id', 'id');
drop trigger if exists trg_sample_link_inv_stock_entries_in_transit_location_id on public.inv_stock_entries;
create trigger trg_sample_link_inv_stock_entries_in_transit_location_id before insert or update of in_transit_location_id on public.inv_stock_entries
  for each row execute function public.sample_link_guard('inv_locations', 'in_transit_location_id', 'id');
drop trigger if exists trg_sample_link_inv_stock_entries_project_id on public.inv_stock_entries;
create trigger trg_sample_link_inv_stock_entries_project_id before insert or update of project_id on public.inv_stock_entries
  for each row execute function public.sample_link_guard('inv_projects', 'project_id', 'id');
drop trigger if exists trg_sample_link_inv_stock_entries_to_location_id on public.inv_stock_entries;
create trigger trg_sample_link_inv_stock_entries_to_location_id before insert or update of to_location_id on public.inv_stock_entries
  for each row execute function public.sample_link_guard('inv_locations', 'to_location_id', 'id');
drop trigger if exists trg_sample_link_inv_stock_entry_lines_item_id on public.inv_stock_entry_lines;
create trigger trg_sample_link_inv_stock_entry_lines_item_id before insert or update of item_id on public.inv_stock_entry_lines
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_inv_stock_entry_lines_stock_entry_id on public.inv_stock_entry_lines;
create trigger trg_sample_link_inv_stock_entry_lines_stock_entry_id before insert or update of stock_entry_id on public.inv_stock_entry_lines
  for each row execute function public.sample_link_guard('inv_stock_entries', 'stock_entry_id', 'id');
drop trigger if exists trg_sample_link_inv_stock_movements_item_id on public.inv_stock_movements;
create trigger trg_sample_link_inv_stock_movements_item_id before insert or update of item_id on public.inv_stock_movements
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_inv_stock_movements_location_id on public.inv_stock_movements;
create trigger trg_sample_link_inv_stock_movements_location_id before insert or update of location_id on public.inv_stock_movements
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_job_cost_projects_inv_project_id on public.job_cost_projects;
create trigger trg_sample_link_job_cost_projects_inv_project_id before insert or update of inv_project_id on public.job_cost_projects
  for each row execute function public.sample_link_guard('inv_projects', 'inv_project_id', 'id');
drop trigger if exists trg_sample_link_job_cost_projects_partner_id on public.job_cost_projects;
create trigger trg_sample_link_job_cost_projects_partner_id before insert or update of partner_id on public.job_cost_projects
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_mfg_bom_lines_bom_id on public.mfg_bom_lines;
create trigger trg_sample_link_mfg_bom_lines_bom_id before insert or update of bom_id on public.mfg_bom_lines
  for each row execute function public.sample_link_guard('mfg_boms', 'bom_id', 'id');
drop trigger if exists trg_sample_link_mfg_bom_lines_component_item_id on public.mfg_bom_lines;
create trigger trg_sample_link_mfg_bom_lines_component_item_id before insert or update of component_item_id on public.mfg_bom_lines
  for each row execute function public.sample_link_guard('inv_items', 'component_item_id', 'id');
drop trigger if exists trg_sample_link_mfg_boms_default_location_id on public.mfg_boms;
create trigger trg_sample_link_mfg_boms_default_location_id before insert or update of default_location_id on public.mfg_boms
  for each row execute function public.sample_link_guard('inv_locations', 'default_location_id', 'id');
drop trigger if exists trg_sample_link_mfg_boms_finished_item_id on public.mfg_boms;
create trigger trg_sample_link_mfg_boms_finished_item_id before insert or update of finished_item_id on public.mfg_boms
  for each row execute function public.sample_link_guard('inv_items', 'finished_item_id', 'id');
drop trigger if exists trg_sample_link_mfg_work_orders_bom_id on public.mfg_work_orders;
create trigger trg_sample_link_mfg_work_orders_bom_id before insert or update of bom_id on public.mfg_work_orders
  for each row execute function public.sample_link_guard('mfg_boms', 'bom_id', 'id');
drop trigger if exists trg_sample_link_mfg_work_orders_finished_item_id on public.mfg_work_orders;
create trigger trg_sample_link_mfg_work_orders_finished_item_id before insert or update of finished_item_id on public.mfg_work_orders
  for each row execute function public.sample_link_guard('inv_items', 'finished_item_id', 'id');
drop trigger if exists trg_sample_link_mfg_work_orders_input_lot_batch_id on public.mfg_work_orders;
create trigger trg_sample_link_mfg_work_orders_input_lot_batch_id before insert or update of input_lot_batch_id on public.mfg_work_orders
  for each row execute function public.sample_link_guard('inv_lot_batches', 'input_lot_batch_id', 'id');
drop trigger if exists trg_sample_link_mfg_work_orders_location_id on public.mfg_work_orders;
create trigger trg_sample_link_mfg_work_orders_location_id before insert or update of location_id on public.mfg_work_orders
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_mfg_work_orders_source_sales_order_id on public.mfg_work_orders;
create trigger trg_sample_link_mfg_work_orders_source_sales_order_id before insert or update of source_sales_order_id on public.mfg_work_orders
  for each row execute function public.sample_link_guard('so_sales_orders', 'source_sales_order_id', 'id');
drop trigger if exists trg_sample_link_mfg_work_orders_source_sales_order_line_id on public.mfg_work_orders;
create trigger trg_sample_link_mfg_work_orders_source_sales_order_line_id before insert or update of source_sales_order_line_id on public.mfg_work_orders
  for each row execute function public.sample_link_guard('so_sales_order_lines', 'source_sales_order_line_id', 'id');
drop trigger if exists trg_sample_link_po_purchase_order_lines_item_id on public.po_purchase_order_lines;
create trigger trg_sample_link_po_purchase_order_lines_item_id before insert or update of item_id on public.po_purchase_order_lines
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_po_purchase_order_lines_partner_id on public.po_purchase_order_lines;
create trigger trg_sample_link_po_purchase_order_lines_partner_id before insert or update of partner_id on public.po_purchase_order_lines
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_po_purchase_order_lines_purchase_order_id on public.po_purchase_order_lines;
create trigger trg_sample_link_po_purchase_order_lines_purchase_order_id before insert or update of purchase_order_id on public.po_purchase_order_lines
  for each row execute function public.sample_link_guard('po_purchase_orders', 'purchase_order_id', 'id');
drop trigger if exists trg_sample_link_515910323734 on public.po_purchase_order_lines;
create trigger trg_sample_link_515910323734 before insert or update of purchase_request_line_id on public.po_purchase_order_lines
  for each row execute function public.sample_link_guard('pr_purchase_request_lines', 'purchase_request_line_id', 'id');
drop trigger if exists trg_sample_link_po_purchase_orders_currency_id on public.po_purchase_orders;
create trigger trg_sample_link_po_purchase_orders_currency_id before insert or update of currency_id on public.po_purchase_orders
  for each row execute function public.sample_link_guard('quo_currencies', 'currency_id', 'id');
drop trigger if exists trg_sample_link_po_purchase_orders_location_id on public.po_purchase_orders;
create trigger trg_sample_link_po_purchase_orders_location_id before insert or update of location_id on public.po_purchase_orders
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_po_purchase_orders_partner_id on public.po_purchase_orders;
create trigger trg_sample_link_po_purchase_orders_partner_id before insert or update of partner_id on public.po_purchase_orders
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_po_purchase_orders_project_id on public.po_purchase_orders;
create trigger trg_sample_link_po_purchase_orders_project_id before insert or update of project_id on public.po_purchase_orders
  for each row execute function public.sample_link_guard('inv_projects', 'project_id', 'id');
drop trigger if exists trg_sample_link_po_purchase_orders_purchase_request_id on public.po_purchase_orders;
create trigger trg_sample_link_po_purchase_orders_purchase_request_id before insert or update of purchase_request_id on public.po_purchase_orders
  for each row execute function public.sample_link_guard('pr_purchase_requests', 'purchase_request_id', 'id');
drop trigger if exists trg_sample_link_po_purchase_orders_rfq_id on public.po_purchase_orders;
create trigger trg_sample_link_po_purchase_orders_rfq_id before insert or update of rfq_id on public.po_purchase_orders
  for each row execute function public.sample_link_guard('rfq_requests', 'rfq_id', 'id');
drop trigger if exists trg_sample_link_po_purchase_orders_supplier_quotation_id on public.po_purchase_orders;
create trigger trg_sample_link_po_purchase_orders_supplier_quotation_id before insert or update of supplier_quotation_id on public.po_purchase_orders
  for each row execute function public.sample_link_guard('rfq_supplier_quotations', 'supplier_quotation_id', 'id');
drop trigger if exists trg_sample_link_po_purchase_orders_tax_type_id on public.po_purchase_orders;
create trigger trg_sample_link_po_purchase_orders_tax_type_id before insert or update of tax_type_id on public.po_purchase_orders
  for each row execute function public.sample_link_guard('quo_tax_types', 'tax_type_id', 'id');
drop trigger if exists trg_sample_link_pos_cash_movements_session_id on public.pos_cash_movements;
create trigger trg_sample_link_pos_cash_movements_session_id before insert or update of session_id on public.pos_cash_movements
  for each row execute function public.sample_link_guard('pos_sessions', 'session_id', 'id');
drop trigger if exists trg_sample_link_pos_sessions_location_id on public.pos_sessions;
create trigger trg_sample_link_pos_sessions_location_id before insert or update of location_id on public.pos_sessions
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_pos_settings_card_account_id on public.pos_settings;
create trigger trg_sample_link_pos_settings_card_account_id before insert or update of card_account_id on public.pos_settings
  for each row execute function public.sample_link_guard('fin_accounts', 'card_account_id', 'id');
drop trigger if exists trg_sample_link_pos_settings_cash_account_id on public.pos_settings;
create trigger trg_sample_link_pos_settings_cash_account_id before insert or update of cash_account_id on public.pos_settings
  for each row execute function public.sample_link_guard('fin_accounts', 'cash_account_id', 'id');
drop trigger if exists trg_sample_link_pos_settings_default_location_id on public.pos_settings;
create trigger trg_sample_link_pos_settings_default_location_id before insert or update of default_location_id on public.pos_settings
  for each row execute function public.sample_link_guard('inv_locations', 'default_location_id', 'id');
drop trigger if exists trg_sample_link_pos_settings_default_tax_type_id on public.pos_settings;
create trigger trg_sample_link_pos_settings_default_tax_type_id before insert or update of default_tax_type_id on public.pos_settings
  for each row execute function public.sample_link_guard('quo_tax_types', 'default_tax_type_id', 'id');
drop trigger if exists trg_sample_link_pos_settings_receivable_account_id on public.pos_settings;
create trigger trg_sample_link_pos_settings_receivable_account_id before insert or update of receivable_account_id on public.pos_settings
  for each row execute function public.sample_link_guard('fin_accounts', 'receivable_account_id', 'id');
drop trigger if exists trg_sample_link_pos_settings_sales_account_id on public.pos_settings;
create trigger trg_sample_link_pos_settings_sales_account_id before insert or update of sales_account_id on public.pos_settings
  for each row execute function public.sample_link_guard('fin_accounts', 'sales_account_id', 'id');
drop trigger if exists trg_sample_link_pos_tenders_sales_id on public.pos_tenders;
create trigger trg_sample_link_pos_tenders_sales_id before insert or update of sales_id on public.pos_tenders
  for each row execute function public.sample_link_guard('sa_sales', 'sales_id', 'id');
drop trigger if exists trg_sample_link_pos_tenders_session_id on public.pos_tenders;
create trigger trg_sample_link_pos_tenders_session_id before insert or update of session_id on public.pos_tenders
  for each row execute function public.sample_link_guard('pos_sessions', 'session_id', 'id');
drop trigger if exists trg_sample_link_pr_approvals_purchase_request_id on public.pr_approvals;
create trigger trg_sample_link_pr_approvals_purchase_request_id before insert or update of purchase_request_id on public.pr_approvals
  for each row execute function public.sample_link_guard('pr_purchase_requests', 'purchase_request_id', 'id');
drop trigger if exists trg_sample_link_pr_purchase_request_lines_item_id on public.pr_purchase_request_lines;
create trigger trg_sample_link_pr_purchase_request_lines_item_id before insert or update of item_id on public.pr_purchase_request_lines
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_pr_purchase_request_lines_partner_id on public.pr_purchase_request_lines;
create trigger trg_sample_link_pr_purchase_request_lines_partner_id before insert or update of partner_id on public.pr_purchase_request_lines
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_pr_purchase_request_lines_purchase_request_id on public.pr_purchase_request_lines;
create trigger trg_sample_link_pr_purchase_request_lines_purchase_request_id before insert or update of purchase_request_id on public.pr_purchase_request_lines
  for each row execute function public.sample_link_guard('pr_purchase_requests', 'purchase_request_id', 'id');
drop trigger if exists trg_sample_link_830577558807 on public.pr_purchase_request_lines;
create trigger trg_sample_link_830577558807 before insert or update of source_sales_order_line_id on public.pr_purchase_request_lines
  for each row execute function public.sample_link_guard('so_sales_order_lines', 'source_sales_order_line_id', 'id');
drop trigger if exists trg_sample_link_918396380637 on public.pr_purchase_request_slip_lines;
create trigger trg_sample_link_918396380637 before insert or update of purchase_request_line_id on public.pr_purchase_request_slip_lines
  for each row execute function public.sample_link_guard('pr_purchase_request_lines', 'purchase_request_line_id', 'id');
drop trigger if exists trg_sample_link_pr_purchase_requests_currency_id on public.pr_purchase_requests;
create trigger trg_sample_link_pr_purchase_requests_currency_id before insert or update of currency_id on public.pr_purchase_requests
  for each row execute function public.sample_link_guard('quo_currencies', 'currency_id', 'id');
drop trigger if exists trg_sample_link_pr_purchase_requests_location_id on public.pr_purchase_requests;
create trigger trg_sample_link_pr_purchase_requests_location_id before insert or update of location_id on public.pr_purchase_requests
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_pr_purchase_requests_partner_id on public.pr_purchase_requests;
create trigger trg_sample_link_pr_purchase_requests_partner_id before insert or update of partner_id on public.pr_purchase_requests
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_pr_purchase_requests_project_id on public.pr_purchase_requests;
create trigger trg_sample_link_pr_purchase_requests_project_id before insert or update of project_id on public.pr_purchase_requests
  for each row execute function public.sample_link_guard('inv_projects', 'project_id', 'id');
drop trigger if exists trg_sample_link_pr_purchase_requests_source_sales_order_id on public.pr_purchase_requests;
create trigger trg_sample_link_pr_purchase_requests_source_sales_order_id before insert or update of source_sales_order_id on public.pr_purchase_requests
  for each row execute function public.sample_link_guard('so_sales_orders', 'source_sales_order_id', 'id');
drop trigger if exists trg_sample_link_pr_purchase_requests_tax_type_id on public.pr_purchase_requests;
create trigger trg_sample_link_pr_purchase_requests_tax_type_id before insert or update of tax_type_id on public.pr_purchase_requests
  for each row execute function public.sample_link_guard('quo_tax_types', 'tax_type_id', 'id');
drop trigger if exists trg_sample_link_prt_purchase_returns_goods_receipt_id on public.prt_purchase_returns;
create trigger trg_sample_link_prt_purchase_returns_goods_receipt_id before insert or update of goods_receipt_id on public.prt_purchase_returns
  for each row execute function public.sample_link_guard('gr_goods_receipts', 'goods_receipt_id', 'id');
drop trigger if exists trg_sample_link_prt_purchase_returns_partner_id on public.prt_purchase_returns;
create trigger trg_sample_link_prt_purchase_returns_partner_id before insert or update of partner_id on public.prt_purchase_returns
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_qms_ncrs_goods_receipt_id on public.qms_ncrs;
create trigger trg_sample_link_qms_ncrs_goods_receipt_id before insert or update of goods_receipt_id on public.qms_ncrs
  for each row execute function public.sample_link_guard('gr_goods_receipts', 'goods_receipt_id', 'id');
drop trigger if exists trg_sample_link_qms_ncrs_item_id on public.qms_ncrs;
create trigger trg_sample_link_qms_ncrs_item_id before insert or update of item_id on public.qms_ncrs
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_quo_quotation_lines_item_id on public.quo_quotation_lines;
create trigger trg_sample_link_quo_quotation_lines_item_id before insert or update of item_id on public.quo_quotation_lines
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_quo_quotation_lines_quotation_id on public.quo_quotation_lines;
create trigger trg_sample_link_quo_quotation_lines_quotation_id before insert or update of quotation_id on public.quo_quotation_lines
  for each row execute function public.sample_link_guard('quo_quotations', 'quotation_id', 'id');
drop trigger if exists trg_sample_link_quo_quotation_slip_lines_quotation_line_id on public.quo_quotation_slip_lines;
create trigger trg_sample_link_quo_quotation_slip_lines_quotation_line_id before insert or update of quotation_line_id on public.quo_quotation_slip_lines
  for each row execute function public.sample_link_guard('quo_quotation_lines', 'quotation_line_id', 'id');
drop trigger if exists trg_sample_link_quo_quotation_slip_lines_sales_order_id on public.quo_quotation_slip_lines;
create trigger trg_sample_link_quo_quotation_slip_lines_sales_order_id before insert or update of sales_order_id on public.quo_quotation_slip_lines
  for each row execute function public.sample_link_guard('so_sales_orders', 'sales_order_id', 'id');
drop trigger if exists trg_sample_link_quo_quotations_currency_id on public.quo_quotations;
create trigger trg_sample_link_quo_quotations_currency_id before insert or update of currency_id on public.quo_quotations
  for each row execute function public.sample_link_guard('quo_currencies', 'currency_id', 'id');
drop trigger if exists trg_sample_link_quo_quotations_location_id on public.quo_quotations;
create trigger trg_sample_link_quo_quotations_location_id before insert or update of location_id on public.quo_quotations
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_quo_quotations_partner_id on public.quo_quotations;
create trigger trg_sample_link_quo_quotations_partner_id before insert or update of partner_id on public.quo_quotations
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_quo_quotations_project_id on public.quo_quotations;
create trigger trg_sample_link_quo_quotations_project_id before insert or update of project_id on public.quo_quotations
  for each row execute function public.sample_link_guard('inv_projects', 'project_id', 'id');
drop trigger if exists trg_sample_link_quo_quotations_tax_type_id on public.quo_quotations;
create trigger trg_sample_link_quo_quotations_tax_type_id before insert or update of tax_type_id on public.quo_quotations
  for each row execute function public.sample_link_guard('quo_tax_types', 'tax_type_id', 'id');
drop trigger if exists trg_sample_link_rfq_requests_location_id on public.rfq_requests;
create trigger trg_sample_link_rfq_requests_location_id before insert or update of location_id on public.rfq_requests
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_rfq_requests_purchase_request_id on public.rfq_requests;
create trigger trg_sample_link_rfq_requests_purchase_request_id before insert or update of purchase_request_id on public.rfq_requests
  for each row execute function public.sample_link_guard('pr_purchase_requests', 'purchase_request_id', 'id');
drop trigger if exists trg_sample_link_rfq_supplier_quotations_partner_id on public.rfq_supplier_quotations;
create trigger trg_sample_link_rfq_supplier_quotations_partner_id before insert or update of partner_id on public.rfq_supplier_quotations
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_rfq_supplier_quotations_rfq_id on public.rfq_supplier_quotations;
create trigger trg_sample_link_rfq_supplier_quotations_rfq_id before insert or update of rfq_id on public.rfq_supplier_quotations
  for each row execute function public.sample_link_guard('rfq_requests', 'rfq_id', 'id');
drop trigger if exists trg_sample_link_230119487068 on public.sa_collective_invoice_sales;
create trigger trg_sample_link_230119487068 before insert or update of collective_invoice_id on public.sa_collective_invoice_sales
  for each row execute function public.sample_link_guard('sa_collective_invoices', 'collective_invoice_id', 'id');
drop trigger if exists trg_sample_link_sa_collective_invoice_sales_sales_id on public.sa_collective_invoice_sales;
create trigger trg_sample_link_sa_collective_invoice_sales_sales_id before insert or update of sales_id on public.sa_collective_invoice_sales
  for each row execute function public.sample_link_guard('sa_sales', 'sales_id', 'id');
drop trigger if exists trg_sample_link_sa_collective_invoices_department_id on public.sa_collective_invoices;
create trigger trg_sample_link_sa_collective_invoices_department_id before insert or update of department_id on public.sa_collective_invoices
  for each row execute function public.sample_link_guard('inv_departments', 'department_id', 'id');
drop trigger if exists trg_sample_link_sa_collective_invoices_partner_id on public.sa_collective_invoices;
create trigger trg_sample_link_sa_collective_invoices_partner_id before insert or update of partner_id on public.sa_collective_invoices
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_sa_collective_invoices_project_id on public.sa_collective_invoices;
create trigger trg_sample_link_sa_collective_invoices_project_id before insert or update of project_id on public.sa_collective_invoices
  for each row execute function public.sample_link_guard('inv_projects', 'project_id', 'id');
drop trigger if exists trg_sample_link_sa_collective_invoices_tax_type_id on public.sa_collective_invoices;
create trigger trg_sample_link_sa_collective_invoices_tax_type_id before insert or update of tax_type_id on public.sa_collective_invoices
  for each row execute function public.sample_link_guard('quo_tax_types', 'tax_type_id', 'id');
drop trigger if exists trg_sample_link_sa_commission_accruals_journal_entry_id on public.sa_commission_accruals;
create trigger trg_sample_link_sa_commission_accruals_journal_entry_id before insert or update of journal_entry_id on public.sa_commission_accruals
  for each row execute function public.sample_link_guard('fin_journal_entries', 'journal_entry_id', 'id');
drop trigger if exists trg_sample_link_sa_commission_accruals_rule_id on public.sa_commission_accruals;
create trigger trg_sample_link_sa_commission_accruals_rule_id before insert or update of rule_id on public.sa_commission_accruals
  for each row execute function public.sample_link_guard('sa_commission_rules', 'rule_id', 'id');
drop trigger if exists trg_sample_link_sa_commission_accruals_sales_id on public.sa_commission_accruals;
create trigger trg_sample_link_sa_commission_accruals_sales_id before insert or update of sales_id on public.sa_commission_accruals
  for each row execute function public.sample_link_guard('sa_sales', 'sales_id', 'id');
drop trigger if exists trg_sample_link_sa_commission_rules_item_category_id on public.sa_commission_rules;
create trigger trg_sample_link_sa_commission_rules_item_category_id before insert or update of item_category_id on public.sa_commission_rules
  for each row execute function public.sample_link_guard('inv_item_categories', 'item_category_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_currency_id on public.sa_sales;
create trigger trg_sample_link_sa_sales_currency_id before insert or update of currency_id on public.sa_sales
  for each row execute function public.sample_link_guard('quo_currencies', 'currency_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_department_id on public.sa_sales;
create trigger trg_sample_link_sa_sales_department_id before insert or update of department_id on public.sa_sales
  for each row execute function public.sample_link_guard('inv_departments', 'department_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_deposit_account_id on public.sa_sales;
create trigger trg_sample_link_sa_sales_deposit_account_id before insert or update of deposit_account_id on public.sa_sales
  for each row execute function public.sample_link_guard('fin_accounts', 'deposit_account_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_invoice_journal_entry_id on public.sa_sales;
create trigger trg_sample_link_sa_sales_invoice_journal_entry_id before insert or update of invoice_journal_entry_id on public.sa_sales
  for each row execute function public.sample_link_guard('fin_journal_entries', 'invoice_journal_entry_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_location_id on public.sa_sales;
create trigger trg_sample_link_sa_sales_location_id before insert or update of location_id on public.sa_sales
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_partner_id on public.sa_sales;
create trigger trg_sample_link_sa_sales_partner_id before insert or update of partner_id on public.sa_sales
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_project_id on public.sa_sales;
create trigger trg_sample_link_sa_sales_project_id before insert or update of project_id on public.sa_sales
  for each row execute function public.sample_link_guard('inv_projects', 'project_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_sales_account_id on public.sa_sales;
create trigger trg_sample_link_sa_sales_sales_account_id before insert or update of sales_account_id on public.sa_sales
  for each row execute function public.sample_link_guard('fin_accounts', 'sales_account_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_source_sales_order_id on public.sa_sales;
create trigger trg_sample_link_sa_sales_source_sales_order_id before insert or update of source_sales_order_id on public.sa_sales
  for each row execute function public.sample_link_guard('so_sales_orders', 'source_sales_order_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_tax_type_id on public.sa_sales;
create trigger trg_sample_link_sa_sales_tax_type_id before insert or update of tax_type_id on public.sa_sales
  for each row execute function public.sample_link_guard('quo_tax_types', 'tax_type_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_lines_item_id on public.sa_sales_lines;
create trigger trg_sample_link_sa_sales_lines_item_id before insert or update of item_id on public.sa_sales_lines
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_lines_lot_batch_id on public.sa_sales_lines;
create trigger trg_sample_link_sa_sales_lines_lot_batch_id before insert or update of lot_batch_id on public.sa_sales_lines
  for each row execute function public.sample_link_guard('inv_lot_batches', 'lot_batch_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_lines_sales_id on public.sa_sales_lines;
create trigger trg_sample_link_sa_sales_lines_sales_id before insert or update of sales_id on public.sa_sales_lines
  for each row execute function public.sample_link_guard('sa_sales', 'sales_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_lines_source_quotation_line_id on public.sa_sales_lines;
create trigger trg_sample_link_sa_sales_lines_source_quotation_line_id before insert or update of source_quotation_line_id on public.sa_sales_lines
  for each row execute function public.sample_link_guard('quo_quotation_lines', 'source_quotation_line_id', 'id');
drop trigger if exists trg_sample_link_sa_sales_lines_source_sales_order_line_id on public.sa_sales_lines;
create trigger trg_sample_link_sa_sales_lines_source_sales_order_line_id before insert or update of source_sales_order_line_id on public.sa_sales_lines
  for each row execute function public.sample_link_guard('so_sales_order_lines', 'source_sales_order_line_id', 'id');
drop trigger if exists trg_sample_link_sh_shipping_orders_location_id on public.sh_shipping_orders;
create trigger trg_sample_link_sh_shipping_orders_location_id before insert or update of location_id on public.sh_shipping_orders
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_sh_shipping_orders_partner_id on public.sh_shipping_orders;
create trigger trg_sample_link_sh_shipping_orders_partner_id before insert or update of partner_id on public.sh_shipping_orders
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_sh_shipping_orders_sales_order_id on public.sh_shipping_orders;
create trigger trg_sample_link_sh_shipping_orders_sales_order_id before insert or update of sales_order_id on public.sh_shipping_orders
  for each row execute function public.sample_link_guard('so_sales_orders', 'sales_order_id', 'id');
drop trigger if exists trg_sample_link_so_sales_order_lines_item_id on public.so_sales_order_lines;
create trigger trg_sample_link_so_sales_order_lines_item_id before insert or update of item_id on public.so_sales_order_lines
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_so_sales_order_lines_sales_order_id on public.so_sales_order_lines;
create trigger trg_sample_link_so_sales_order_lines_sales_order_id before insert or update of sales_order_id on public.so_sales_order_lines
  for each row execute function public.sample_link_guard('so_sales_orders', 'sales_order_id', 'id');
drop trigger if exists trg_sample_link_so_sales_order_lines_source_quotation_line_id on public.so_sales_order_lines;
create trigger trg_sample_link_so_sales_order_lines_source_quotation_line_id before insert or update of source_quotation_line_id on public.so_sales_order_lines
  for each row execute function public.sample_link_guard('quo_quotation_lines', 'source_quotation_line_id', 'id');
drop trigger if exists trg_sample_link_so_sales_order_release_lines_location_id on public.so_sales_order_release_lines;
create trigger trg_sample_link_so_sales_order_release_lines_location_id before insert or update of location_id on public.so_sales_order_release_lines
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_260385489937 on public.so_sales_order_release_lines;
create trigger trg_sample_link_260385489937 before insert or update of sales_order_line_id on public.so_sales_order_release_lines
  for each row execute function public.sample_link_guard('so_sales_order_lines', 'sales_order_line_id', 'id');
drop trigger if exists trg_sample_link_so_sales_order_slip_lines_sales_id on public.so_sales_order_slip_lines;
create trigger trg_sample_link_so_sales_order_slip_lines_sales_id before insert or update of sales_id on public.so_sales_order_slip_lines
  for each row execute function public.sample_link_guard('sa_sales', 'sales_id', 'id');
drop trigger if exists trg_sample_link_so_sales_order_slip_lines_sales_order_line_id on public.so_sales_order_slip_lines;
create trigger trg_sample_link_so_sales_order_slip_lines_sales_order_line_id before insert or update of sales_order_line_id on public.so_sales_order_slip_lines
  for each row execute function public.sample_link_guard('so_sales_order_lines', 'sales_order_line_id', 'id');
drop trigger if exists trg_sample_link_so_sales_orders_currency_id on public.so_sales_orders;
create trigger trg_sample_link_so_sales_orders_currency_id before insert or update of currency_id on public.so_sales_orders
  for each row execute function public.sample_link_guard('quo_currencies', 'currency_id', 'id');
drop trigger if exists trg_sample_link_so_sales_orders_location_id on public.so_sales_orders;
create trigger trg_sample_link_so_sales_orders_location_id before insert or update of location_id on public.so_sales_orders
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_so_sales_orders_partner_id on public.so_sales_orders;
create trigger trg_sample_link_so_sales_orders_partner_id before insert or update of partner_id on public.so_sales_orders
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_so_sales_orders_project_id on public.so_sales_orders;
create trigger trg_sample_link_so_sales_orders_project_id before insert or update of project_id on public.so_sales_orders
  for each row execute function public.sample_link_guard('inv_projects', 'project_id', 'id');
drop trigger if exists trg_sample_link_so_sales_orders_source_quotation_id on public.so_sales_orders;
create trigger trg_sample_link_so_sales_orders_source_quotation_id before insert or update of source_quotation_id on public.so_sales_orders
  for each row execute function public.sample_link_guard('quo_quotations', 'source_quotation_id', 'id');
drop trigger if exists trg_sample_link_so_sales_orders_tax_type_id on public.so_sales_orders;
create trigger trg_sample_link_so_sales_orders_tax_type_id before insert or update of tax_type_id on public.so_sales_orders
  for each row execute function public.sample_link_guard('quo_tax_types', 'tax_type_id', 'id');
drop trigger if exists trg_sample_link_sr_sales_return_lines_item_id on public.sr_sales_return_lines;
create trigger trg_sample_link_sr_sales_return_lines_item_id before insert or update of item_id on public.sr_sales_return_lines
  for each row execute function public.sample_link_guard('inv_items', 'item_id', 'id');
drop trigger if exists trg_sample_link_sr_sales_return_lines_sales_line_id on public.sr_sales_return_lines;
create trigger trg_sample_link_sr_sales_return_lines_sales_line_id before insert or update of sales_line_id on public.sr_sales_return_lines
  for each row execute function public.sample_link_guard('sa_sales_lines', 'sales_line_id', 'id');
drop trigger if exists trg_sample_link_sr_sales_return_lines_sales_return_id on public.sr_sales_return_lines;
create trigger trg_sample_link_sr_sales_return_lines_sales_return_id before insert or update of sales_return_id on public.sr_sales_return_lines
  for each row execute function public.sample_link_guard('sr_sales_returns', 'sales_return_id', 'id');
drop trigger if exists trg_sample_link_sr_sales_returns_partner_id on public.sr_sales_returns;
create trigger trg_sample_link_sr_sales_returns_partner_id before insert or update of partner_id on public.sr_sales_returns
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_sr_sales_returns_sales_id on public.sr_sales_returns;
create trigger trg_sample_link_sr_sales_returns_sales_id before insert or update of sales_id on public.sr_sales_returns
  for each row execute function public.sample_link_guard('sa_sales', 'sales_id', 'id');
drop trigger if exists trg_sample_link_svc_jobs_coordinator_employee_id on public.svc_jobs;
create trigger trg_sample_link_svc_jobs_coordinator_employee_id before insert or update of coordinator_employee_id on public.svc_jobs
  for each row execute function public.sample_link_guard('hr_employees', 'coordinator_employee_id', 'id');
drop trigger if exists trg_sample_link_svc_jobs_location_id on public.svc_jobs;
create trigger trg_sample_link_svc_jobs_location_id before insert or update of location_id on public.svc_jobs
  for each row execute function public.sample_link_guard('inv_locations', 'location_id', 'id');
drop trigger if exists trg_sample_link_svc_jobs_partner_id on public.svc_jobs;
create trigger trg_sample_link_svc_jobs_partner_id before insert or update of partner_id on public.svc_jobs
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_wm_automation_rules_workspace_id on public.wm_automation_rules;
create trigger trg_sample_link_wm_automation_rules_workspace_id before insert or update of workspace_id on public.wm_automation_rules
  for each row execute function public.sample_link_guard('wm_workspaces', 'workspace_id', 'id');
drop trigger if exists trg_sample_link_wm_columns_workspace_id on public.wm_columns;
create trigger trg_sample_link_wm_columns_workspace_id before insert or update of workspace_id on public.wm_columns
  for each row execute function public.sample_link_guard('wm_workspaces', 'workspace_id', 'id');
drop trigger if exists trg_sample_link_wm_dashboard_widgets_dashboard_id on public.wm_dashboard_widgets;
create trigger trg_sample_link_wm_dashboard_widgets_dashboard_id before insert or update of dashboard_id on public.wm_dashboard_widgets
  for each row execute function public.sample_link_guard('wm_dashboards', 'dashboard_id', 'id');
drop trigger if exists trg_sample_link_wm_dashboards_workspace_id on public.wm_dashboards;
create trigger trg_sample_link_wm_dashboards_workspace_id before insert or update of workspace_id on public.wm_dashboards
  for each row execute function public.sample_link_guard('wm_workspaces', 'workspace_id', 'id');
drop trigger if exists trg_sample_link_wm_work_items_blocked_by_item_id on public.wm_work_items;
create trigger trg_sample_link_wm_work_items_blocked_by_item_id before insert or update of blocked_by_item_id on public.wm_work_items
  for each row execute function public.sample_link_guard('wm_work_items', 'blocked_by_item_id', 'id');
drop trigger if exists trg_sample_link_wm_work_items_column_id on public.wm_work_items;
create trigger trg_sample_link_wm_work_items_column_id before insert or update of column_id on public.wm_work_items
  for each row execute function public.sample_link_guard('wm_columns', 'column_id', 'id');
drop trigger if exists trg_sample_link_wm_work_items_legacy_crm_task_id on public.wm_work_items;
create trigger trg_sample_link_wm_work_items_legacy_crm_task_id before insert or update of legacy_crm_task_id on public.wm_work_items
  for each row execute function public.sample_link_guard('crm_follow_up_tasks', 'legacy_crm_task_id', 'id');
drop trigger if exists trg_sample_link_wm_work_items_partner_id on public.wm_work_items;
create trigger trg_sample_link_wm_work_items_partner_id before insert or update of partner_id on public.wm_work_items
  for each row execute function public.sample_link_guard('inv_partners', 'partner_id', 'id');
drop trigger if exists trg_sample_link_wm_work_items_quotation_id on public.wm_work_items;
create trigger trg_sample_link_wm_work_items_quotation_id before insert or update of quotation_id on public.wm_work_items
  for each row execute function public.sample_link_guard('quo_quotations', 'quotation_id', 'id');
drop trigger if exists trg_sample_link_wm_work_items_workspace_id on public.wm_work_items;
create trigger trg_sample_link_wm_work_items_workspace_id before insert or update of workspace_id on public.wm_work_items
  for each row execute function public.sample_link_guard('wm_workspaces', 'workspace_id', 'id');
drop trigger if exists trg_sample_link_wm_workspaces_inv_project_id on public.wm_workspaces;
create trigger trg_sample_link_wm_workspaces_inv_project_id before insert or update of inv_project_id on public.wm_workspaces
  for each row execute function public.sample_link_guard('inv_projects', 'inv_project_id', 'id');
drop trigger if exists trg_sample_link_wm_workspaces_job_cost_project_id on public.wm_workspaces;
create trigger trg_sample_link_wm_workspaces_job_cost_project_id before insert or update of job_cost_project_id on public.wm_workspaces
  for each row execute function public.sample_link_guard('job_cost_projects', 'job_cost_project_id', 'id');

commit;
