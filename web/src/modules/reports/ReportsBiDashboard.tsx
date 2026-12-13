import { A, useSearchParams } from "@solidjs/router";
import { For, Show, createMemo, createSignal } from "solid-js";
import { KpiCard } from "../../shared/reports/bi/KpiCard";
import { ReportHeader } from "../../shared/reports/bi/ReportHeader";
import { ReportError, ReportSkeleton } from "../../shared/reports/bi/ReportStates";
import "../../shared/reports/reports.css";
import { createQuery } from "@tanstack/solid-query";
import { apiFetch } from "../../shared/api";
import { formatPeso } from "../../shared/money";
import {
  reportsDateRangeFromQuery,
  withReportDateQuery,
  type ReportDatePresetId,
} from "../../shared/reports/ReportDatePresets";
import { ReportDateRangePicker } from "../../shared/reports/ReportDateRangePicker";
import { OpsIntelligencePanel } from "../dashboard/OpsIntelligencePanel";
import { InsightsMonthChart } from "../finance/insights/InsightsMonthChart";

type NamedAmount = {
  label: string;
  amount: number;
  count?: number;
  href?: string;
};

type PeriodSummary = {
  period: "weekly" | "monthly" | string;
  as_of: string;
  window_label: string;
  lookback_days: number;
  company_name?: string;
  sales_mtd: number;
  sales_ytd: number;
  sales_in_window: number;
  cash_inflow_mtd: number;
  cash_outflow_mtd: number;
  cash_net_mtd: number;
  cash_inflow_ytd: number;
  cash_outflow_ytd: number;
  cash_net_ytd: number;
  ar_total: number;
  ar_overdue: number;
  ap_total: number;
  ap_overdue: number;
  overdue_ar_count: number;
  pending_so: number;
  pending_po: number;
  pending_pr: number;
  quotes_expiring_7d: number;
  low_stock_count: number;
  zero_stock_count: number;
  red_flag_total: number;
  red_flags: NamedAmount[];
  top_customers: NamedAmount[];
  top_items: NamedAmount[];
  profit_products: NamedAmount[];
  recurring_burn_monthly: number;
  pnl_income: number;
  pnl_expense: number;
  pnl_net: number;
  has_journal_pnl: boolean;
  overdue_alerts: NamedAmount[];
};

function reportsLead(d: PeriodSummary) {
  if ((d.ar_overdue ?? 0) > 0) {
    const first = d.overdue_alerts?.[0];
    const named = first ? ` The largest is ${first.label} at ${formatPeso(first.amount)}.` : "";
    return {
      sentence: `Customers still owe ${formatPeso(d.ar_overdue)}.${named}`,
      href: "/app/finance/reports/ar-aging",
      focus: "ar" as const,
    };
  }
  if ((d.ap_overdue ?? 0) > 0) {
    return {
      sentence: `You still owe ${formatPeso(d.ap_overdue)}.`,
      href: "/app/finance/reports/ap-aging",
      focus: "ap" as const,
    };
  }
  return {
    sentence: `Sales in this period are ${formatPeso(d.sales_in_window)}. Cash in was ${formatPeso(d.cash_inflow_mtd)} and cash out was ${formatPeso(d.cash_outflow_mtd)}.`,
    href: "/app/sales/sales",
    focus: "sales" as const,
  };
}

function int(n: number | undefined) {
  return (n ?? 0).toLocaleString("en-PH", { maximumFractionDigits: 0 });
}

const REPORTS_ACTION_PREFIX = "baiko-reports-action:";

function plainActionSentences(msg: string) {
  const clean = msg
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
  const blocks: string[] = [];
  for (let i = 0; i < sentences.length; i += 2) {
    blocks.push(sentences.slice(i, i + 2).join(" "));
  }
  return blocks.join("\n\n");
}

const REPORTS_STORY_QUERY =
  "Explain this in plain sentences an owner can read aloud. Use only these figures and these words: sales, cost of the goods, profit after the goods, shop costs, profit after everything, cash, cash in, cash out, money customers owe, money you owe. Do not say accounts receivable, accounts payable, revenue, gross profit, net profit, operating expenses, journal, AR, or AP. Do not add a heading. After every two sentences, leave a blank line. Give an opinion of what this means for the shop, say what to correct when a data warning is included, give one labeled estimate of what may happen next only when sales are not New, and end with a short action plan. Do not invent a peso, customer, or date. Do not say the books were audited.";

function reportsActionStorageKey(from: string, to: string, sentence: string) {
  return ["reports", "story2", from, to, sentence].join("|");
}

function readReportsAction(key: string) {
  if (!key) return null;
  try {
    const raw = sessionStorage.getItem(REPORTS_ACTION_PREFIX + key);
    if (!raw || /audited/i.test(raw)) return null;
    return plainActionSentences(raw);
  } catch {
    return null;
  }
}

