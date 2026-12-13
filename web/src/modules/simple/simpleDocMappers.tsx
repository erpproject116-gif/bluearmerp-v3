import type { StatusTone } from "../../ui";
import type { SimpleDocRow } from "./SimpleDocumentList";
import { poStatusTone } from "./SimpleDocumentList";

export function mapPurchaseOrders(rows: Array<{ id: number; purchase_order_no: string; partner_name: string; grand_total: number; progress_status: string; status: string }>): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.purchase_order_no,
    subtitle: r.partner_name,
    amount: r.grand_total,
    statusTone: poStatusTone(r.progress_status || r.status),
    statusLabel: r.progress_status || r.status,
  }));
}

export function mapSupplierInvoices(rows: Array<{ id: number; invoice_no?: string; supplier_invoice_no?: string; partner_name?: string; grand_total?: number; progress_status?: string; status?: string }>): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.supplier_invoice_no ?? r.invoice_no ?? `Bill #${r.id}`,
    subtitle: r.partner_name,
    amount: r.grand_total ?? null,
    statusTone: poStatusTone(r.progress_status ?? r.status ?? "open"),
    statusLabel: r.progress_status ?? r.status ?? "Open",
  }));
}

export function mapOfficialReceipts(rows: Array<{ id: number; official_receipt_no: string; partner_name?: string; total_amount?: number; status?: string }>): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.official_receipt_no,
    subtitle: r.partner_name,
    amount: r.total_amount ?? null,
    statusTone: poStatusTone(r.status ?? "done"),
    statusLabel: r.status ?? "Posted",
  }));
}

export function mapPaymentVouchers(rows: Array<{ id: number; payment_voucher_no: string; partner_name?: string; total_amount?: number; approval_status?: string; status?: string }>): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.payment_voucher_no,
    subtitle: r.partner_name,
    amount: r.total_amount ?? null,
    statusTone: poStatusTone(r.approval_status ?? r.status ?? "open"),
    statusLabel: r.approval_status ?? r.status ?? "Open",
  }));
}

export function mapRfq(rows: Array<{ id: number; rfq_no: string; status: string; title?: string; line_count?: number }>): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.rfq_no,
    subtitle: r.title ?? (r.line_count != null ? `${r.line_count} line(s)` : undefined),
    statusTone: poStatusTone(r.status),
    statusLabel: r.status,
  }));
}

export function mapItems(rows: Array<{ id: number; item_code: string; item_name: string; status: string }>): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.item_name,
    subtitle: r.item_code,
    statusTone: r.status === "active" ? "done" : ("void" as StatusTone),
    statusLabel: r.status,
  }));
}

export function mapQuotations(
  rows: Array<{ id: number; reference_no: string; customer_name: string; grand_total: number; progress_status: string }>,
): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.reference_no,
    subtitle: r.customer_name,
    amount: r.grand_total,
    statusTone: poStatusTone(r.progress_status),
    statusLabel: r.progress_status.replace(/_/g, " "),
  }));
}

export function mapSalesOrders(
  rows: Array<{ id: number; sales_order_no: string; customer_name: string; grand_total: number; progress_status: string }>,
): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.sales_order_no,
    subtitle: r.customer_name,
    amount: r.grand_total,
    statusTone: poStatusTone(r.progress_status),
    statusLabel: r.progress_status.replace(/_/g, " "),
  }));
}

export function mapDeliveryReceipts(
  rows: Array<{ id: number; delivery_no: string; partner_name: string; status: string; sales_order_no?: string }>,
): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.delivery_no,
    subtitle: [r.partner_name, r.sales_order_no].filter(Boolean).join(" · "),
    statusTone: poStatusTone(r.status),
    statusLabel: r.status,
  }));
}

export function mapSalesReturns(
  rows: Array<{ id: number; return_no: string; return_date: string; grand_total: number; status: string }>,
): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.return_no,
    subtitle: r.return_date,
    amount: r.grand_total,
    statusTone: poStatusTone(r.status),
    statusLabel: r.status,
  }));
}

export function mapGoodsReceipts(
  rows: Array<{ id: number; purchase_order_no?: string; status: string; partner_name?: string }>,
): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.purchase_order_no ?? `GR #${r.id}`,
    subtitle: r.partner_name,
    statusTone: poStatusTone(r.status),
    statusLabel: r.status,
  }));
}

export function mapExpenses(
  rows: Array<{ id: number; expense_no: string; vendor_name: string; amount: number; tax_amount?: number; payment_status: string }>,
): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.expense_no,
    subtitle: r.vendor_name,
    amount: r.amount + (r.tax_amount ?? 0),
    statusTone: poStatusTone(r.payment_status),
    statusLabel: r.payment_status,
  }));
}

export function mapVendorCredits(
  rows: Array<{ id: number; credit_no: string; vendor_name: string; amount_total: number; status: string }>,
): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.credit_no,
    subtitle: r.vendor_name,
    amount: r.amount_total,
    statusTone: poStatusTone(r.status),
    statusLabel: r.status,
  }));
}

export function mapPurchaseReturns(
  rows: Array<{ id: number; return_no: string; return_date: string; grand_total: number; status: string }>,
): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.return_no,
    subtitle: r.return_date,
    amount: r.grand_total,
    statusTone: poStatusTone(r.status),
    statusLabel: r.status,
  }));
}

export function mapJournalEntries(
  rows: Array<{ id: number; entry_no: string; status: string; total_debit?: number; remarks?: string }>,
): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.entry_no,
    subtitle: r.remarks,
    amount: r.total_debit ?? null,
    statusTone: poStatusTone(r.status),
    statusLabel: r.status,
  }));
}

export function mapStockTransferLines(
  rows: Array<{ id: number; entry_no: string; item_name: string; status: string; from_location_name?: string; to_location_name?: string }>,
): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.entry_no,
    subtitle: [r.item_name, r.from_location_name, r.to_location_name].filter(Boolean).join(" → "),
    statusTone: poStatusTone(r.status),
    statusLabel: r.status,
  }));
}

export function mapStockAdjustments(
  rows: Array<{ id: number; item_name: string; item_code: string; location_name: string; status: string; qty_delta: number }>,
): SimpleDocRow[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.item_name,
    subtitle: `${r.item_code} · ${r.location_name} (${r.qty_delta >= 0 ? "+" : ""}${r.qty_delta})`,
    statusTone: poStatusTone(r.status),
    statusLabel: r.status,
  }));
}