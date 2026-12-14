import { A } from "@solidjs/router";
import { For, Show, createMemo, createResource } from "solid-js";
import {
  Button,
  Icon,
  PageHeader,
  Skeleton,
  StatusPill,
} from "../../../ui";
import { useAuth, hasModuleAccess, hasPermission } from "../../../shared/auth-context";
import { isTenantModuleEnabled } from "../../../shared/moduleAccess";
import { formatMoney, formatPeso } from "../../../shared/money";
import { useArAgingReport, useApAgingReport } from "../../../shared/reports/useModuleReports";
import { BiChart } from "../../../shared/charts/BiChart";
import {
  useDashboardRedFlags,
  useDashboardSummary,
} from "../../../shared/useDashboard";
import { useFinancialHealth } from "../../../shared/useFinancialHealth";
import { useOpsIntelligence } from "../../../shared/useOpsIntelligence";
import { fetchSessionReport, usePosCurrentSession } from "../../../shared/usePos";
import { SimpleViewMasterSwitch } from "../SimpleViewMasterSwitch";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function greeting(name: string | undefined) {
  const h = new Date().getHours();
  const bit = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const who = name?.trim();
  return who ? `${bit}, ${who.split(/\s+/)[0]}` : bit;
}

function formatShortDate(d = new Date()) {
  return d.toLocaleDateString("en-PH", { weekday: "long", day: "numeric", month: "long" });
}

type AttentionRow = {
  tone: "open" | "late" | "partial" | "draft";
  label: string;
  text: string;
  href: string;
  action: string;
};

function SimpleKpi(props: {
  label: string;
  value: string;
  hint?: string;
  icon?: Parameters<typeof Icon>[0]["name"];
  warn?: boolean;
}) {
  return (
    <div class="card kpi">
      <div class="kh">
        <span class="l">{props.label}</span>
        <Show when={props.icon}>
          <span class={`kic${props.warn ? " warn" : ""}`}>
            <Icon name={props.icon!} size={20} />
          </span>
        </Show>
      </div>
      <span class="v">{props.value}</span>
      <Show when={props.hint}>
        <span class="t">{props.hint}</span>
      </Show>
    </div>
  );
}

