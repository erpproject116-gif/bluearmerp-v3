import { A } from "@solidjs/router";
import { Show } from "solid-js";
import { IconLabel, KpiCard, ModuleHub, PageHeader, StartTile } from "../../../ui";
import { useInventoryWorkspace } from "../../../shared/reports/useModuleReports";

export function StockHubSimpleView() {
  const workspace = useInventoryWorkspace();
  const s = () => workspace.data;

  return (
    <div class="content-stack">
      <PageHeader
        crumb="Stock"
        title="Stock"
        why="What you have on the shelf, branch by branch."
        acts={
          <A href="/app/inventory/items" class="btn primary">
            <IconLabel icon="act-new" size={20}>
              Add item
            </IconLabel>
          </A>
        }
      />
      <ModuleHub
        kpis={
          <div class="kgrid">
            <KpiCard label="Active items" value={workspace.isLoading ? "…" : String(s()?.active_items ?? 0)} />
            <KpiCard label="Low stock SKUs" value={workspace.isLoading ? "…" : String(s()?.low_stock_skus ?? 0)} />
            <KpiCard label="Negative on hand" value={workspace.isLoading ? "…" : String(s()?.negative_stock_skus ?? 0)} />
            <KpiCard label="Open stock moves" value={workspace.isLoading ? "…" : String(s()?.open_stock_entries ?? 0)} />
          </div>
        }
        tiles={
          <>
            <StartTile href="/app/inventory/items" icon="mod-stock" name="Items" why="Products you sell or use" />
            <StartTile href="/app/inventory/reports/on-hand" icon="ui-boxes" name="Stock on hand" why="Qty by branch" />
            <StartTile href="/app/inventory/stock-entries" icon="act-transfer" name="Move stock" why="Transfer between branches" count={s()?.open_stock_entries ? `${s()!.open_stock_entries} open` : undefined} />
            <StartTile href="/app/inventory/stock-adjustments" icon="act-edit" name="Fix stock count" why="After a physical count" />
            <StartTile href="/app/inventory/find-stock" icon="act-search" name="Find stock" why="Balance by location" />
          </>
        }
      />
      <Show when={workspace.isError}>
        <p class="small" style={{ color: "var(--color-danger)" }}>
          Could not load stock summary. Try refreshing the page.
        </p>
      </Show>
    </div>
  );
}