import { A } from "@solidjs/router";
import { For, Show } from "solid-js";
import { SimpleGate } from "../../ui";
import { useAuth } from "../../shared/auth-context";
import { StockHubSimpleView } from "./simple/StockHubSimpleView";
import { useInventoryWorkspace, useLowStockAlerts } from "../../shared/reports/useModuleReports";
import { ReconciliationBanner } from "../../shared/ReconciliationBanner";
import { StocksHowItFits } from "./StocksHowItFits";
import { StocksDay1Setup } from "./StocksDay1Setup";

type KpiTile = {
  label: string;
  value: (s: NonNullable<ReturnType<typeof useInventoryWorkspace>["data"]>) => number;
  href: string;
  accent?: string;
};

const tiles: KpiTile[] = [
  { label: "Active items", value: (s) => s.active_items, href: "/app/inventory/items" },
  { label: "Active locations", value: (s) => s.active_locations, href: "/app/inventory/locations" },
  { label: "Low stock SKUs", value: (s) => s.low_stock_skus, href: "/app/inventory/reports/on-hand?below_safety=1", accent: "text-amber-600" },
  { label: "Negative stock SKUs", value: (s) => s.negative_stock_skus, href: "/app/inventory/stock-reconciliation", accent: "text-red-600" },
  { label: "Open stock entries", value: (s) => s.open_stock_entries, href: "/app/inventory/stock-entries" },
];

const balanceLink = {
  label: "Inv. Balance by Location",
  href: "/app/inventory/find-stock",
  hint: "Items as rows · each branch as a column (zeros included)",
};

const invBookLinks = [
  { label: "Item Inv. Book", href: "/app/inventory/reports/inv-book", hint: "Opening / receipt / issue / closing by item & location" },
  { label: "Serial Inv. Book", href: "/app/inventory/serial-lot/reports/book", hint: "Serial slip ledger" },
  { label: "Lot Inv. Book", href: "/app/inventory/serial-lot/reports/lot-book", hint: "Lot slip ledger" },
  { label: "Stock Ledger", href: "/app/inventory/reports/stock-ledger", hint: "Movement detail" },
];

const reportLinks = [
  { label: "Inventory Balance (on hand)", href: "/app/inventory/reports/on-hand" },
  { label: "Stock Balance", href: "/app/inventory/reports/stock-balance" },
  { label: "Serial/Lot Status", href: "/app/inventory/serial-lot/reports/status" },
  { label: "Stock Ageing", href: "/app/inventory/reports/stock-ageing" },
  { label: "Stock Reconciliation", href: "/app/inventory/stock-reconciliation" },
];

