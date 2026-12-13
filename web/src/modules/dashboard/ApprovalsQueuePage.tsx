import { createEffect, createSignal, For, Show } from "solid-js";
import { apiFetch } from "../../shared/api";
import { showBlockerResult } from "../../shared/handleSaveResult";
import { useToast } from "../../shared/toast";
import { DashboardLayout } from "./DashboardLayout";
import { uiLabel } from "../../shared/branding/uiLabel";
import { Button, PageHeader, SimpleGate } from "../../ui";

type ApprovalRequest = {
  id: number;
  entity_type: string;
  entity_id: number;
  status: string;
  submitted_at: string;
  submitted_by?: string;
  entity_label?: string;
};

const ENTITY_LABELS: Record<string, string> = {
  sales_order: "Sales Order",
  purchase_order: "Purchase Order",
  purchase_request: "Purchase Request",
  journal_entry: "Journal Entry",
  collective_invoice: "Collective Invoice",
  sa_sales: "Sales",
  fin_supplier_invoice: "Purchase",
  inv_serial_adjustment_request: "Serial qty fix",
  inv_stock_adjustment_request: "Stock adjustment",
  fin_coa_replace_request: "Replace chart of accounts",
};

function entityLabel(type: string): string {
  return ENTITY_LABELS[type] ?? type.replace(/_/g, " ");
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function ApprovalsQueuePage() {
  const toast = useToast();
  const [loading, setLoading] = createSignal(true);
  const [items, setItems] = createSignal<ApprovalRequest[]>([]);
  const [busyKey, setBusyKey] = createSignal<string | null>(null);

  const load = async () => {
    setLoading(true);
    const res = await apiFetch<ApprovalRequest[]>("/api/v1/approvals/pending");
    setLoading(false);
    if (res.success && res.data) {
      setItems(res.data);
    } else {
      toast.error(res.message ?? "Couldn't load the approvals list. Refresh and try again.");
    }
  };

  createEffect(() => {
    void load();
  });

  const decide = async (row: ApprovalRequest, approve: boolean) => {
    const action = approve ? "approve" : "reject";
    const key = `${row.entity_type}:${row.entity_id}:${action}`;
    setBusyKey(key);
    let res;
    if (
      row.entity_type === "sa_sales" ||
      row.entity_type === "fin_supplier_invoice" ||
      row.entity_type === "inv_serial_adjustment_request" ||
      row.entity_type === "inv_stock_adjustment_request" ||
      row.entity_type === "fin_coa_replace_request"
    ) {
      const base =
        row.entity_type === "sa_sales"
          ? `/api/v1/sales/${row.entity_id}`
          : row.entity_type === "fin_supplier_invoice"
            ? `/api/v1/finance/supplier-invoices/${row.entity_id}`
            : row.entity_type === "inv_serial_adjustment_request"
              ? `/api/v1/inventory/serial-units/adjustment-requests/${row.entity_id}`
              : row.entity_type === "fin_coa_replace_request"
                ? `/api/v1/finance/accounts/coa-replace-requests/${row.entity_id}`
              : `/api/v1/inventory/stock-adjustment-requests/${row.entity_id}`;
      if (approve) {
        let approveBody: Record<string, string> = {};
        if (row.entity_type === "inv_stock_adjustment_request") {
          const remarks = window.prompt("Confirmation remarks (required to update inventory):");
          if (remarks === null) {
            setBusyKey(null);
            return;
          }
          if (!remarks.trim()) {
            setBusyKey(null);
            toast.warning("Add a short note explaining why you approve.");
            return;
          }
          approveBody = { remarks: remarks.trim() };
        }
        if (row.entity_type === "fin_coa_replace_request") {
          const ok = window.confirm(
            "Approve replacing the chart of accounts? Current accounts will be soft-deleted and the PH SME template loaded.",
          );
          if (!ok) {
            setBusyKey(null);
            return;
          }
        }
        res = await apiFetch(`${base}/approve`, {
          method: "POST",
          body: JSON.stringify(approveBody),
        });
      } else {
        const remarks = window.prompt("Rejection remarks (required):");
        if (remarks === null) {
          setBusyKey(null);
          return;
        }
        if (!remarks.trim()) {
          setBusyKey(null);
          toast.warning("Add a short note explaining why you reject.");
          return;
        }
        const rejectBody =
          row.entity_type === "fin_coa_replace_request"
            ? { decision_note: remarks.trim() }
            : { remarks: remarks.trim() };
        res = await apiFetch(`${base}/reject`, {
          method: "POST",
          body: JSON.stringify(rejectBody),
        });
      }
    } else {
      res = await apiFetch(`/api/v1/approvals/${row.entity_type}/${row.entity_id}/${action}`, {
        method: "POST",
        body: JSON.stringify({}),
      });
    }
    setBusyKey(null);
    if (!res.success) {
      showBlockerResult(res, toast, { fallbackTitle: approve ? "Couldn't approve this request. Refresh and try again." : "Couldn't reject this request. Refresh and try again." });
      return;
    }
    toast.success(res.message ?? (approve ? "Request approved." : "Request rejected."));
    void load();
  };

  const queueBody = () => (
    <>
      <Show when={!loading()} fallback={<p class="text-sm text-text-secondary">{uiLabel("common.loading")}</p>}>
        <Show
          when={items().length > 0}
          fallback={
            <p class="rounded-xl border border-stroke bg-white px-6 py-10 text-center text-sm text-text-secondary shadow-sm">
              No documents pending approval.
            </p>
          }
        >
          <div class="overflow-hidden rounded-xl border border-stroke bg-white shadow-sm">
            <table class="min-w-full text-sm">
              <thead class="bg-slate-50 text-left text-xs uppercase text-text-secondary">
                <tr>
                  <th class="px-4 py-3">Document</th>
                  <th class="px-4 py-3">Type</th>
                  <th class="px-4 py-3">Submitted</th>
                  <th class="px-4 py-3">Submitted by</th>
                  <th class="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                <For each={items()}>
                  {(row) => {
                    const approveKey = () => `${row.entity_type}:${row.entity_id}:approve`;
                    const rejectKey = () => `${row.entity_type}:${row.entity_id}:reject`;
                    const busy = () => busyKey() === approveKey() || busyKey() === rejectKey();
                    return (
                      <tr class="border-t border-stroke/60">
                        <td class="px-4 py-3 font-medium text-text-primary">
                          {row.entity_label ?? `#${row.entity_id}`}
                        </td>
                        <td class="px-4 py-3 text-text-secondary">{entityLabel(row.entity_type)}</td>
                        <td class="px-4 py-3 text-text-secondary">{formatDate(row.submitted_at)}</td>
                        <td class="px-4 py-3 text-text-secondary">{row.submitted_by || "—"}</td>
                        <td class="px-4 py-3 text-right">
                          <div class="flex justify-end gap-2">
                            <button
                              type="button"
                              class="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                              disabled={busy()}
                              onClick={() => void decide(row, true)}
                            >
                              {busyKey() === approveKey() ? "…" : "Approve"}
                            </button>
                            <button
                              type="button"
                              class="rounded-lg border border-stroke px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                              disabled={busy()}
                              onClick={() => void decide(row, false)}
                            >
                              {busyKey() === rejectKey() ? "…" : "Reject"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }}
                </For>
              </tbody>
            </table>
          </div>
        </Show>
      </Show>
    </>
  );

  const fullHeader = () => (
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-semibold text-text-primary">Approvals queue</h2>
        <p class="text-sm text-text-secondary">Documents waiting for your approval decision.</p>
      </div>
      <button
        type="button"
        class="rounded-lg border border-stroke px-3 py-2 text-sm font-medium text-text-secondary transition hover:erp-panel"
        onClick={() => void load()}
      >
        Refresh
      </button>
    </div>
  );

  return (
    <DashboardLayout>
      <SimpleGate
        fallback={
          <>
            {fullHeader()}
            {queueBody()}
          </>
        }
      >
        <div class="content">
          <PageHeader
            crumb="Home"
            title="Needs your OK"
            why="Documents waiting for your approval decision."
            acts={
              <Button variant="secondary" size="sm" icon="act-refresh" onClick={() => void load()}>
                Refresh
              </Button>
            }
          />
          <div style={{ "margin-top": "16px" }}>{queueBody()}</div>
        </div>
      </SimpleGate>
    </DashboardLayout>
  );
}
