-- P03 reversible sample-data engine: batches, row registry, tagging triggers.
begin;

-- Widen master codes so SMP- prefixed demo masters fit (real rows keep existing codes).
alter table public.inv_items alter column item_code type varchar(32) using rtrim(item_code);
alter table public.inv_partners alter column partner_code type varchar(32) using rtrim(partner_code);
alter table public.inv_locations alter column location_code type varchar(32) using rtrim(location_code);

create table if not exists public.sample_batches (
  id bigserial primary key,
  tenant_id bigint not null references public.tenants(id) on delete cascade,
  dataset_code text not null,
  dataset_version int not null,
  tier text not null check (tier in ('lite','standard')),
  anchor_date date not null,
  status text not null check (status in ('loading','loaded','removing','removed','failed')),
  idempotency_key text not null,
  requested_by_user_id bigint references public.users(id),
  progress jsonb not null default '{}',
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  removed_at timestamptz,
  unique (tenant_id, idempotency_key)
);

create unique index if not exists sample_batches_one_active on public.sample_batches(tenant_id)
  where status in ('loading','loaded','removing');

create table if not exists public.sample_batch_rows (
  batch_id bigint not null references public.sample_batches(id) on delete cascade,
  table_name text not null,
  row_id text not null,
  seq bigserial,
  primary key (batch_id, table_name, row_id)
);

create index if not exists idx_sample_batch_rows_lookup on public.sample_batch_rows(table_name, row_id);
create index if not exists idx_sample_batch_rows_batch_seq on public.sample_batch_rows(batch_id, seq desc);

create table if not exists public.sample_batch_files (
  batch_id bigint not null references public.sample_batches(id) on delete cascade,
  storage_bucket text not null,
  object_path text not null,
  primary key (batch_id, storage_bucket, object_path)
);

insert into public.permission_registry (permission_code, module_code, feature_key, label, sort_order) values
  ('settings.sample_data', 'core', 'sample_data', 'Sample dataset load & remove', 17)
on conflict (permission_code) do update
set module_code = excluded.module_code,
    feature_key = excluded.feature_key,
    label = excluded.label,
    sort_order = excluded.sort_order;

-- Grant write only to roles that already exist for the tenant (store_admin is the owner preset).
insert into public.tenant_role_permissions (tenant_id, role_code, permission_code, access_level)
select t.id, 'store_admin', 'settings.sample_data', 'write'
from public.tenants t
where exists (
  select 1 from public.tenant_roles tr
  where tr.tenant_id = t.id and tr.role_code = 'store_admin'
)
on conflict (tenant_id, role_code, permission_code) do update
set access_level = excluded.access_level;

create or replace function public.sample_tag_row_before()
returns trigger
language plpgsql
as $$
begin
  new.sample_batch_id := nullif(current_setting('app.sample_write_batch', true), '')::bigint;
  return new;
end;
$$;

create or replace function public.sample_tag_row_after()
returns trigger
language plpgsql
as $$
declare
  batch_id bigint;
  pk_col text := coalesce(TG_ARGV[0], 'id');
  rid text;
begin
  batch_id := nullif(current_setting('app.sample_write_batch', true), '')::bigint;
  if batch_id is null then
    return new;
  end if;
  execute format('select ($1).%I::text', pk_col) using new into rid;
  insert into public.sample_batch_rows (batch_id, table_name, row_id)
  values (batch_id, TG_TABLE_NAME, rid)
  on conflict do nothing;
  return new;
end;
$$;

