import { createQuery, useQueryClient } from "@tanstack/solid-query";
import { A } from "@solidjs/router";
import { createMemo, createSignal, For, Show } from "solid-js";
import { SimpleGate } from "../../../ui";
import { SimpleDocumentList } from "../../simple/SimpleDocumentList";
import { mapVendorCredits } from "../../simple/simpleDocMappers";
import { apiFetch } from "../../../shared/api";
import { CustomFieldsSection, collectCustomFieldErrors } from "../../../shared/CustomFieldsSection";
import { handleSaveResult } from "../../../shared/handleSaveResult";
import { ModalField } from "../../../shared/ModalField";
import { formatPeso } from "../../../shared/money";
import { modalDismissClass } from "../../../shared/Modal";
import { RecordHistoryButton } from "../../../shared/RecordHistoryButton";
import {
  SupplierInvoicePickerModal,
  type SupplierInvoicePickerRow,
} from "../../../shared/SupplierInvoicePickerModal";
import { PURCHASES_ENTITY } from "../../../shared/entityTypes";
import { useFormFieldSettings } from "../../../shared/useFormFieldSettings";
import { useToast } from "../../../shared/toast";
import { uiLabel } from "../../../shared/branding/uiLabel";
import {
  PartnerSearchModal,
  type PartnerSearchRow,
} from "../../purchase-request/purchase-request/PartnerSearchModal";
import { openVendorCreditPrint } from "./vendorCreditPrint";

type VendorCredit = {
  id: number;
  credit_date: string;
  credit_no: string;
  partner_id?: number | null;
  vendor_name: string;
  amount_total: number;
  remaining_amount: number;
  status: string;
  reason: string;
  notes: string;
  journal_entry_id?: number | null;
};

