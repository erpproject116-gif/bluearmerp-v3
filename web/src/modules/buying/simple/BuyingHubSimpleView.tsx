import { A } from "@solidjs/router";
import { Show } from "solid-js";
import { IconLabel, KpiCard, ModuleHub, PageHeader, StartTile } from "../../../ui";
import { useBuyingWorkspace } from "../../../shared/reports/useModuleReports";

export function BuyingHubSimpleView() {
  const workspace = useBuyingWorkspace();
  const s = () => workspace.data;

  return (
    <div class="content-stack">
      <PageHeader
        crumb="Buying"
        title="Buying"
        why="From “we're running low” to paying the supplier."
        acts={
          <A href="/app/purchase-order/purchase-orders/new" class="btn primary">
            <IconLabel icon="act-new" size={20}>
              New order to supplier
            </IconLabel>
          </A>
        }
      />
      <ModuleHub
        kpis={
          <div class="kgrid">
            <KpiCard label="Open purchase orders" value={workspace.isLoading ? "…" : String(s()?.open_purchase_orders ?? 0)} />
            <KpiCard label="Open supplier quotes" value={workspace.isLoading ? "…" : String(s()?.open_rfq ?? 0)} />
            <KpiCard
              label="Lines waiting to receive"
              value={workspace.isLoading ? "…" : String(s()?.pending_receipt_rows ?? 0)}
            />
            <KpiCard label="Unpaid supplier bills" value={workspace.isLoading ? "…" : String(s()?.unpaid_invoices ?? 0)} />
          </div>
        }
        tiles={
          <>
            <StartTile href="/app/purchase-request/purchase-requests/new" icon="mod-buy" name="Request to buy" why="Ask the owner to buy" />
            <StartTile href="/app/purchase-order/rfq" icon="act-send" name="Supplier quotes" why="Ask suppliers for prices" count={s()?.open_rfq ? `${s()!.open_rfq} open` : undefined} />
            <StartTile href="/app/purchase-order/purchase-orders" icon="mod-buy" name="Order to supplier" why="Send the order" count={s()?.open_purchase_orders ? `${s()!.open_purchase_orders} open` : undefined} />
            <StartTile href="/app/purchase-order/goods-receipt" icon="mod-stock" name="Receive delivery" why="Count what arrived" />
            <StartTile href="/app/purchases/purchase-receive" icon="ui-document" name="Supplier bill" why="Record their invoice" count={s()?.unpaid_invoices ? `${s()!.unpaid_invoices} open` : undefined} />
            <StartTile href="/app/finance/payables" icon="st-paid" name="Pay a supplier" why="Payment voucher" />
            <StartTile href="/app/purchase-order/purchase-returns" icon="act-undo" name="Return to supplier" why="Damaged or wrong items" />
            <StartTile href="/app/buying/expenses" icon="mod-money" name="Expense" why="Fuel, rent, small costs" />
          </>
        }
      />
      <Show when={workspace.isError}>
        <p class="small" style={{ color: "var(--color-danger)" }}>
          Could not load buying summary. Try refreshing the page.
        </p>
      </Show>
    </div>
  );
}