do $$
declare
  t text;
  tbls text[] := array[
    'approval_requests',
    'book_bookings',
    'chat_channel_members',
    'chat_channels',
    'chat_message_links',
    'chat_messages',
    'com_email_templates',
    'com_mail_messages',
    'com_sent_messages',
    'com_thread_links',
    'crm_alert_rules',
    'crm_follow_up_tasks',
    'crm_leads',
    'crm_notifications',
    'crm_opportunities',
    'crm_warranty_assets',
    'dl_delivery_trips',
    'dr_delivery_receipt_lines',
    'dr_delivery_receipts',
    'fin_accounts',
    'fin_bank_accounts',
    'fin_bank_statement_lines',
    'fin_bir_2307_certificates',
    'fin_bir_vat_workpaper',
    'fin_budget_headers',
    'fin_budget_lines',
    'fin_credit_note_lines',
    'fin_credit_notes',
    'fin_depreciation_runs',
    'fin_expenses',
    'fin_fiscal_periods',
    'fin_fiscal_years',
    'fin_fixed_assets',
    'fin_journal_entries',
    'fin_journal_entry_lines',
    'fin_official_receipts',
    'fin_payment_applications',
    'fin_payment_vouchers',
    'fin_receipt_applications',
    'fin_receipt_journal_lines',
    'fin_recurring_expenses',
    'fin_recurring_invoices',
    'fin_supplier_invoice_lines',
    'fin_supplier_invoices',
    'fin_vendor_credits',
    'fin_withholding_tax_codes',
    'fin_withholding_tax_lines',
    'gr_goods_receipt_line_lots',
    'gr_goods_receipt_lines',
    'gr_goods_receipt_serials',
    'gr_goods_receipt_slip_lines',
    'gr_goods_receipts',
    'hr_dtr_entries',
    'hr_employees',
    'hr_holidays',
    'hr_leave_balances',
    'hr_leave_requests',
    'hr_pay_periods',
    'hr_payslip_lines',
    'hr_payslips',
    'hr_remittance_batches',
    'hr_time_punches',
    'inv_departments',
    'inv_item_categories',
    'inv_item_location_balances',
    'inv_items',
    'inv_locations',
    'inv_lot_batches',
    'inv_partners',
    'inv_price_list_items',
    'inv_price_lists',
    'inv_projects',
    'inv_repair_order_lines',
    'inv_repair_orders',
    'inv_serial_events',
    'inv_serial_unit_sales_lines',
    'inv_serial_units',
    'inv_stock_adjustment_requests',
    'inv_stock_entries',
    'inv_stock_entry_lines',
    'inv_stock_movements',
    'job_cost_projects',
    'mfg_bom_lines',
    'mfg_boms',
    'mfg_work_orders',
    'po_purchase_order_lines',
    'po_purchase_orders',
    'pos_cash_movements',
    'pos_sessions',
    'pos_settings',
    'pos_tenders',
    'pr_approvals',
    'pr_purchase_request_lines',
    'pr_purchase_request_slip_lines',
    'pr_purchase_requests',
    'prt_purchase_returns',
    'qms_ncrs',
    'quo_currencies',
    'quo_quotation_lines',
    'quo_quotation_slip_lines',
    'quo_quotations',
    'quo_tax_types',
    'rfq_requests',
    'rfq_supplier_quotations',
    'sa_collective_invoice_sales',
    'sa_collective_invoices',
    'sa_commission_accruals',
    'sa_commission_rules',
    'sa_sales',
    'sa_sales_lines',
    'sh_shipping_orders',
    'so_sales_order_lines',
    'so_sales_order_release_lines',
    'so_sales_order_slip_lines',
    'so_sales_orders',
    'sr_sales_return_lines',
    'sr_sales_returns',
    'svc_jobs',
    'tenant_code_sequences',
    'tenant_daily_sequences',
    'wm_automation_rules',
    'wm_columns',
    'wm_dashboard_widgets',
    'wm_dashboards',
    'wm_work_items',
    'wm_workspaces'
  ];
begin
  foreach t in array tbls loop
    if to_regclass('public.' || t) is null then
      continue;
    end if;
    execute format('alter table public.%I add column if not exists sample_batch_id bigint', t);
    execute format(
      'create index if not exists %I on public.%I (sample_batch_id) where sample_batch_id is not null',
      'idx_' || t || '_sample_batch', t);
    if exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = t and column_name = 'id'
    ) then
      execute format('drop trigger if exists trg_sample_tag_before on public.%I', t);
      execute format('drop trigger if exists trg_sample_tag_after on public.%I', t);
      execute format(
        'create trigger trg_sample_tag_before before insert on public.%I for each row execute function public.sample_tag_row_before()', t);
      execute format(
        'create trigger trg_sample_tag_after after insert on public.%I for each row execute function public.sample_tag_row_after(''id'')', t);
    end if;
  end loop;
end;
$$;

commit;