export function DashboardOwnerSimpleView(props: { onCustomize: () => void }) {
  const auth = useAuth();
  const summary = useDashboardSummary();
  const health = useFinancialHealth();
  const ops = useOpsIntelligence();
  const red = useDashboardRedFlags();
  const asOf = todayISO();

  const ar = useArAgingReport(() => ({
    filters: { as_of: asOf },
    page: 1,
    pageSize: 1,
    sort: "due_date",
    order: "asc",
    enabled: Boolean(auth.me),
  }));
  const ap = useApAgingReport(() => ({
    filters: { as_of: asOf },
    page: 1,
    pageSize: 1,
    sort: "due_date",
    order: "asc",
    enabled: Boolean(auth.me),
  }));

  const arOverdue = createMemo(() => {
    const s = ar.data?.summary;
    if (!s) return 0;
    return s.days_1_30 + s.days_31_60 + s.days_61_90 + s.over_90;
  });

  const salesLabel = createMemo(() => {
    const mtd = ops.data?.sales.mtd ?? summary.data?.sales_mtd;
    return mtd != null ? formatMoney(mtd) : "—";
  });

  const chartLabels = createMemo(() => (ops.data?.sales.trend ?? []).map((p) => p.period));
  const chartValues = createMemo(() => (ops.data?.sales.trend ?? []).map((p) => p.value));

  const attention = createMemo((): AttentionRow[] => {
    const rows: AttentionRow[] = [];
    const pending = ops.data?.follow_up.pending_approvals ?? 0;
    if (pending > 0) {
      rows.push({
        tone: "open",
        label: "Approve",
        text: `${pending} document${pending === 1 ? "" : "s"} waiting for your OK`,
        href: "/app/dashboard/approvals",
        action: "Review",
      });
    }
    const lateCount = health.data?.overdue_alert_count ?? 0;
    const lateAmt = health.data?.overdue_alerts.reduce((s, a) => s + a.balance, 0) ?? 0;
    if (lateCount > 0) {
      rows.push({
        tone: "late",
        label: "Late",
        text: `${lateCount} customer invoice${lateCount === 1 ? "" : "s"} past due · ${formatPeso(lateAmt)}`,
        href: "/app/finance/receivables",
        action: "See who",
      });
    }
    const low = summary.data?.low_stock_count ?? 0;
    if (low > 0) {
      rows.push({
        tone: "partial",
        label: "Low",
        text: `${low} item${low === 1 ? "" : "s"} running low`,
        href: "/app/inventory/items?view=low",
        action: "Reorder",
      });
    }
    const flags = red.data?.categories ?? [];
    for (const c of flags) {
      if (c.count <= 0 || c.code === "low_stock") continue;
      rows.push({
        tone: "open",
        label: "Open",
        text: `${c.count} · ${c.label}`,
        href: "/app/reports",
        action: "Track",
      });
    }
    return rows.slice(0, 5);
  });

  const quickLinks = createMemo(() => {
    const m = auth.me;
    if (!m) return [];
    const out: { href: string; label: string; icon: Parameters<typeof Icon>[0]["name"] }[] = [];
    if (isTenantModuleEnabled(m, "pos") && hasPermission(m, "pos.checkout", "write")) {
      out.push({ href: "/app/pos", label: "Open the counter", icon: "mod-pos" });
    }
    if (isTenantModuleEnabled(m, "finance") && hasModuleAccess(m, "finance")) {
      out.push({ href: "/app/finance/receivables", label: "Record a payment", icon: "st-paid" });
    }
    if (isTenantModuleEnabled(m, "purchase_order") && hasModuleAccess(m, "purchase_order")) {
      out.push({ href: "/app/purchase-order/purchase-orders/new", label: "Order from a supplier", icon: "mod-buy" });
    }
    if (isTenantModuleEnabled(m, "inventory") && hasModuleAccess(m, "inventory")) {
      out.push({ href: "/app/inventory/stock-movements/new", label: "Move stock", icon: "act-transfer" });
    }
    return out.slice(0, 5);
  });

  const loading = () =>
    (summary.isFetching && !summary.data) ||
    (ops.isFetching && !ops.data) ||
    (ar.isFetching && !ar.data);

  return (
    <div class="content">
      <PageHeader
        crumb="Home"
        title={greeting(auth.me?.user.full_name)}
        why={
          <>
            {formatShortDate()} · {auth.me?.tenant.company_name ?? "your business"}
          </>
        }
        acts={
          <Button variant="secondary" size="sm" onClick={props.onCustomize}>
            Customize
          </Button>
        }
      />

      <Show when={loading()}>
        <div class="kgrid" style={{ "margin-top": "16px" }}>
          <Skeleton class="card" height="96px" />
          <Skeleton class="card" height="96px" />
          <Skeleton class="card" height="96px" />
          <Skeleton class="card" height="96px" />
        </div>
      </Show>

      <Show when={!loading()}>
        <div class="kgrid" style={{ "margin-top": "16px" }}>
          <SimpleKpi label="Sales this month" value={salesLabel()} icon="mod-sell" />
          <SimpleKpi
            label="Customers owe you"
            value={formatMoney(ar.data?.summary?.total ?? 0)}
            hint={
              arOverdue() > 0
                ? `${health.data?.overdue_alert_count ?? 0} invoice${(health.data?.overdue_alert_count ?? 0) === 1 ? "" : "s"} are late`
                : undefined
            }
            icon="st-pending"
          />
          <SimpleKpi
            label="You owe suppliers"
            value={formatMoney(ap.data?.summary?.total ?? 0)}
            icon="mod-buy"
            warn={(ap.data?.summary?.total ?? 0) > 0}
          />
          <SimpleKpi
            label="Items running low"
            value={String(summary.data?.low_stock_count ?? 0)}
            icon="ui-warning"
            warn={(summary.data?.low_stock_count ?? 0) > 0}
          />
        </div>

        <div class="hubgrid" style={{ "margin-top": "16px" }}>
          <div class="card pad">
            <div style={{ display: "flex", "justify-content": "space-between", "align-items": "center" }}>
              <h3 class="sm">Needs your OK or attention</h3>
              <A href="/app/dashboard/approvals" class="small">
                See all
              </A>
            </div>
            <Show
              when={attention().length > 0}
              fallback={<p class="small muted" style={{ "margin-top": "12px" }}>Nothing urgent right now.</p>}
            >
              <div style={{ display: "grid", gap: "0", "margin-top": "8px" }}>
                <For each={attention()}>
                  {(row) => (
                    <div
                      style={{
                        display: "flex",
                        gap: "12px",
                        "align-items": "center",
                        padding: "12px 0",
                        "border-top": "1px solid var(--color-stroke)",
                      }}
                    >
                      <StatusPill tone={row.tone}>{row.label}</StatusPill>
                      <span style={{ flex: "1" }}>{row.text}</span>
                      <A href={row.href} class="btn sm primary">
                        {row.action}
                      </A>
                    </div>
                  )}
                </For>
              </div>
            </Show>
          </div>

          <div class="card pad">
            <div style={{ display: "flex", "justify-content": "space-between", "align-items": "center" }}>
              <h3 class="sm">Sales trend</h3>
              <span class="xs muted">Posted invoices</span>
            </div>
            <Show
              when={chartLabels().length > 0}
              fallback={<p class="small muted" style={{ "margin-top": "12px" }}>No sales in this period yet.</p>}
            >
              <div style={{ "margin-top": "10px" }}>
                <BiChart
                  type="bar"
                  labels={chartLabels()}
                  datasets={[{ label: "Sales", data: chartValues() }]}
                  valueFormat="money"
                  height={200}
                />
              </div>
            </Show>
          </div>
        </div>

        <Show when={quickLinks().length > 0}>
          <div class="card pad" style={{ "margin-top": "16px" }}>
            <h3 class="sm">Quick actions</h3>
            <div style={{ display: "flex", gap: "10px", "margin-top": "10px", "flex-wrap": "wrap" }}>
              <For each={quickLinks()}>
                {(link) => (
                  <A href={link.href} class={`btn${link.icon === "mod-pos" ? " primary" : ""}`}>
                    <Icon name={link.icon} size={20} />
                    {link.label}
                  </A>
                )}
              </For>
            </div>
          </div>
        </Show>
      </Show>

      <div style={{ "margin-top": "16px" }}>
        <SimpleViewMasterSwitch bare />
      </div>
    </div>
  );
}

