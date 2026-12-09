"""One-off generator for P03 sample_batches migration and tables.go."""
from __future__ import annotations

import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[1]
REPO = ROOT.parent


def collect_tables() -> list[str]:
    tables: set[str] = set()
    cm = (REPO / "docs/demo-dataset/coverage-matrix.csv").read_text(encoding="utf-8")
    for line in cm.splitlines()[1:]:
        parts = line.split(",")
        if len(parts) < 3:
            continue
        blob = parts[2]
        for token in re.split(r"[,/]", blob):
            t = token.strip()
            t = re.sub(r"\s+.*", "", t)
            t = re.sub(r"[^a-z0-9_].*", "", t)
            if t and t[0].isalpha() and "_" in t:
                tables.add(t)
    ts = (REPO / "docs/demo-dataset/today-seed-tables.txt").read_text(encoding="utf-8")
    for m in re.finditer(r"insert into public\.(\w+)", ts):
        tables.add(m.group(1))
    extra = """
    inv_locations inv_item_categories inv_items inv_partners inv_price_lists inv_price_list_items
    quo_tax_types quo_quotations quo_quotation_lines quo_quotation_slip_lines
    hr_employees hr_pay_periods hr_payslips hr_payslip_lines hr_remittance_batches
    hr_dtr_entries hr_leave_requests hr_leave_balances hr_holidays hr_time_punches
    sa_sales sa_sales_lines so_sales_orders so_sales_order_lines so_sales_order_release_lines so_sales_order_slip_lines
    fin_official_receipts fin_receipt_applications fin_journal_entries fin_journal_entry_lines
    fin_supplier_invoices fin_supplier_invoice_lines fin_payment_vouchers fin_payment_applications
    fin_expenses fin_recurring_expenses fin_credit_notes fin_credit_note_lines fin_vendor_credits
    pr_purchase_requests pr_purchase_request_lines pr_purchase_request_slip_lines pr_approvals
    po_purchase_orders po_purchase_order_lines gr_goods_receipts gr_goods_receipt_lines
    gr_goods_receipt_slip_lines gr_goods_receipt_line_lots gr_goods_receipt_serials
    prt_purchase_returns sr_sales_returns sr_sales_return_lines
    inv_stock_entries inv_stock_entry_lines inv_stock_movements inv_item_location_balances
    inv_stock_adjustment_requests inv_serial_units inv_lot_batches inv_serial_events inv_serial_unit_sales_lines
    pos_settings pos_sessions pos_tenders pos_cash_movements
    approval_requests sa_collective_invoices sa_collective_invoice_sales fin_recurring_invoices
    sa_commission_rules sa_commission_accruals dr_delivery_receipts dr_delivery_receipt_lines
    dl_delivery_trips sh_shipping_orders rfq_requests rfq_supplier_quotations
    fin_bank_accounts fin_bank_statement_lines fin_accounts fin_fiscal_years fin_fiscal_periods
    fin_budget_headers fin_budget_lines fin_fixed_assets fin_depreciation_runs
    fin_withholding_tax_codes fin_withholding_tax_lines fin_bir_2307_certificates fin_bir_vat_workpaper
    crm_leads crm_opportunities crm_follow_up_tasks crm_warranty_assets crm_alert_rules crm_notifications
    mfg_boms mfg_bom_lines mfg_work_orders svc_jobs book_bookings qms_ncrs
    wm_workspaces wm_work_items wm_columns wm_dashboards wm_dashboard_widgets wm_automation_rules job_cost_projects
    chat_channels chat_channel_members chat_messages chat_message_links com_mail_messages com_sent_messages com_email_templates com_thread_links
    fin_receipt_journal_lines inv_departments inv_projects inv_repair_orders inv_repair_order_lines
    """
    tables.update(extra.split())
    skip = {"users", "tenant_roles", "user_data_scopes", "tenant_modules"}
    return sorted(t for t in tables if t not in skip and not t.startswith("("))


def write_tables_go(tables: list[str]) -> None:
    path = ROOT / "internal/modules/sampledata/tables.go"
    path.parent.mkdir(parents=True, exist_ok=True)
    lines = [
        "package sampledata",
        "",
        "// TaggedTables lists every table that may receive sample-data rows.",
        "// Generated from docs/demo-dataset volumes + coverage-matrix (P03).",
        "var TaggedTables = []string{",
    ]
    for t in tables:
        lines.append(f'\t"{t}",')
    lines.append("}")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_migration(tables: list[str]) -> None:
    array = ",\n".join(f"    '{t}'" for t in tables)
    sql = f"""-- P03 reversible sample-data engine: batches, row registry, tagging triggers.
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
  progress jsonb not null default '{{}}',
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

insert into public.tenant_role_permissions (tenant_id, role_code, permission_code, access_level)
select t.id, r.role_code, 'settings.sample_data', 'write'
from public.tenants t
cross join (values ('store_admin'), ('admin'), ('owner')) as r(role_code)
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
{array}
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
"""
    (ROOT / "migrations/347_sample_batches.sql").write_text(sql, encoding="utf-8")


def main() -> None:
    tables = collect_tables()
    write_tables_go(tables)
    write_migration(tables)
    print(f"generated {len(tables)} tagged tables")


if __name__ == "__main__":
    main()