export default function VendorCreditsPage() {
  const toast = useToast();
  const client = useQueryClient();
  const { byKey, fields } = useFormFieldSettings(PURCHASES_ENTITY.vendorCredit);
  const [status, setStatus] = createSignal("");
  const [createOpen, setCreateOpen] = createSignal(false);
  const [applyOpen, setApplyOpen] = createSignal<VendorCredit | null>(null);
  const [refundOpen, setRefundOpen] = createSignal<VendorCredit | null>(null);
  const [partnerPickerOpen, setPartnerPickerOpen] = createSignal(false);
  const [siPickerOpen, setSiPickerOpen] = createSignal(false);
  const [partnerId, setPartnerId] = createSignal<number | null>(null);
  const [vendorName, setVendorName] = createSignal("");
  const [amount, setAmount] = createSignal("0");
  const [reason, setReason] = createSignal("");
  const [creditDate, setCreditDate] = createSignal(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = createSignal("");
  const [customValues, setCustomValues] = createSignal<Record<string, unknown>>({});
  const [siId, setSiId] = createSignal<number | null>(null);
  const [siLabel, setSiLabel] = createSignal("");
  const [applyAmount, setApplyAmount] = createSignal("");
  const [refundMethod, setRefundMethod] = createSignal("cash");
  const [refundRef, setRefundRef] = createSignal("");
  const [saving, setSaving] = createSignal(false);
  const [busyId, setBusyId] = createSignal<number | null>(null);

  const list = createQuery(() => ({
    queryKey: ["vendor-credits", status()],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (status()) qs.set("status", status());
      const res = await apiFetch<VendorCredit[]>(`/api/v1/finance/vendor-credits?${qs}`);
      if (!res.success) throw new Error(res.message ?? "Failed to load vendor credits");
      return res.data ?? [];
    },
  }));

  const invalidate = () => void client.invalidateQueries({ queryKey: ["vendor-credits"] });

  const pickPartner = (row: PartnerSearchRow) => {
    setPartnerId(row.id);
    setVendorName(row.company_name);
  };

  const pickSi = (row: SupplierInvoicePickerRow) => {
    setSiId(row.id);
    setSiLabel(`${row.invoice_no} · ${row.partner_name || row.vendor_name || ""} · ${formatPeso(row.grand_total)}`);
  };

  const resetCreate = () => {
    setCreateOpen(false);
    setVendorName("");
    setPartnerId(null);
    setAmount("0");
    setReason("");
    setNotes("");
    setCustomValues({});
  };

  const create = async () => {
    const amt = Number(amount());
    if (!vendorName().trim()) {
      toast.warning("Select or enter a vendor.");
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.warning("Enter a valid amount.");
      return;
    }
    const customDefs = fields()
      .filter((f) => f.kind === "custom" && f.is_active && f.is_visible)
      .map((f) => ({ field_key: f.field_key, label: f.label, is_required: f.is_required }));
    const customErrs = collectCustomFieldErrors(customValues(), customDefs);
    if (Object.keys(customErrs).length > 0) {
      toast.warning(Object.values(customErrs)[0] ?? "Check custom fields.");
      return;
    }
    setSaving(true);
    const res = await apiFetch("/api/v1/finance/vendor-credits", {
      method: "POST",
      body: JSON.stringify({
        credit_date: creditDate(),
        vendor_name: vendorName().trim(),
        partner_id: partnerId(),
        amount_total: amt,
        reason: reason().trim(),
        notes: notes().trim() || undefined,
        status: "open",
        custom_values: customValues(),
      }),
    });
    setSaving(false);
    if (!handleSaveResult(res, toast, "Vendor credit created.")) return;
    resetCreate();
    invalidate();
  };

  const post = async (row: VendorCredit) => {
    setBusyId(row.id);
    const res = await apiFetch(`/api/v1/finance/vendor-credits/${row.id}/post`, { method: "POST" });
    setBusyId(null);
    if (!handleSaveResult(res, toast, "Vendor credit opened.")) return;
    invalidate();
  };

  const apply = async () => {
    const row = applyOpen();
    if (!row) return;
    const id = siId();
    const amt = Number(applyAmount() || row.remaining_amount);
    if (!id || !Number.isFinite(amt) || amt <= 0) {
      toast.warning("Select a supplier invoice and amount.");
      return;
    }
    setSaving(true);
    const res = await apiFetch(`/api/v1/finance/vendor-credits/${row.id}/apply`, {
      method: "POST",
      body: JSON.stringify({ supplier_invoice_id: id, applied_amount: amt }),
    });
    setSaving(false);
    if (!handleSaveResult(res, toast, "Vendor credit applied to supplier invoice.")) return;
    setApplyOpen(null);
    setSiId(null);
    setSiLabel("");
    setApplyAmount("");
    invalidate();
  };

  const convertToCash = async () => {
    const row = refundOpen();
    if (!row) return;
    setSaving(true);
    const res = await apiFetch<{ receipt_no: string; amount: number }>(
      `/api/v1/finance/vendor-credits/${row.id}/convert-to-cash`,
      {
        method: "POST",
        body: JSON.stringify({
          refund_method: refundMethod(),
          refund_reference: refundRef().trim(),
        }),
      },
    );
    setSaving(false);
    if (!res.success) {
      handleSaveResult(res, toast);
      return;
    }
    toast.success(`Refund received as OR ${res.data?.receipt_no ?? ""}.`);
    setRefundOpen(null);
    invalidate();
  };

  const simpleRows = createMemo(() => mapVendorCredits(list.data ?? []));
  const simpleView = (
    <SimpleDocumentList
      title="Vendor credits"
      why="Money back from suppliers — apply to bills or refund."
      rows={simpleRows()}
      loading={list.isLoading}
      primaryAction={{ label: "New vendor credit", onClick: () => setCreateOpen(true) }}
      q=""
      onSearch={() => {}}
    />
  );

  const fullList = (
    <>
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-xl font-semibold text-text-primary">Vendor Credits</h1>
          <p class="mt-1 text-sm text-text-secondary">
            AP credit memos. Apply to supplier invoices, or convert remaining balance to a cash refund (OR).
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <select
            class="rounded border border-stroke px-2 py-1.5 text-sm"
            value={status()}
            onChange={(e) => setStatus(e.currentTarget.value)}
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="open">Open</option>
            <option value="applied">Applied</option>
            <option value="refunded">Refunded</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button
            type="button"
            class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            onClick={() => setCreateOpen(true)}
          >
            New Vendor Credit
          </button>
        </div>
      </div>

      <Show when={!list.isLoading} fallback={<p class="text-sm text-text-secondary">{uiLabel("common.loading")}</p>}>
        <Show when={list.isError}>
          <p class="text-sm text-red-600">{(list.error as Error)?.message ?? "Failed to load."}</p>
        </Show>
        <div class="overflow-x-auto max-w-full min-w-0">
        <table class="min-w-full overflow-hidden rounded-lg border border-stroke text-sm">
          <thead class="bg-slate-50">
            <tr>
              <th class="px-3 py-2 text-left">No</th>
              <th class="px-3 py-2 text-left">Date</th>
              <th class="px-3 py-2 text-left">Vendor</th>
              <th class="px-3 py-2 text-left">Reason</th>
              <th class="px-3 py-2 text-right">Total</th>
              <th class="px-3 py-2 text-right">Remaining</th>
              <th class="px-3 py-2 text-left">Status</th>
              <th class="px-3 py-2 text-left">JE</th>
              <th class="px-3 py-2 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            <For each={list.data ?? []} fallback={<tr><td class="px-3 py-6 text-center text-text-secondary" colSpan={9}>No vendor credits yet.</td></tr>}>
              {(row) => (
                <tr class="border-t border-stroke/60">
                  <td class="px-3 py-2">{row.credit_no}</td>
                  <td class="px-3 py-2">{row.credit_date}</td>
                  <td class="px-3 py-2">{row.vendor_name || "—"}</td>
                  <td class="px-3 py-2">{row.reason || "—"}</td>
                  <td class="px-3 py-2 text-right">{formatPeso(row.amount_total)}</td>
                  <td class="px-3 py-2 text-right">{formatPeso(row.remaining_amount)}</td>
                  <td class="px-3 py-2 capitalize">{row.status}</td>
                  <td class="px-3 py-2">
                    <Show when={row.journal_entry_id} fallback={<span class="text-text-secondary">—</span>}>
                      <A href="/app/finance/acct-i/journal-entries" class="text-brand-600 hover:underline">
                        #{row.journal_entry_id}
                      </A>
                    </Show>
                  </td>
                  <td class="px-3 py-2">
                    <div class="flex flex-wrap gap-2">
                      <button type="button" class="text-brand-600 hover:underline" onClick={() => openVendorCreditPrint(row.id)}>
                        Print
                      </button>
                      <RecordHistoryButton
                        targetType="vendor_credit"
                        targetId={row.id}
                        title={`History — ${row.credit_no}`}
                      />
                      <Show when={row.status === "draft"}>
                        <button type="button" class="text-brand-600 hover:underline disabled:opacity-50" disabled={busyId() === row.id} onClick={() => void post(row)}>
                          Open
                        </button>
                      </Show>
                      <Show when={(row.status === "open" || row.status === "applied") && row.remaining_amount > 0}>
                        <button
                          type="button"
                          class="text-brand-600 hover:underline"
                          onClick={() => {
                            setApplyOpen(row);
                            setApplyAmount(String(row.remaining_amount));
                            setSiId(null);
                            setSiLabel("");
                          }}
                        >
                          Apply
                        </button>
                        <button type="button" class="text-brand-600 hover:underline" onClick={() => setRefundOpen(row)}>
                          Convert to cash
                        </button>
                      </Show>
                    </div>
                  </td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
        </div>
      </Show>
    </>
  );

  return (
    <div class="space-y-4 p-4 md:p-6">
      <SimpleGate fallback={fullList}>{simpleView}</SimpleGate>

      <Show when={createOpen()}>
        <div class="fixed inset-0 z-[55] flex items-end justify-center overflow-hidden bg-slate-900/40 p-0 sm:items-center sm:overflow-y-auto sm:p-4">
          <div class="flex max-h-[min(100dvh,100svh)] w-full  flex-col overflow-y-auto rounded-t-2xl border border-stroke bg-white p-6 shadow-xl sm:my-4 sm:max-h-[min(100dvh,100svh)] sm:rounded-2xl">
            <div class="mb-4 flex items-center justify-between">
              <h2 class="text-lg font-semibold">New Vendor Credit</h2>
              <button type="button" class={modalDismissClass} onClick={resetCreate}>Close</button>
            </div>
            <ModalField settings={byKey} fieldKey="credit_date" fallbackLabel="Date" fallbackRequired>
              {(m) => (
                <input
                  type="date"
                  class="mt-1 w-full rounded border border-stroke px-2 py-1.5"
                  value={creditDate()}
                  disabled={m.disabled}
                  onInput={(e) => setCreditDate(e.currentTarget.value)}
                  {...m.inputProps}
                />
              )}
            </ModalField>
            <ModalField settings={byKey} fieldKey="vendor_name" fallbackLabel="Vendor" fallbackRequired>
              {(m) => (
                <div class="mt-1 flex gap-2">
                  <input
                    class="w-full rounded border border-stroke px-2 py-1.5"
                    value={vendorName()}
                    disabled={m.disabled}
                    onInput={(e) => setVendorName(e.currentTarget.value)}
                    placeholder={m.placeholder || "Vendor name"}
                    {...m.inputProps}
                  />
                  <button type="button" class="shrink-0 rounded-lg border border-stroke px-3 py-1.5 text-sm hover:bg-slate-50" onClick={() => setPartnerPickerOpen(true)}>
                    Find…
                  </button>
                </div>
              )}
            </ModalField>
            <ModalField settings={byKey} fieldKey="amount_total" fallbackLabel="Amount" fallbackRequired>
              {(m) => (
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  class="mt-1 w-full rounded border border-stroke px-2 py-1.5"
                  value={amount()}
                  disabled={m.disabled}
                  onInput={(e) => setAmount(e.currentTarget.value)}
                  {...m.inputProps}
                />
              )}
            </ModalField>
            <ModalField settings={byKey} fieldKey="reason" fallbackLabel="Reason">
              {(m) => (
                <input
                  class="mt-1 w-full rounded border border-stroke px-2 py-1.5"
                  value={reason()}
                  disabled={m.disabled}
                  onInput={(e) => setReason(e.currentTarget.value)}
                  placeholder={m.placeholder || "Overpayment, price adjustment…"}
                  {...m.inputProps}
                />
              )}
            </ModalField>
            <ModalField settings={byKey} fieldKey="notes" fallbackLabel="Notes" span="full">
              {(m) => (
                <textarea
                  rows={2}
                  class="mt-1 w-full rounded border border-stroke px-2 py-1.5"
                  value={notes()}
                  disabled={m.disabled}
                  placeholder={m.placeholder || "Optional notes"}
                  onInput={(e) => setNotes(e.currentTarget.value)}
                  {...m.inputProps}
                />
              )}
            </ModalField>
            <CustomFieldsSection
              entityType={PURCHASES_ENTITY.vendorCredit}
              values={customValues}
              onChange={(key, value) => setCustomValues((prev) => ({ ...prev, [key]: value }))}
            />
            <button type="button" class="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50" disabled={saving()} onClick={() => void create()}>
              {saving() ? "Saving…" : "Create"}
            </button>
          </div>
        </div>
      </Show>

      <Show when={applyOpen()}>
        <div class="fixed inset-0 z-[55] flex items-end justify-center overflow-hidden bg-slate-900/40 p-0 sm:items-center sm:overflow-y-auto sm:p-4">
          <div class="flex max-h-[min(100dvh,100svh)] w-full  flex-col overflow-y-auto rounded-t-2xl border border-stroke bg-white p-6 shadow-xl sm:my-4 sm:max-h-[min(100dvh,100svh)] sm:rounded-2xl">
            <div class="mb-4 flex items-center justify-between">
              <h2 class="text-lg font-semibold">Apply {applyOpen()!.credit_no}</h2>
              <button type="button" class={modalDismissClass} onClick={() => setApplyOpen(null)}>Close</button>
            </div>
            <p class="mb-3 text-sm text-text-secondary">Remaining: {formatPeso(applyOpen()!.remaining_amount)}</p>
            <label class="mb-3 block text-sm">
              <span class="text-text-secondary">Supplier invoice</span>
              <div class="mt-1 flex gap-2">
                <input
                  class="w-full rounded border border-stroke px-2 py-1.5"
                  readOnly
                  value={siLabel() || (siId() ? `SI #${siId()}` : "")}
                  placeholder="Select an invoice…"
                />
                <button type="button" class="shrink-0 rounded-lg border border-stroke px-3 py-1.5 text-sm hover:bg-slate-50" onClick={() => setSiPickerOpen(true)}>
                  Find…
                </button>
              </div>
            </label>
            <label class="mb-4 block text-sm">
              <span class="text-text-secondary">Amount to apply</span>
              <input type="number" min="0" step="0.01" class="mt-1 w-full rounded border border-stroke px-2 py-1.5" value={applyAmount()} onInput={(e) => setApplyAmount(e.currentTarget.value)} />
            </label>
            <button type="button" class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50" disabled={saving()} onClick={() => void apply()}>
              {saving() ? "Applying…" : "Apply to invoice"}
            </button>
          </div>
        </div>
      </Show>

      <Show when={refundOpen()}>
        <div class="fixed inset-0 z-[55] flex items-end justify-center overflow-hidden bg-slate-900/40 p-0 sm:items-center sm:overflow-y-auto sm:p-4">
          <div class="flex max-h-[min(100dvh,100svh)] w-full  flex-col overflow-y-auto rounded-t-2xl border border-stroke bg-white p-6 shadow-xl sm:my-4 sm:max-h-[min(100dvh,100svh)] sm:rounded-2xl">
            <div class="mb-4 flex items-center justify-between">
              <h2 class="text-lg font-semibold">Convert to cash</h2>
              <button type="button" class={modalDismissClass} onClick={() => setRefundOpen(null)}>Close</button>
            </div>
            <p class="mb-3 text-sm text-text-secondary">
              Record refund received of {formatPeso(refundOpen()!.remaining_amount)} for {refundOpen()!.credit_no}.
            </p>
            <label class="mb-3 block text-sm">
              <span class="text-text-secondary">Method</span>
              <select class="mt-1 w-full rounded border border-stroke px-2 py-1.5" value={refundMethod()} onChange={(e) => setRefundMethod(e.currentTarget.value)}>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank transfer</option>
                <option value="check">Check</option>
              </select>
            </label>
            <label class="mb-4 block text-sm">
              <span class="text-text-secondary">Reference (optional)</span>
              <input class="mt-1 w-full rounded border border-stroke px-2 py-1.5" value={refundRef()} onInput={(e) => setRefundRef(e.currentTarget.value)} />
            </label>
            <p class="mb-4 text-xs text-text-secondary">An Official Receipt will be created for the vendor refund.</p>
            <button type="button" class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50" disabled={saving()} onClick={() => void convertToCash()}>
              {saving() ? "Processing…" : "Convert to cash"}
            </button>
          </div>
        </div>
      </Show>

      <PartnerSearchModal open={partnerPickerOpen()} onClose={() => setPartnerPickerOpen(false)} onSelect={pickPartner} />
      <SupplierInvoicePickerModal
        open={siPickerOpen()}
        onClose={() => setSiPickerOpen(false)}
        onSelect={pickSi}
        initialQ={applyOpen()?.vendor_name ?? ""}
        partnerId={applyOpen()?.partner_id}
      />
    </div>
  );
}