function writeReportsAction(key: string, text: string) {
  try {
    sessionStorage.setItem(REPORTS_ACTION_PREFIX + key, text);
  } catch {
    /* private mode */
  }
}

function Kpi(props: {
  label: string;
  value: string;
  meaning: string;
  href?: string;
  warn?: boolean;
  emphasis?: boolean;
}) {
  return (
    <KpiCard
      label={props.label}
      value={props.value}
      meaning={props.meaning}
      href={props.href}
      emphasis={props.emphasis}
      tone={props.warn ? "bad" : "neutral"}
      change={props.warn ? "Needs attention" : undefined}
      changeTone={props.warn ? "bad" : "neutral"}
    />
  );
}

/** Period KPIs + ops intelligence charts — shown at the top of /app/reports. */
export function ReportsBiDashboard(props: { opsVariant?: "full" | "period" }) {
  const [params, setParams] = useSearchParams();
  const opsVariant = () => props.opsVariant ?? "full";

  const range = createMemo(() => reportsDateRangeFromQuery(params));
  const [actionAsked, setActionAsked] = createSignal(false);

  const q = createQuery(() => ({
    queryKey: ["dashboard-period-summary", range().from, range().to],
    queryFn: async () => {
      const qs = new URLSearchParams({
        period: "monthly",
        date_from: range().from,
        date_to: range().to,
      });
      const res = await apiFetch<PeriodSummary>(`/api/v1/dashboard/period-summary?${qs}`);
      if (!res.success) throw new Error(res.message ?? "Failed to load period summary");
      return res.data!;
    },
    staleTime: 60_000,
  }));

  const actionKey = createMemo(() => {
    const snap = q.data;
    if (!snap) return "";
    return reportsActionStorageKey(range().from, range().to, reportsLead(snap).sentence);
  });
  const cachedReportsAction = createMemo(() => readReportsAction(actionKey()));

  const baikoAction = createQuery(() => {
    const key = actionKey();
    return {
      queryKey: ["reports-baiko-action", key],
      enabled: Boolean(key) && actionAsked() && !readReportsAction(key),
      retry: false,
      staleTime: Infinity,
      queryFn: async () => {
        const snap = q.data;
        if (!snap) return null;
        const lead = reportsLead(snap);
        if (reportsActionStorageKey(range().from, range().to, lead.sentence) !== key) return null;
        const facts: Record<string, unknown> = {
          sentence: lead.sentence,
          date_from: range().from,
          date_to: range().to,
        };
        if (lead.focus === "ar") {
          facts.money_customers_owe_overdue = snap.ar_overdue;
          const first = snap.overdue_alerts?.[0];
          if (first) facts.largest_overdue = { name: first.label, amount: first.amount };
        } else if (lead.focus === "ap") {
          facts.money_you_owe_overdue = snap.ap_overdue;
        } else {
          facts.sales_in_this_period = snap.sales_in_window;
          facts.cash_in_this_month = snap.cash_inflow_mtd;
          facts.cash_out_this_month = snap.cash_outflow_mtd;
        }
        const res = await apiFetch<{ message?: string; used_ai?: boolean }>(
          "/api/v1/copilot/ask",
          {
            method: "POST",
            body: JSON.stringify({
              query: REPORTS_STORY_QUERY,
              pathname: "/app/reports",
              page_facts: facts,
            }),
          },
          { silent: true },
        );
        const msg = plainActionSentences(res.data?.message ?? "");
        if (!res.success || !res.data?.used_ai || !msg || /audited/i.test(msg)) return null;
        if (reportsActionStorageKey(range().from, range().to, lead.sentence) !== key) return null;
        writeReportsAction(key, msg);
        return msg;
      },
    };
  });

  const actionParagraph = createMemo(() => cachedReportsAction() || (actionAsked() ? baikoAction.data ?? "" : ""));

  const applyRange = (preset: ReportDatePresetId, next: { date_from: string; date_to: string }) => {
    setParams(
      {
        filter_by: preset,
        from_date: next.date_from,
        to_date: next.date_to,
        date_from: next.date_from,
        date_to: next.date_to,
      },
      { replace: true },
    );
  };

  return (
    <div class="rpt-root">
      <ReportHeader
        title="Business intelligence"
        why="Sales, cash, and what is still unpaid — same figures as the cards below."
        period={q.data ? `${q.data.window_label} · as of ${q.data.as_of}` : `${range().from} → ${range().to}`}
        basis="Posted sales and books where available"
        scope={q.data?.company_name || "All branches"}
        freshness="updated"
        freshnessLabel={q.data ? `Updated ${q.data.as_of}` : undefined}
        actions={
          <A href="/app/finance/acct-i/financial-insights" class="rpt-btn">
            Financial Insights
          </A>
        }
      />

      <div class="rpt-fbar">
        <span class="rpt-fchip rpt-on">Period</span>
        <ReportDateRangePicker
          from={range().from}
          to={range().to}
          preset={range().preset}
          onApply={applyRange}
        />
        <A href="/app/dashboard" class="rpt-btn">
          Home
        </A>
      </div>

      <Show when={q.isError}>
        <ReportError
          message={(q.error as Error)?.message ?? "Could not load period summary."}
          onRetry={() => void q.refetch()}
        />
      </Show>
      <Show when={q.isLoading}>
        <ReportSkeleton />
      </Show>

      <Show when={q.data}>
        {(d) => (
          <>
            <section class="rpt-say">
              <div>
                <p>
                  <b>In plain words:</b> {reportsLead(d()).sentence}
                </p>
                <A href={reportsLead(d()).href} class="rpt-link">
                  {reportsLead(d()).focus === "ar"
                    ? "Open who owes you"
                    : reportsLead(d()).focus === "ap"
                      ? "Open who you owe"
                      : "Open sales"}
                </A>
                <button
                  type="button"
                  class="rpt-btn"
                  onClick={() => setActionAsked(true)}
                >
                  What should I do?
                </button>
                <Show when={!!actionParagraph()}>
                  <p class="rpt-note rpt-action-copy">{actionParagraph()}</p>
                </Show>
              </div>
            </section>

            <section class="rpt-kpi-row">
              <Kpi
                label="Sales in this period"
                value={formatPeso(d().sales_in_window)}
                meaning="Sales total for the selected dates."
                href="/app/sales/sales"
                emphasis={reportsLead(d()).focus === "sales"}
              />
              <Kpi
                label="Sales this month"
                value={formatPeso(d().sales_mtd)}
                meaning="Month-to-date sales."
                href="/app/sales/sales"
              />
              <Kpi
                label="Cash this year"
                value={formatPeso(d().cash_net_ytd)}
                meaning="Cash in minus cash out year to date."
                href="/app/finance/collections"
              />
              <Kpi
                label="Cash in / out this month"
                value={`${formatPeso(d().cash_inflow_mtd)} / ${formatPeso(d().cash_outflow_mtd)}`}
                meaning="Money that came in and went out this month."
                href="/app/finance/disbursements"
                emphasis={reportsLead(d()).focus === "sales"}
              />
            </section>

            <section class="rpt-kpi-row">
              <Kpi
                label="Money customers owe"
                value={`${formatPeso(d().ar_total)} / ${formatPeso(d().ar_overdue)} overdue`}
                meaning={(d().ar_overdue ?? 0) > 0 ? "Some invoices are late." : "Nothing overdue right now."}
                href="/app/finance/reports/ar-aging"
                warn={(d().ar_overdue ?? 0) > 0}
                emphasis={reportsLead(d()).focus === "ar"}
              />
              <Kpi
                label="Money you owe"
                value={`${formatPeso(d().ap_total)} / ${formatPeso(d().ap_overdue)} overdue`}
                meaning={(d().ap_overdue ?? 0) > 0 ? "Some supplier bills are late." : "Supplier bills look current."}
                href="/app/finance/reports/ap-aging"
                warn={(d().ap_overdue ?? 0) > 0}
                emphasis={reportsLead(d()).focus === "ap"}
              />
              <Kpi
                label="Orders still open"
                value={`${int(d().pending_so)} sales / ${int(d().pending_po)} purchases / ${int(d().pending_pr)} requests`}
                meaning="Sales orders, purchase orders, and requests still open."
                href="/app/sales-order/sales-orders"
              />
              <Kpi
                label="Low stock and none left"
                value={`${int(d().low_stock_count)} / ${int(d().zero_stock_count)}`}
                meaning="Items running low or out of stock."
                href="/app/inventory/find-stock"
                warn={(d().low_stock_count ?? 0) + (d().zero_stock_count ?? 0) > 0}
              />
            </section>

            <section class="rpt-section">
              <div class="rpt-h">
                <h3 class="rpt-section-title">Profit in the books</h3>
                <div class="rpt-actions">
                  <A
                    href={withReportDateQuery(
                      "/app/finance/acct-i/financial-insights",
                      range().from,
                      range().to,
                    )}
                    class="rpt-link"
                  >
                    Financial Insights
                  </A>
                  <A
                    href={withReportDateQuery(
                      "/app/finance/acct-i/reports/profit-and-loss",
                      range().from,
                      range().to,
                    )}
                    class="rpt-link"
                  >
                    Open profit and loss
                  </A>
                </div>
              </div>
              <Show
                when={d().has_journal_pnl}
                fallback={
                  <p class="rpt-note">
                    No posted books in this window yet.{" "}
                    <A
                      href={withReportDateQuery(
                        "/app/finance/acct-i/reports/profit-and-loss",
                        range().from,
                        range().to,
                      )}
                      class="rpt-link"
                    >
                      Open the profit and loss
                    </A>{" "}
                    or post journals under Bookkeeping.
                  </p>
                }
              >
                <div class="rpt-kpi-row">
                  <Kpi
                    label="Sales in the books"
                    value={formatPeso(d().pnl_income)}
                    meaning="Posted income for this window."
                    href={withReportDateQuery(
                      "/app/finance/acct-i/reports/profit-and-loss",
                      range().from,
                      range().to,
                    )}
                  />
                  <Kpi
                    label="Costs in the books"
                    value={formatPeso(d().pnl_expense)}
                    meaning="Posted costs for this window."
                    href={withReportDateQuery(
                      "/app/finance/acct-i/reports/profit-and-loss",
                      range().from,
                      range().to,
                    )}
                  />
                  <Kpi
                    label="Profit after everything"
                    value={formatPeso(d().pnl_net)}
                    meaning="What is left after all posted costs."
                    href={withReportDateQuery(
                      "/app/finance/acct-i/reports/profit-and-loss",
                      range().from,
                      range().to,
                    )}
                    warn={(d().pnl_net ?? 0) < 0}
                  />
                </div>
              </Show>
            </section>

            <InsightsMonthChart
              dateFrom={range().from}
              dateTo={range().to}
              interval="month"
              height={280}
              showInsightsLink
              simple
            />

            <div class="rpt-two">
              <section class="rpt-section">
                <h3 class="rpt-section-title">Top customers</h3>
                <Show when={(d().top_customers?.length ?? 0) > 0} fallback={<p class="rpt-note">No sales in this window.</p>}>
                  <ul class="rpt-todo">
                    <For each={d().top_customers ?? []}>
                      {(row) => (
                        <li class="rpt-todo-row">
                          <span>{row.label}</span>
                          <b class="rpt-num">{formatPeso(row.amount)}</b>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
              </section>
              <section class="rpt-section">
                <h3 class="rpt-section-title">Top items (qty)</h3>
                <Show when={(d().top_items?.length ?? 0) > 0} fallback={<p class="rpt-note">No line qty in this window.</p>}>
                  <ul class="rpt-todo">
                    <For each={d().top_items ?? []}>
                      {(row) => (
                        <li class="rpt-todo-row">
                          <span>{row.label}</span>
                          <b class="rpt-num">{int(row.amount)}</b>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
              </section>
            </div>

            <section class="rpt-section">
              <h3 class="rpt-section-title">
                Risk signals
                <Show when={(d().red_flag_total ?? 0) > 0}>
                  <span class="rpt-badge rpt-count">{int(d().red_flag_total)}</span>
                </Show>
              </h3>
              <Show when={(d().red_flags?.length ?? 0) > 0} fallback={<p class="rpt-note">No major risk signals.</p>}>
                <div class="rpt-todo">
                  <For each={d().red_flags ?? []}>
                    {(f) => (
                      <A href={f.href || "/app/reports"} class="rpt-todo-row">
                        <span class="rpt-pill rpt-late">{f.label}</span>
                        <span>{int(f.count)}</span>
                      </A>
                    )}
                  </For>
                </div>
              </Show>
            </section>

            <Show when={(d().overdue_alerts?.length ?? 0) > 0}>
              <section class="rpt-section">
                <h3 class="rpt-section-title">Who still owes you</h3>
                <ul class="rpt-todo">
                  <For each={d().overdue_alerts ?? []}>
                    {(row) => (
                      <li class="rpt-todo-row">
                        <span>{row.label}</span>
                        <span class="rpt-pill rpt-late">
                          {formatPeso(row.amount)}
                          <Show when={row.count}> · {row.count}d</Show>
                        </span>
                      </li>
                    )}
                  </For>
                </ul>
              </section>
            </Show>

            <Show when={(d().profit_products?.length ?? 0) > 0}>
              <section class="rpt-section">
                <h3 class="rpt-section-title">Margin by product (90d)</h3>
                <ul class="rpt-todo">
                  <For each={d().profit_products ?? []}>
                    {(row) => (
                      <li class="rpt-todo-row">
                        <span>{row.label}</span>
                        <b class="rpt-num">{formatPeso(row.amount)}</b>
                      </li>
                    )}
                  </For>
                </ul>
              </section>
            </Show>

            <p class="rpt-note">
              Snapshot uses the selected date range. Charts below show live operations data.
            </p>
          </>
        )}
      </Show>

      <OpsIntelligencePanel variant={opsVariant()} />
    </div>
  );
}
