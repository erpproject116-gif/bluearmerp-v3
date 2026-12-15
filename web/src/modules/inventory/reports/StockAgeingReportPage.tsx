import { createMemo, createSignal, For, onMount, Show } from "solid-js";
import { AgingBar } from "../../../shared/reports/bi/AgingBar";
import { KpiCard } from "../../../shared/reports/bi/KpiCard";
import { ReportPageLayout } from "../../../shared/reports/ReportPageLayout";
import { downloadReportCsv } from "../../../shared/reports/downloadReportCsv";
import { stockAgeingExportUrl, useStockAgeingReport } from "../../../shared/reports/useModuleReports";

export default function StockAgeingReportPage() {
  const [submitted, setSubmitted] = createSignal(true);
  const [page, setPage] = createSignal(1);
  const [generatedAt, setGeneratedAt] = createSignal(new Date());
  const [pageSize, setPageSize] = createSignal(50);

  const report = useStockAgeingReport(() => ({
    filters: {},
    page: page(),
    pageSize: pageSize(),
    sort: "age_days",
    order: "desc",
    enabled: submitted(),
  }));

  onMount(() => {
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

  const ageBuckets = createMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    for (const row of report.data?.rows ?? []) {
      const days = Number(row.age_days) || 0;
      const qty = Math.abs(Number(row.qty_on_hand) || 0);
      if (days <= 0) counts[0] += qty;
      else if (days <= 30) counts[1] += qty;
      else if (days <= 60) counts[2] += qty;
      else if (days <= 90) counts[3] += qty;
      else counts[4] += qty;
    }
    return counts;
  });

  return (
    <ReportPageLayout
      title="Stock Ageing"
      description="On-hand stock grouped by movement age bucket - Search (F8)."
      showDateFilters={false}
      submitted={submitted()}
      loading={report.isFetching}
      generatedAt={generatedAt()}
      page={page()}
      totalPages={totalPages()}
      onPageChange={setPage}
      pageSize={pageSize()} onPageSizeChange={setPageSize}
      simple
      basis="On-hand balances"
      scope="Selected locations"
      kpis={
        <div>
          <p class="rpt-note">
            {String(report.data?.total ?? 0)} lines match your filters — same total as the table.
          </p>
          <div class="rpt-kpi-row">
            <KpiCard
              label="Lines"
              value={String(report.data?.total ?? 0)}
              meaning="Uses this report's total field."
            />
            <KpiCard
              label="Over 90 days (this page)"
              value={String(ageBuckets()[4])}
              meaning="Sum of the over-90 bucket on this page only."
              tone={ageBuckets()[4] > 0 ? "bad" : "neutral"}
            />
          </div>
          <Show when={(report.data?.rows.length ?? 0) > 0}>
            <AgingBar
              buckets={[
                { id: "current", label: "Not yet due", amount: ageBuckets()[0], tone: 0 },
                { id: "1-30", label: "1–30", amount: ageBuckets()[1], tone: 1 },
                { id: "31-60", label: "31–60", amount: ageBuckets()[2], tone: 2 },
                { id: "61-90", label: "61–90", amount: ageBuckets()[3], tone: 3 },
                { id: "90+", label: "Over 90", amount: ageBuckets()[4], tone: 4 },
              ]}
            />
          </Show>
        </div>
      }
      onSearch={search}
      onReset={() => {
        setSubmitted(true);
        setPage(1);
      }}
      onExportCsv={() => void downloadReportCsv(stockAgeingExportUrl(), "stock-ageing.csv")}
    >
      <table class="erp-grid min-w-full text-left text-sm">
        <thead class="bg-brand-50 text-xs font-semibold uppercase text-brand-700">
          <tr>
            <th class="px-3 py-2">Item</th>
            <th class="px-3 py-2">Location</th>
            <th class="px-3 py-2 text-right">On Hand</th>
            <th class="px-3 py-2">Last Movement</th>
            <th class="px-3 py-2 text-right">Age (Days)</th>
            <th class="px-3 py-2">Bucket</th>
          </tr>
        </thead>
        <tbody>
          <For each={report.data?.rows ?? []}>
            {(row) => (
              <tr class="border-t border-stroke/60">
                <td class="px-3 py-2">
                  {row.item_code} - {row.item_name}
                </td>
                <td class="px-3 py-2">{row.location_name}</td>
                <td class="px-3 py-2 text-right">{row.qty_on_hand}</td>
                <td class="px-3 py-2">{row.last_movement_at}</td>
                <td class="px-3 py-2 text-right">{row.age_days}</td>
                <td class="px-3 py-2">{row.age_bucket}</td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
      <Show when={submitted() && (report.data?.rows?.length ?? 0) === 0 && !report.isFetching}>
        <p class="px-5 py-8 text-center text-sm text-text-secondary">No stock ageing rows found.</p>
      </Show>
    </ReportPageLayout>
  );
}
