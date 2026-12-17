import { createQuery, useQueryClient } from "@tanstack/solid-query";
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { A, useSearchParams } from "@solidjs/router";
import { apiFetch } from "../../shared/api";
import {
  downloadBankStatementImportTemplate,
  importBankStatementCsv,
} from "../../shared/bankStatementCsvImport";
import { formatMoney } from "../../shared/money";
import { inputClass } from "../../shared/SpreadsheetGrid";
import { GridExportButtons } from "../../shared/gridExport";
import { useToast } from "../../shared/toast";
import { FinanceLayout } from "./FinanceLayout";
import { PageHeader, SimpleGate, KpiTile } from "../../ui";
import { uiLabel } from "../../shared/branding/uiLabel";

type BankAccount = { id: number; bank_account_code: string; bank_account_name: string };
type UnmatchedPayment = {
  payment_type: "official_receipt" | "payment_voucher";
  payment_id: number;
  payment_date: string;
  document_no: string;
  partner_name: string;
  payment_method: string;
  reference_no?: string;
  amount: number;
};
type StatementLine = {
  id: number;
  bank_account_id: number;
  statement_date: string;
  reference_no?: string;
  description?: string;
  amount: number;
  is_matched: boolean;
};

export default function BankReconciliationPage() {
  const toast = useToast();
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [bankAccountId, setBankAccountId] = createSignal(String(searchParams.bank_account_id ?? ""));
  const [selectedStatementLineId, setSelectedStatementLineId] = createSignal<number | null>(null);
  const [matching, setMatching] = createSignal<number | null>(null);
  const [pendingMatch, setPendingMatch] = createSignal<UnmatchedPayment | null>(null);
  const [importing, setImporting] = createSignal(false);
  let importFileInput: HTMLInputElement | undefined;

  const accounts = createQuery(() => ({
    queryKey: ["finance-bank-accounts-options"],
    queryFn: async () => {
      const res = await apiFetch<BankAccount[]>("/api/v1/finance/bank-accounts?page=1&pageSize=200&sort=bank_account_name&order=asc");
      if (!res.success) throw new Error(res.message ?? "Failed to load bank accounts");
      return res.data ?? [];
    },
  }));

  const statements = createQuery(() => {
    const qs = new URLSearchParams({ page: "1", pageSize: "100", unmatched_only: "true", include_suggestions: "true" });
    if (bankAccountId()) qs.set("bank_account_id", bankAccountId());
    return {
      queryKey: ["finance-bank-recon-statements", bankAccountId()],
      queryFn: async () => {
        const res = await apiFetch<StatementLine[]>(`/api/v1/finance/bank-reconciliation/statement-lines?${qs}`);
        if (!res.success) throw new Error(res.message ?? "Failed to load statement lines");
        return res.data ?? [];
      },
    };
  });

  const unmatched = createQuery(() => {
    const qs = new URLSearchParams({ page: "1", pageSize: "100", sort: "payment_date", order: "desc" });
    if (bankAccountId()) qs.set("bank_account_id", bankAccountId());
    return {
      queryKey: ["finance-bank-recon-unmatched", bankAccountId()],
      queryFn: async () => {
        const res = await apiFetch<UnmatchedPayment[]>(`/api/v1/finance/bank-reconciliation/unmatched?${qs}`);
        if (!res.success) throw new Error(res.message ?? "Failed to load unmatched payments");
        return res.data ?? [];
      },
    };
  });

  const selectedStatementLine = createMemo(() => (statements.data ?? []).find((s) => s.id === selectedStatementLineId()) ?? null);

  createEffect(() => {
    const fromUrl = String(searchParams.bank_account_id ?? "");
    if (fromUrl && fromUrl !== bankAccountId()) {
      setBankAccountId(fromUrl);
    }
  });

  createEffect(() => {
    const list = accounts.data;
    if (!list || list.length !== 1 || bankAccountId()) return;
    setBankAccountId(String(list[0].id));
  });

  const statementCount = createMemo(() => (statements.data ?? []).length);
  const unmatchedCount = createMemo(() => (unmatched.data ?? []).length);

  const sortedUnmatched = createMemo(() => {
    const stmt = selectedStatementLine();
    const rows = [...(unmatched.data ?? [])];
    if (!stmt) return rows;
    return rows.sort((a, b) => Math.abs(a.amount - stmt.amount) - Math.abs(b.amount - stmt.amount));
  });

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ["finance-bank-recon-statements"] });
    void client.invalidateQueries({ queryKey: ["finance-bank-recon-unmatched"] });
  };

  const handleImportFile = async (file: File) => {
    setImporting(true);
    try {
      const result = await importBankStatementCsv(file, bankAccountId() || undefined);
      if (!result.success) {
        toast.warning(result.message ?? "Import failed.");
        return;
      }
      const created = result.data?.created ?? 0;
      const failed = result.data?.failed ?? 0;
      const firstErr = result.data?.row_errors?.[0];
      const detail = firstErr ? ` Row ${firstErr.row}: ${firstErr.message}` : "";
      if (failed > 0) {
        toast.warning(`Imported ${created} line(s); ${failed} failed.${detail}`);
      } else {
        toast.success(`Imported ${created} statement line(s).`);
      }
      refresh();
    } catch {
      toast.warning("Import failed.");
    } finally {
      setImporting(false);
      if (importFileInput) importFileInput.value = "";
    }
  };

  const amountDelta = createMemo(() => {
    const stmt = selectedStatementLine();
    const pay = pendingMatch();
    if (!stmt || !pay) return null;
    return Math.abs(stmt.amount - pay.amount);
  });

  const match = async (row: UnmatchedPayment) => {
    const statementLine = selectedStatementLine();
    if (!statementLine) {
      toast.warning("Select a statement line first.");
      return;
    }
    setMatching(row.payment_id);
    const res = await apiFetch("/api/v1/finance/bank-reconciliation/match", {
      method: "POST",
      body: JSON.stringify({
        statement_line_id: statementLine.id,
        payment_type: row.payment_type,
        payment_id: row.payment_id,
      }),
    });
    setMatching(null);
    if (!res.success) {
      toast.warning(res.message ?? "Failed to match statement line.");
      return;
    }
    toast.success("Statement line matched.");
    setPendingMatch(null);
    setSelectedStatementLineId(null);
    refresh();
  };

  const simpleView = (
  <>
    <PageHeader
      title="Bank reconciliation"
      why="Match what the bank shows with receipts and payments you recorded."
    />
    <div class="kgrid">
      <KpiTile label="Statement lines" value={String(statementCount())} hint="Imported from your bank file" icon="mod-money" />
      <KpiTile label="Unmatched payments" value={String(unmatchedCount())} hint="Still need a statement line" icon="ui-warning" iconTone="warn" />
    </div>
    <p class="banner info">Use Full view to import CSV, pick a line, and confirm matches.</p>
  </>
  );

  const fullView = (
    <>
      <div class="mb-4 rounded-xl border border-stroke bg-slate-50 px-4 py-3 text-sm text-text-secondary">
        <p class="font-medium text-text-primary">Weekly bank reconciliation</p>
        <ol class="mt-2 list-decimal space-y-1 pl-5">
          <li>Select a bank account (or leave All to scan every account).</li>
          <li>Import a bank statement CSV (date, reference, description, amount).</li>
          <li>Click an unmatched statement line on the left.</li>
          <li>Match a payment on the right — closest amounts are listed first.</li>
        </ol>
        <p class="mt-2">
          Manage accounts in{" "}
          <A href="/app/finance/banking" class="text-brand-600 hover:underline">
            Banking
          </A>
          <Show when={bankAccountId()}>
            {" · "}
            <A href={`/app/finance/banking/${bankAccountId()}`} class="text-brand-600 hover:underline">
              Open register
            </A>
          </Show>
        </p>
      </div>

      <div class="mb-4 flex flex-wrap items-center gap-3">
        <label class="text-sm text-slate-700">
          Bank account
          <select
            class={`${inputClass} ml-2 w-72`}
            value={bankAccountId()}
            onChange={(e) => {
              const v = e.currentTarget.value;
              setBankAccountId(v);
              setSelectedStatementLineId(null);
              setSearchParams({ bank_account_id: v || undefined });
            }}
          >
            <option value="">All bank accounts</option>
            <For each={accounts.data ?? []}>
              {(acc) => (
                <option value={acc.id}>
                  {acc.bank_account_code} - {acc.bank_account_name}
                </option>
              )}
            </For>
          </select>
        </label>
        <button type="button" class="rounded-lg border border-stroke px-3 py-2 text-sm hover:bg-slate-50" onClick={refresh}>
          Refresh
        </button>
        <input
          ref={importFileInput}
          type="file"
          accept=".csv,.ofx,.qfx,text/csv,application/x-ofx,application/vnd.intu.qfx"
          class="hidden"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            if (file) void handleImportFile(file);
          }}
        />
        <button
          type="button"
          class="rounded-lg border border-stroke px-3 py-2 text-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={importing()}
          onClick={() => importFileInput?.click()}
        >
          {importing() ? "Importing…" : "Import CSV"}
        </button>
        <button
          type="button"
          class="rounded-lg border border-stroke px-3 py-2 text-sm hover:bg-slate-50"
          onClick={() => {
            void downloadBankStatementImportTemplate().catch(() => toast.warning("Could not download template."));
          }}
        >
          Template
        </button>
        <GridExportButtons
          title="Bank Reconciliation — Unmatched Statement Lines"
          filename="bank-recon-statement-lines"
          columns={[
            { key: "statement_date", header: "Date", value: (r) => String(r.statement_date ?? "") },
            { key: "reference", header: "Reference", value: (r) => String(r.reference_no || r.description || "") },
            { key: "amount", header: "Amount", value: (r) => Number(r.amount ?? 0) },
          ]}
          rows={() => (statements.data ?? []) as unknown as Record<string, unknown>[]}
        />
        <GridExportButtons
          title="Bank Reconciliation — Unmatched Payments"
          filename="bank-recon-unmatched-payments"
          columns={[
            { key: "payment_date", header: "Date", value: (r) => String(r.payment_date ?? "") },
            { key: "document_no", header: "Document", value: (r) => String(r.document_no ?? "") },
            { key: "partner_name", header: "Partner", value: (r) => String(r.partner_name ?? "") },
            { key: "payment_method", header: "Method", value: (r) => String(r.payment_method ?? "") },
            { key: "amount", header: "Amount", value: (r) => Number(r.amount ?? 0) },
          ]}
          rows={() => (unmatched.data ?? []) as unknown as Record<string, unknown>[]}
        />
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <div class="rounded-xl border border-stroke">
          <div class="flex items-center justify-between border-b border-stroke px-4 py-3">
            <div class="text-sm font-semibold">Statement lines (unmatched)</div>
            <span class="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-text-secondary">{statementCount()}</span>
          </div>
          <Show when={!statements.isLoading} fallback={<p class="p-4 text-sm text-slate-500">{uiLabel("common.loading")}</p>}>
            <Show
              when={(statements.data ?? []).length > 0}
              fallback={
                <div class="space-y-3 p-4 text-sm text-text-secondary">
                  <p>No unmatched statement lines.</p>
                  <p>
                    Use <span class="font-medium text-text-primary">Import CSV</span> above
                    {bankAccountId() ? "" : " (select a bank account first, or include bank_account_code in each row)"}.
                    Columns: date, reference, description, amount.
                  </p>
                </div>
              }
            >
            <table class="min-w-full text-sm">
              <thead class="bg-slate-50">
                <tr>
                  <th class="px-3 py-2 text-left w-8" />
                  <th class="px-3 py-2 text-left">Date</th>
                  <th class="px-3 py-2 text-left">Reference</th>
                  <th class="px-3 py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <For each={statements.data ?? []}>
                  {(row) => (
                    <tr
                      class="border-t border-slate-100 cursor-pointer"
                      classList={{ "bg-brand-50": selectedStatementLineId() === row.id }}
                      onClick={() => setSelectedStatementLineId(row.id)}
                    >
                      <td class="px-3 py-2">
                        <input type="radio" checked={selectedStatementLineId() === row.id} readOnly />
                      </td>
                      <td class="px-3 py-2">{row.statement_date}</td>
                      <td class="px-3 py-2">{row.reference_no || row.description || "—"}</td>
                      <td class="px-3 py-2 text-right">{formatMoney(row.amount)}</td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
            </Show>
          </Show>
        </div>

        <div class="rounded-xl border border-stroke">
          <div class="flex items-center justify-between border-b border-stroke px-4 py-3">
            <div class="text-sm font-semibold">Unmatched payments</div>
            <span class="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-text-secondary">{unmatchedCount()}</span>
          </div>
          <Show when={!unmatched.isLoading} fallback={<p class="p-4 text-sm text-slate-500">{uiLabel("common.loading")}</p>}>
            <Show
              when={sortedUnmatched().length > 0}
              fallback={<p class="p-4 text-sm text-text-secondary">No unmatched official receipts or payment vouchers for this filter.</p>}
            >
            <table class="min-w-full text-sm">
              <thead class="bg-slate-50">
                <tr>
                  <th class="px-3 py-2 text-left">Date</th>
                  <th class="px-3 py-2 text-left">Document</th>
                  <th class="px-3 py-2 text-left">Partner</th>
                  <th class="px-3 py-2 text-right">Amount</th>
                  <th class="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                <For each={sortedUnmatched()}>
                  {(row) => (
                    <tr class="border-t border-slate-100">
                      <td class="px-3 py-2">{row.payment_date}</td>
                      <td class="px-3 py-2">{row.document_no}</td>
                      <td class="px-3 py-2">{row.partner_name || "—"}</td>
                      <td class="px-3 py-2 text-right">{formatMoney(row.amount)}</td>
                      <td class="px-3 py-2 text-right">
                        <button
                          type="button"
                          class="rounded border border-stroke px-2 py-1 text-xs hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={!selectedStatementLine()}
                          title={selectedStatementLine() ? "Match to selected statement line" : "Select a statement line first"}
                          onClick={() => setPendingMatch(row)}
                        >
                          Match…
                        </button>
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
            </Show>
          </Show>
        </div>
      </div>

      <Show when={pendingMatch() && selectedStatementLine()}>
        <div class="fixed inset-0 z-50 flex items-end justify-center overflow-hidden bg-black/40 p-0 sm:items-center sm:overflow-y-auto sm:p-4">
          <div class="flex h-[min(100dvh,100svh)] max-h-[min(100dvh,100svh)] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-stroke bg-white shadow-lg sm:my-4 sm:h-auto sm:max-h-[min(100dvh,100svh)] sm:rounded-2xl">
            <div class="shrink-0 border-b border-stroke px-4 py-3">
              <h3 class="text-lg font-semibold text-text-primary">Confirm match</h3>
            </div>
            <div class="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <div class="space-y-2 text-sm text-text-secondary">
              <p>Statement: {selectedStatementLine()!.reference_no || selectedStatementLine()!.description || "—"} — {formatMoney(selectedStatementLine()!.amount)}</p>
              <p>Payment: {pendingMatch()!.document_no} — {formatMoney(pendingMatch()!.amount)}</p>
              <Show when={(amountDelta() ?? 0) > 0.01}>
                <p class="font-medium text-amber-700">Amount difference: {formatMoney(amountDelta()!)}</p>
              </Show>
            </div>
            </div>
            <div class="flex shrink-0 justify-end gap-2 border-t border-stroke px-4 pt-4" style={{ "padding-bottom": "max(0.75rem, env(safe-area-inset-bottom))" }}>
              <button type="button" class="rounded-lg border border-stroke px-4 py-2 text-sm" onClick={() => setPendingMatch(null)}>Cancel</button>
              <button
                type="button"
                class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                disabled={matching() !== null}
                onClick={() => pendingMatch() && void match(pendingMatch()!)}
              >
                {matching() !== null ? "Matching…" : "Confirm match"}
              </button>
            </div>
          </div>
        </div>
      </Show>
    </>
  );

  return (
    <FinanceLayout>
      <SimpleGate fallback={fullView}>{simpleView}</SimpleGate>
    </FinanceLayout>
  );
}
