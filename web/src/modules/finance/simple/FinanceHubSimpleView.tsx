import { A } from "@solidjs/router";
import { Show } from "solid-js";
import { IconLabel, KpiCard, ModuleHub, PageHeader, StartTile } from "../../../ui";
import { useFinanceWorkspace } from "../../../shared/reports/useModuleReports";

export function FinanceHubSimpleView() {
  const workspace = useFinanceWorkspace();
  const s = () => workspace.data;

  return (
    <div class="content-stack">
      <PageHeader
        crumb="Money in & out"
        title="Money in & out"
        why="Collect from customers, pay suppliers, and keep the books straight."
        acts={
          <A href="/app/finance/receivables" class="btn primary">
            <IconLabel icon="st-paid" size={20}>
              Record payment in
            </IconLabel>
          </A>
        }
      />
      <ModuleHub
        kpis={
          <div class="kgrid">
            <KpiCard label="Customers who owe you" value={workspace.isLoading ? "…" : String(s()?.ar_customers ?? 0)} />
            <KpiCard label="Unpaid supplier bills" value={workspace.isLoading ? "…" : String(s()?.unpaid_supplier_invoices ?? 0)} />
            <KpiCard label="Draft journal entries" value={workspace.isLoading ? "…" : String(s()?.draft_journal_entries ?? 0)} />
            <KpiCard label="Bank lines to match" value={workspace.isLoading ? "…" : String(s()?.unmatched_bank_lines ?? 0)} />
          </div>
        }
        tiles={
          <>
            <StartTile href="/app/finance/collections" icon="st-paid" name="Payments in" why="Official receipts" />
            <StartTile href="/app/finance/disbursements" icon="mod-money" name="Payments out" why="Cheques and vouchers" />
            <StartTile href="/app/finance/acct-i/journal-entries" icon="ui-document" name="Journal entry" why="Manual books fix" count={s()?.draft_journal_entries ? `${s()!.draft_journal_entries} draft` : undefined} />
            <StartTile href="/app/finance/acct-i/bank-reconciliation" icon="mod-bank" name="Match bank" why="Clear the bank statement" count={s()?.unmatched_bank_lines ? `${s()!.unmatched_bank_lines} open` : undefined} />
            <StartTile href="/app/finance/receivables" icon="mod-sell" name="Collect payment" why="Apply to invoices" />
            <StartTile href="/app/finance/payables" icon="mod-buy" name="Pay supplier" why="Apply to bills" />
          </>
        }
      />
      <Show when={workspace.isError}>
        <p class="small" style={{ color: "var(--color-danger)" }}>
          Could not load money summary. Try refreshing the page.
        </p>
      </Show>
    </div>
  );
}