export function DashboardCashierSimpleView(props: { onCustomize: () => void }) {
  const auth = useAuth();
  const session = usePosCurrentSession();
  const [report] = createResource(session.data, async (s) => fetchSessionReport(s.id));

  const shiftStarted = createMemo(() => {
    const s = session.data;
    if (!s?.opened_at) return "";
    try {
      return new Date(s.opened_at).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
    } catch {
      return "";
    }
  });

  const receiptHint = createMemo(() => {
    const t = report()?.sales_total;
    if (t == null) return "Open a shift to see totals";
    return formatPeso(t);
  });

  return (
    <div class="content">
      <PageHeader
        crumb="Home"
        title={greeting(auth.me?.user.full_name)}
        why={
          <Show when={session.data} fallback={<>Ready to open the counter</>}>
            {(s) => (
              <>
                {s().location_name}
                <Show when={shiftStarted()}>
                  {" "}
                  · shift started {shiftStarted()}
                </Show>
              </>
            )}
          </Show>
        }
        acts={
          <Button variant="secondary" size="sm" onClick={props.onCustomize}>
            Customize
          </Button>
        }
      />

      <div class="hubgrid" style={{ "margin-top": "16px" }}>
        <div class="card pad" style={{ display: "flex", "flex-direction": "column", gap: "10px" }}>
          <h2 class="sm" style={{ margin: "0", "font-size": "18px" }}>
            Ready to sell
          </h2>
          <p class="muted">Scan or tap items, take payment, and print the receipt.</p>
          <A href="/app/pos" class="btn primary">
            <Icon name="mod-pos" size={20} />
            Open the counter
          </A>
        </div>

        <div class="card pad">
          <h3 class="sm">Your shift so far</h3>
          <Show when={session.isFetching && !session.data}>
            <p class="small muted" style={{ "margin-top": "10px" }}>
              Loading shift…
            </p>
          </Show>
          <Show when={!session.data}>
            <p class="small muted" style={{ "margin-top": "10px" }}>
              No open shift. Open the counter to start selling.
            </p>
          </Show>
          <Show when={session.data}>
            <div class="kgrid" style={{ "grid-template-columns": "1fr 1fr", gap: "10px", "margin-top": "10px" }}>
              <SimpleKpi label="Sales" value={receiptHint()} icon="mod-sell" />
              <SimpleKpi
                label="Cash in drawer"
                value={formatPeso(report()?.expected_cash ?? session.data!.opening_cash)}
                hint="Expected"
                icon="mod-money"
              />
            </div>
            <A href="/app/pos" class="btn" style={{ "margin-top": "12px", width: "100%" }}>
              Close the counter
            </A>
          </Show>
        </div>
      </div>

      <div style={{ "margin-top": "16px" }}>
        <SimpleViewMasterSwitch bare />
      </div>
    </div>
  );
}
