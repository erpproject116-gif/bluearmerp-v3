import { For, Show, type Accessor } from "solid-js";
import { Button, Icon, PageHeader, Skeleton, StatusPill } from "../../../ui";
import { formatMoney } from "../../../shared/money";
import type { SalesRow } from "../../../shared/useSalesList";
import { useArAgingReport } from "../../../shared/reports/useModuleReports";
import { useFinancialHealth } from "../../../shared/useFinancialHealth";
import { useAuth } from "../../../shared/auth-context";
import { useDashboardSummary } from "../../../shared/useDashboard";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatRowDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("en-PH", { day: "numeric", month: "short" });
  } catch {
    return iso;
  }
}

function rowTone(row: SalesRow): { tone: "done" | "open" | "late" | "partial" | "void" | "draft"; label: string } {
  if (row.progress_status === "void") return { tone: "void", label: "Void" };
  if (row.progress_status === "unconfirmed") return { tone: "draft", label: "Draft" };
  if (row.progress_status === "e_approval") return { tone: "open", label: "Waiting approval" };
  if (row.progress_status === "completed" && row.invoicing_status) return { tone: "done", label: "Paid" };
  if (row.due_date) {
    const due = new Date(row.due_date);
    if (!Number.isNaN(due.getTime()) && due < new Date() && row.progress_status === "completed") {
      return { tone: "late", label: "Late" };
    }
  }
  if (row.progress_status === "completed") return { tone: "open", label: "Not paid" };
  return { tone: "partial", label: "In progress" };
}

export type SalesInvoicesSimpleViewProps = {
  rows: Accessor<SalesRow[]>;
  total: Accessor<number>;
  loading: Accessor<boolean>;
  page: Accessor<number>;
  pageSize: Accessor<number>;
  q: Accessor<string>;
  onSearchChange: (v: string) => void;
  onPageChange: (p: number) => void;
  onOpenRow: (row: SalesRow) => void;
  onNew: () => void;
};