export default function StockWorkspacePage() {
  const auth = useAuth();
  const workspace = useInventoryWorkspace();
  const alerts = useLowStockAlerts();

  const fullView = (
    <div class="space-y-6">
      <section class="rounded-xl border border-stroke bg-white p-5 shadow-sm">
        <h1 class="text-lg font-semibold text-text-primary">Stocks</h1>
        <p class="mt-1 text-sm text-text-secondary">{auth.me?.tenant.company_name}</p>
        <p class="mt-1 text-sm text-text-secondary">
          Set up places and products first. Day-to-day stock lives in{" "}
          <A href="/app/inventory/find-stock" class="font-medium text-brand-700 hover:underline">
            Inv. Balance by Location
          </A>{" "}
          (qty per branch). Inv. Books are movement history, not the shelf board.
        </p>
      </section>

      <section class="rounded-xl border border-stroke bg-white p-5 shadow-sm">
        <h2 class="text-sm font-semibold text-text-primary">Serials and lots</h2>
        <p class="mt-2 text-sm text-text-secondary">One item uses serials or lots, not both.</p>
        <div class="mt-4 space-y-4 text-sm leading-relaxed text-text-secondary">
          <p>
            <span class="font-medium text-text-primary">Each piece has its own number.</span> Use{" "}
            <A href="/app/inventory/serial-lot/registry" class="font-medium text-brand-700 hover:underline">
              Serials
            </A>
            . One serial is one unit. Create it from{" "}
            <A href="/app/inventory/serial-lot/receive-station" class="font-medium text-brand-700 hover:underline">
              Receive Station
            </A>{" "}
            or a{" "}
            <A href="/app/purchases/purchase-receive" class="font-medium text-brand-700 hover:underline">
              purchase receive
            </A>
            . A sale marks it sold.{" "}
            <A href="/app/inventory/serial-lot/adjustment" class="font-medium text-brand-700 hover:underline">
              Qty fix (serials)
            </A>{" "}
            only voids a unit or puts a voided unit back.
          </p>
          <p>
            <span class="font-medium text-text-primary">Many pieces share one batch.</span> Use{" "}
            <A href="/app/inventory/serial-lot/lots" class="font-medium text-brand-700 hover:underline">
              Lots
            </A>
            . You type the lot number. Quantity can be more than one. The same item, lot number, and location add
            onto that lot. A sale takes some off. Expiry sits on the lot.{" "}
            <A href="/app/inventory/serial-lot/lot-adjustment" class="font-medium text-brand-700 hover:underline">
              Lot Adjustment
            </A>{" "}
            changes how many are on that lot.
          </p>
          <p>
            <span class="font-medium text-text-primary">You only need a count.</span> Leave both off. Use{" "}
            <A href="/app/inventory/items" class="font-medium text-brand-700 hover:underline">
              Items
            </A>
            ,{" "}
            <A href="/app/inventory/stock-movements" class="font-medium text-brand-700 hover:underline">
              stock movements
            </A>
            , and{" "}
            <A href="/app/inventory/find-stock" class="font-medium text-brand-700 hover:underline">
              Inv. Balance by Location
            </A>
            .{" "}
            <A href="/app/inventory/stock-adjustments" class="font-medium text-brand-700 hover:underline">
              Stock Adjustments
            </A>{" "}
            refuses an item that tracks serials or lots.
          </p>
        </div>
      </section>

      <StocksDay1Setup summary={workspace.data} loading={workspace.isLoading} />

      <ReconciliationBanner />

      <StocksHowItFits />

      <section class="rounded-xl border border-brand-200 bg-brand-50/40 p-5 shadow-sm">
        <h3 class="mb-1 text-sm font-semibold text-text-primary">On the shelf</h3>
        <p class="mb-3 text-sm text-text-secondary">
          Primary stock board — every active item, with a column for each branch (0 when never received).
        </p>
        <A
          href={balanceLink.href}
          class="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          {balanceLink.label}
        </A>
        <p class="mt-2 text-xs text-text-secondary">{balanceLink.hint}</p>
      </section>

      <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <For each={tiles}>
          {(tile) => (
            <A
              href={tile.href}
              class="rounded-xl border border-stroke bg-white p-4 shadow-sm transition hover:border-brand-300 hover:shadow-md"
            >
              <p class="text-sm text-text-secondary">{tile.label}</p>
              <p class={`mt-2 text-3xl font-bold ${tile.accent ?? "text-text-primary"}`}>
                {workspace.isLoading ? "..." : (workspace.data ? tile.value(workspace.data) : 0)}
              </p>
            </A>
          )}
        </For>
      </section>

      <Show when={(alerts.data?.length ?? 0) > 0}>
        <section class="rounded-xl border border-amber-200 bg-amber-50/50 p-5 shadow-sm">
          <div class="mb-3 flex items-center justify-between">
            <h3 class="text-sm font-semibold text-amber-900">Safety stock alerts</h3>
            <A href="/app/inventory/reports/on-hand" class="text-xs font-medium text-brand-600 hover:underline">
              View all on-hand
            </A>
          </div>
          <ul class="divide-y divide-amber-200/60 text-sm">
            <For each={alerts.data ?? []}>
              {(row) => (
                <li class="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    <span class="font-medium">{row.item_code}</span> — {row.location_name}
                  </span>
                  <span class="text-amber-800">
                    {row.qty_on_hand.toLocaleString()} on hand · reorder {row.reorder_level.toLocaleString()} · short{" "}
                    {row.shortfall.toLocaleString()}
                  </span>
                </li>
              )}
            </For>
          </ul>
        </section>
      </Show>

      <section class="rounded-xl border border-stroke bg-white p-5 shadow-sm">
        <h3 class="mb-1 text-sm font-semibold text-text-primary">Movement history (Inv. Books)</h3>
        <p class="mb-4 text-sm text-text-secondary">
          Ledgers for what moved when — not the day-to-day shelf view. Prefer Inv. Balance by Location for qty by branch.
        </p>
        <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <For each={invBookLinks}>
            {(link) => (
              <li>
                <A
                  href={link.href}
                  class="block rounded-lg border border-stroke px-3 py-3 transition hover:border-brand-300 hover:bg-brand-50/40"
                >
                  <span class="block text-sm font-medium text-brand-700">{link.label}</span>
                  <span class="mt-0.5 block text-xs text-text-secondary">{link.hint}</span>
                </A>
              </li>
            )}
          </For>
        </ul>
      </section>

      <section class="rounded-xl border border-stroke bg-white p-5 shadow-sm">
        <h3 class="mb-4 text-sm font-semibold text-text-primary">More reports</h3>
        <Show when={!workspace.isLoading} fallback={<p class="text-sm text-text-secondary">Loading...</p>}>
          <ul class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <For each={reportLinks}>
              {(link) => (
                <li>
                  <A href={link.href} class="text-sm font-medium text-brand-600 hover:underline">
                    {link.label}
                  </A>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </section>
    </div>
  );

  return <SimpleGate fallback={fullView} children={<StockHubSimpleView />} />;
}
