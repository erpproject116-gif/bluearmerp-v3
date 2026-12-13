import { For, Show } from "solid-js";
import { ModuleHub, PageHeader, StartTile } from "../../ui";
import { useAuth } from "../../shared/auth-context";
import { useSellingWorkspace } from "../../shared/reports/useModuleReports";

const startTiles = [
  {
    href: "/app/quotation/quotations/new",
    icon: "mod-sell" as const,
    name: "New price quote",
    why: "Send prices before you commit stock",
  },
  {
    href: "/app/sales-order/sales-orders/new",
    icon: "ui-document" as const,
    name: "New customer order",
    why: "Reserve and plan delivery",
  },
  {
    href: "/app/sales/sales/new",
    icon: "st-paid" as const,
    name: "New sales invoice",
    why: "Bill and post revenue",
  },
  {
    href: "/app/pos",
    icon: "mod-pos" as const,
    name: "Open the counter",
    why: "Walk-in sales and receipts",
  },
  {
    href: "/app/finance/receivables",
    icon: "mod-money" as const,
    name: "Record a payment",
    why: "Apply collections to open balances",
  },
  {
    href: "/app/sales/sales",
    icon: "bi-table" as const,
    name: "Sales invoices",
    why: "See who has not paid yet",
  },
];

export function SellingWorkspaceSimpleView() {
  const auth = useAuth();
  const workspace = useSellingWorkspace();

  return (
    <div class="content">
      <PageHeader
        crumb="Sales & counter"
        title="Sell"
        why={
          <>
            {auth.me?.tenant.company_name} · quote, deliver, bill, and collect in one place.
          </>
        }
      />
      <ModuleHub
        kpis={
          <Show when={workspace.data}>
            {(w) => (
              <div class="kgrid" style={{ "margin-top": "16px", "grid-template-columns": "repeat(4, 1fr)" }}>
                <div class="card kpi">
                  <span class="l">Open orders</span>
                  <span class="v">{w().open_sales_orders}</span>
                </div>
                <div class="card kpi">
                  <span class="l">Open quotes</span>
                  <span class="v">{w().open_quotations}</span>
                </div>
                <div class="card kpi">
                  <span class="l">Deliveries pending</span>
                  <span class="v">{w().pending_delivery_lines}</span>
                </div>
                <div class="card kpi">
                  <span class="l">Low stock items</span>
                  <span class="v">{w().low_stock_skus}</span>
                </div>
              </div>
            )}
          </Show>
        }
        tiles={
          <div class="tiles" style={{ "margin-top": "16px" }}>
            <For each={startTiles}>
              {(tile) => (
                <StartTile href={tile.href} icon={tile.icon} name={tile.name} why={tile.why} />
              )}
            </For>
          </div>
        }
      />
    </div>
  );
}