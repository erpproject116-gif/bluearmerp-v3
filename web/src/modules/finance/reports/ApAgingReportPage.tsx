import { A } from "@solidjs/router";
import { createMemo, createSignal, For, onMount, Show } from "solid-js";
import { ReportPageLayout } from "../../../shared/reports/ReportPageLayout";
import { downloadReportCsv } from "../../../shared/reports/downloadReportCsv";
import { apAgingExportUrl, useApAgingReport, type AgingFilters } from "../../../shared/reports/useModuleReports";
import { FinanceLayout } from "../FinanceLayout";
import { formatMoney } from "../../../shared/money";
import { useAuth } from "../../../shared/auth-context";
import { AgingBar } from "../../../shared/reports/bi/AgingBar";
import { DrillNumber } from "../../../shared/reports/bi/DrillNumber";
import { KpiCard } from "../../../shared/reports/bi/KpiCard";
import { simpleReportsEnabled } from "../../../shared/uiMode";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function ApAgingReportPage() {
  const auth = useAuth();
  const [submitted, setSubmitted] = createSignal(true);
  const [page, setPage] = createSignal(1);
  const [generatedAt, setGeneratedAt] = createSignal(new Date());
  const [filters, setFilters] = createSignal<AgingFilters>({ as_of: todayIso() });
  const [pageSize, setPageSize] = createSignal(50);

  const report = useApAgingReport(() => ({
    filters: filters(),
    page: page(),
    pageSize: pageSize(),
    sort: "age_days",
    order: "desc",
    enabled: submitted(),
  }));

  const pageBalanceTotal = createMemo(() =>
    (report.data?.rows ?? []).reduce((sum, row) => sum + (Number(row.balance) || 0), 0),
  );

  onMount(() => {
    search();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F8") {
        e.preventDefault();
        search();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const search = () => {
    setSubmitted(true);
    setPage(1);
    setGeneratedAt(new Date());
  };

  const totalPages = () => Math.max(1, Math.ceil((report.data?.total ?? 0) / pageSize()));
  const sum = () => report.data?.summary;

  return (
    <FinanceLayout>
      <ReportPageLayout
        title="A/P Aging"
        description="Payables balances grouped by aging bucket — loads as of today (Search / F8 to refresh). Click any row to open the purchase."
        dateFrom={() => filters().as_of ?? ""}
        dateTo={() => filters().as_of ?? ""}
        onDateFromChange={(v) => setFilters({ as_of: v })}
        onDateToChange={(v) => setFilters({ as_of: v })}
        submitted={submitted()}
        loading={report.isFetching}
        generatedAt={generatedAt()}
        page={page()}
        totalPages={totalPages()}
        onPageChange={setPage}
      pageSize={pageSize()} onPageSizeChange={setPageSize}
        simple
        basis="Posted payables"
        scope="All branches"
        periodLabel={`As of ${filters().as_of ?? ""}`}
        kpis={
          <div>
            <p class="rpt-note">
              You still owe vendors{" "}
              <DrillNumber me={auth.me} href="/app/purchases/purchase-receive">
                {formatMoney(sum()?.total ?? 0)}
              </DrillNumber>{" "}
              as of {filters().as_of}. This is the same grand total already on this report.
            </p>
            <div class="rpt-kpi-row rpt-kgrid3">
              <KpiCard
                label="Still to pay"
                value={formatMoney(sum()?.total ?? 0)}
                meaning="Same grand total as the summary above the table."
              />
              <KpiCard
                label="Over 90 days"
                value={formatMoney(sum()?.over_90 ?? 0)}
                meaning="The over-90 bucket from the same summary."
                tone={(sum()?.over_90 ?? 0) > 0 ? "bad" : "neutral"}
              />
            </div>
            <Show when={sum()}>
              <AgingBar
                buckets={[
                  { id: "current", label: "Not yet due", amount: sum()?.current ?? 0, tone: 0 },
                  { id: "1-30", label: "1–30", amount: sum()?.days_1_30 ?? 0, tone: 1 },
                  { id: "31-60", label: "31–60", amount: sum()?.days_31_60 ?? 0, tone: 2 },
                  { id: "61-90", label: "61–90", amount: sum()?.days_61_90 ?? 0, tone: 3 },
                  { id: "90+", label: "Over 90", amount: sum()?.over_90 ?? 0, tone: 4 },
                ]}
              />
            </Show>
          </div>
        }
        onSearch={search}
        onReset={() => {
          setFilters({ as_of: todayIso() });
          setSubmitted(true);
          setPage(1);
        }}
        onExportCsv={() => void downloadReportCsv(apAgingExportUrl(filters()), "ap-aging.csv")}
      >
        <Show when={submitted() && sum() && !simpleReportsEnabled()}>
          <div class="grid gap-2 border-b border-stroke px-5 py-3 text-sm sm:grid-cols-3 lg:grid-cols-6">
            <span class="tabular-nums">
              Current: <span class="font-medium">{formatMoney(sum()?.current ?? 0)}</span>
            </span>
            <span class="tabular-nums">
              1-30: <span class="font-medium">{formatMoney(sum()?.days_1_30 ?? 0)}</span>
            </span>
            <span class="tabular-nums">
              31-60: <span class="font-medium">{formatMoney(sum()?.days_31_60 ?? 0)}</span>
            </span>
            <span class="tabular-nums">
              61-90: <span class="font-medium">{formatMoney(sum()?.days_61_90 ?? 0)}</span>
            </span>
            <span class="tabular-nums">
              90+: <span class="font-medium">{formatMoney(sum()?.over_90 ?? 0)}</span>
            </span>
            <span class="tabular-nums font-semibold text-text-primary">
              Grand total: {formatMoney(sum()?.total ?? 0)}
            </span>
          </div>
        </Show>
        <table class="erp-grid min-w-full text-left text-sm">
          <thead class="bg-brand-50 text-xs font-semibold uppercase text-brand-700">
            <tr>
              <th class="px-3 py-2">Invoice No</th>
              <th class="px-3 py-2">Vendor</th>
              <th class="px-3 py-2">Due Date</th>
              <th class="px-3 py-2 text-right">Balance</th>
              <th class="px-3 py-2 text-right">Age (Days)</th>
              <th class="px-3 py-2">Bucket</th>
            </tr>
          </thead>
          <tbody>
            <For each={report.data?.rows ?? []}>
              {(row) => (
                <tr
                  class="border-t border-stroke/60 hover:bg-brand-50/40 cursor-pointer"
                  onClick={() => {
                    window.location.href = `/app/purchases/purchase-receive?openId=${row.supplier_invoice_id}`;
                  }}
                >
                  <td class="px-3 py-2">
                    <A
                      href={`/app/purchases/purchase-receive?openId=${row.supplier_invoice_id}`}
                      class="font-medium text-brand-600 underline-offset-2 hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {row.invoice_no}
                    </A>
                  </td>
                  <td class="px-3 py-2">{row.vendor_name}</td>
                  <td class="px-3 py-2">{row.due_date}</td>
                  <td class="px-3 py-2 text-right tabular-nums">{formatMoney(row.balance)}</td>
                  <td class="px-3 py-2 text-right">{row.age_days}</td>
                  <td class="px-3 py-2">{row.age_bucket}</td>
                </tr>
              )}
            </For>
          </tbody>
          <Show when={(report.data?.rows?.length ?? 0) > 0}>
            <tfoot>
              <tr class="border-t-2 border-brand-200 bg-slate-50 font-semibold text-text-primary">
                <td class="px-3 py-2" colspan={3}>
                  Page total
                </td>
                <td class="px-3 py-2 text-right tabular-nums">{formatMoney(pageBalanceTotal())}</td>
                <td class="px-3 py-2" colspan={2} />
              </tr>
            </tfoot>
          </Show>
        </table>
      </ReportPageLayout>
    </FinanceLayout>
  );
}