export function SalesInvoicesSimpleView(props: SalesInvoicesSimpleViewProps) {
  const auth = useAuth();
  const asOf = todayISO();
  const ar = useArAgingReport(() => ({
    filters: { as_of: asOf },
    page: 1,
    pageSize: 1,
    sort: "due_date",
    order: "asc",
    enabled: Boolean(auth.me),
  }));
  const health = useFinancialHealth();
  const dash = useDashboardSummary();

  const arOverdue = () => {
    const s = ar.data?.summary;
    if (!s) return 0;
    return s.days_1_30 + s.days_31_60 + s.days_61_90 + s.over_90;
  };

  const lateCustomers = () => new Set((health.data?.overdue_alerts ?? []).map((a) => a.customer_name)).size;

  const totalPages = () => Math.max(1, Math.ceil(props.total() / props.pageSize()));

  return (
    <div class="content">
      <PageHeader
        crumb="Sales & counter"
        title="Sales invoices"
        why="Bills you gave customers, and whether they paid."
        acts={
          <>
            <Button variant="primary" icon="act-new" onClick={props.onNew}>
              New sales invoice
            </Button>
          </>
        }
      />

      <div class="kgrid" style={{ "grid-template-columns": "repeat(3, 1fr)", "margin-top": "16px" }}>
        <Show
          when={!ar.isFetching || ar.data}
          fallback={
            <>
              <Skeleton height="88px" />
              <Skeleton height="88px" />
              <Skeleton height="88px" />
            </>
          }
        >
          <div class="card kpi">
            <div class="kh">
              <span class="l">Not paid yet</span>
              <span class="kic">
                <Icon name="st-pending" size={20} />
              </span>
            </div>
            <span class="v">{formatMoney(ar.data?.summary?.total ?? 0)}</span>
            <span class="t">{props.total()} invoice{props.total() === 1 ? "" : "s"} in list</span>
          </div>
          <div class="card kpi">
            <div class="kh">
              <span class="l">Late</span>
              <span class="kic warn">
                <Icon name="st-overdue" size={20} />
              </span>
            </div>
            <span class="v">{formatMoney(arOverdue())}</span>
            <span class="t">
              {health.data?.overdue_alert_count ?? 0} invoice
              {(health.data?.overdue_alert_count ?? 0) === 1 ? "" : "s"}
              <Show when={lateCustomers() > 0}> · {lateCustomers()} customer{lateCustomers() === 1 ? "" : "s"}</Show>
            </span>
          </div>
          <div class="card kpi">
            <div class="kh">
              <span class="l">Sales this month</span>
            </div>
            <span class="v">{formatMoney(dash.data?.sales_mtd ?? 0)}</span>
            <span class="t">Posted invoices</span>
          </div>
        </Show>
      </div>

      <div class="card" style={{ "margin-top": "16px" }}>
        <div class="tbar">
          <label class="search" style={{ width: "min(300px, 100%)", background: "var(--color-surface)" }}>
            <Icon name="act-search" size={16} />
            <input
              type="search"
              placeholder="Search invoice no. or customer"
              value={props.q()}
              onInput={(e) => props.onSearchChange(e.currentTarget.value)}
              style={{ border: "0", background: "transparent", flex: "1", "min-width": "0", "font-size": "14px" }}
            />
          </label>
        </div>

        <Show when={props.loading() && props.rows().length === 0}>
          <div style={{ padding: "16px" }}>
            <Skeleton height="20px" width="60%" />
            <Skeleton height="20px" width="40%" style={{ "margin-top": "8px" }} />
          </div>
        </Show>

        <Show when={!props.loading() && props.rows().length === 0}>
          <div class="empty" style={{ padding: "24px" }}>
            <p class="et">No invoices match your search</p>
            <p>Try another customer name or invoice number.</p>
            <div class="acts">
              <Button variant="primary" icon="act-new" onClick={props.onNew}>
                New sales invoice
              </Button>
            </div>
          </div>
        </Show>

        <Show when={props.rows().length > 0}>
          <table class="table resp">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Customer</th>
                <th>Date</th>
                <th class="r">Amount</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              <For each={props.rows()}>
                {(row) => {
                  const st = rowTone(row);
                  return (
                    <tr>
                      <td>
                        <span class="main">{row.sales_no || row.date_no_display}</span>
                      </td>
                      <td>{row.customer_name}</td>
                      <td>{formatRowDate(row.order_date)}</td>
                      <td class="r">{formatMoney(row.grand_total)}</td>
                      <td>
                        <StatusPill tone={st.tone}>{st.label}</StatusPill>
                      </td>
                      <td>
                        <Button variant="ghost" size="sm" onClick={() => props.onOpenRow(row)}>
                          Open
                        </Button>
                      </td>
                    </tr>
                  );
                }}
              </For>
            </tbody>
          </table>

          <div class="cards">
            <For each={props.rows()}>
              {(row) => {
                const st = rowTone(row);
                return (
                  <div class="rowcard">
                    <div class="t">{row.customer_name}</div>
                    <div class="a">{formatMoney(row.grand_total)}</div>
                    <div class="m">
                      {row.sales_no || row.date_no_display} · {formatRowDate(row.order_date)}
                    </div>
                    <div style={{ "text-align": "right" }}>
                      <StatusPill tone={st.tone}>{st.label}</StatusPill>
                      <Button variant="ghost" size="sm" onClick={() => props.onOpenRow(row)} style={{ "margin-left": "8px" }}>
                        Open
                      </Button>
                    </div>
                  </div>
                );
              }}
            </For>
          </div>

          <div class="tfoot" style={{ padding: "12px", display: "flex", "justify-content": "space-between" }}>
            <span>
              Page {props.page()} of {totalPages()} · {props.total()} total
            </span>
            <span style={{ display: "inline-flex", gap: "6px" }}>
              <Button
                variant="ghost"
                size="sm"
                disabled={props.page() <= 1}
                onClick={() => props.onPageChange(props.page() - 1)}
                icon="ui-chevron-left"
              />
              <Button
                variant="ghost"
                size="sm"
                disabled={props.page() >= totalPages()}
                onClick={() => props.onPageChange(props.page() + 1)}
                icon="ui-chevron-right"
              />
            </span>
          </div>
        </Show>
      </div>
    </div>
  );
}