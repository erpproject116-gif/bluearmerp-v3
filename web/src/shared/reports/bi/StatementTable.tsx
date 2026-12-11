import { For, Show, createSignal } from "solid-js";
import { formatAmount } from "../../money";
import "../reports.css";
import { ChangeCell } from "./ChangeCell";

export type StatementRow = {
  id: string;
  parentId?: string;
  label: string;
  level: 0 | 1 | 2 | 3;
  kind?: "line" | "subtotal" | "total";
  current: number;
  compare?: number;
  children?: boolean;
};

export function formatStatementAmount(n: number): string {
  const abs = formatAmount(Math.abs(n));
  return n < 0 ? `(${abs})` : abs;
}

export function StatementTable(props: { rows: StatementRow[] }) {
  const [open, setOpen] = createSignal<Record<string, boolean>>({});
  const visible = () =>
    props.rows.filter((row) => {
      if (row.level <= 1) return true;
      const key = row.parentId ?? row.id;
      return open()[key] !== false;
    });
  return (
    <div class="rpt-table-wrap">
      <table class="rpt-table">
        <thead>
          <tr>
            <th class="rpt-th">Line</th>
            <th class="rpt-th">Current</th>
            <th class="rpt-th rpt-compare">Compare</th>
            <th class="rpt-th rpt-compare">Change</th>
          </tr>
        </thead>
        <tbody>
          <For each={visible()}>
            {(row) => (
              <tr class={row.kind === "subtotal" ? "rpt-subtotal" : row.kind === "total" ? "rpt-total" : ""}>
                <td class={`rpt-td rpt-l${row.level}`}>
                  <Show when={row.children}>
                    <button
                      type="button"
                      class="rpt-btn"
                      aria-expanded={open()[row.id] !== false}
                      onClick={() => setOpen((prev) => ({ ...prev, [row.id]: prev[row.id] === false }))}
                    >
                      {row.label}
                    </button>
                  </Show>
                  <Show when={!row.children}>{row.label}</Show>
                </td>
                <td class="rpt-td">{formatStatementAmount(row.current)}</td>
                <td class="rpt-td rpt-compare">
                  <Show when={row.compare !== undefined}>{formatStatementAmount(row.compare ?? 0)}</Show>
                </td>
                <td class="rpt-td rpt-compare">
                  <Show when={row.compare !== undefined}>
                    <ChangeCell current={row.current} base={row.compare ?? 0} />
                  </Show>
                </td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  );
}
