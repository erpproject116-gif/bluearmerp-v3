import { createMemo, createSignal, For, onMount, Show } from "solid-js";
import { defaultReportDateRange, ReportPageLayout } from "../../../shared/reports/ReportPageLayout";
import {
  balanceSheetExportUrl,
  useBalanceSheetReport,
  type DateRangeFilters,
} from "../../../shared/reports/useModuleReports";
import { FinanceLayout } from "../FinanceLayout";
import { downloadReportCsv } from "../../../shared/reports/downloadReportCsv";
import { MoneyCell } from "../../../shared/MoneyCell";
import { formatMoney } from "../../../shared/money";
import { useAuth } from "../../../shared/auth-context";
import { DrillNumber } from "../../../shared/reports/bi/DrillNumber";
import { KpiCard } from "../../../shared/reports/bi/KpiCard";

export default function BalanceSheetReportPage() {
  const auth = useAuth();
  const defaults = defaultReportDateRange();
  const [submitted, setSubmitted] = createSignal(true);
  const [page, setPage] = createSignal(1);
  const [generatedAt, setGeneratedAt] = createSignal(new Date());
  const [filters, setFilters] = createSignal<DateRangeFilters>(defaults);
  const [pageSize, setPageSize] = createSignal(50);

  const report = useBalanceSheetReport(() => ({
    filters: filters(),
    page: page(),
    pageSize: pageSize(),
    sort: "account_code",
    order: "asc",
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

  const pageBuckets = createMemo(() => {
    let assets = 0;
    let liabilities = 0;
    let equity = 0;
    for (const row of report.data?.rows ?? []) {
      const amt = Number(row.amount) || 0;
      const t = (row.account_type ?? "").toLowerCase();
      if (t.includes("asset")) assets += amt;
      else if (t.includes("liab")) liabilities += amt;
      else if (t.includes("equity") || t.includes("capital")) equity += amt;
    }
    return { assets, liabilities, equity };
  });

  return (
    <FinanceLayout>
      <ReportPageLayout
        title="Balance Sheet"
        companyWideBooksNote
        description="Asset, liability, and equity balances — Search (F8)."
        dateFrom={() => filters().date_from ?? ""}
        dateTo={() => filters().date_to ?? ""}
        onDateFromChange={(v) => setFilters((f) => ({ ...f, date_from: v }))}
        onDateToChange={(v) => setFilters((f) => ({ ...f, date_to: v }))}
        submitted={submitted()}
        loading={report.isFetching}
        generatedAt={generatedAt()}
        page={page()}
        totalPages={totalPages()}
        onPageChange={setPage}
      pageSize={pageSize()} onPageSizeChange={setPageSize}
        simple
        autoRun
        kpis={
          <div>
            <p class="rpt-note">
              Posted balances on this page.{" "}
              <DrillNumber me={auth.me} href="/app/finance/acct-i/reports/general-ledger">
                {String(report.data?.rows.length ?? 0)}
              </DrillNumber>{" "}
              accounts.
            </p>
            <div class="rpt-kpi-row rpt-kgrid3">
              <KpiCard
                label="What you own"
                value={formatMoney(pageBuckets().assets)}
                meaning="Asset rows on this page only — same figures as the table."
              />
              <KpiCard
                label="What you owe"
                value={formatMoney(pageBuckets().liabilities)}
                meaning="Liability rows on this page only."
              />
              <KpiCard
                label="Owner's share"
                value={formatMoney(pageBuckets().equity)}
                meaning="Equity rows on this page only."
              />
            </div>
          </div>
        }
        onSearch={search}
        onReset={() => {
          setFilters(defaults);
          setSubmitted(true);
          setPage(1);
        }}
        onExportCsv={() => void downloadReportCsv(balanceSheetExportUrl(filters()), "balance-sheet.csv")}
      >
        <Show when={submitted() && report.data?.hasJournalData === false}>
          <p class="px-5 py-4 text-sm text-amber-700">No posted journal entries yet.</p>
        </Show>
        <table class="erp-grid min-w-full text-left text-sm">
          <thead class="bg-brand-50 text-xs font-semibold uppercase text-brand-700">
            <tr>
              <th class="px-3 py-2">Account</th>
              <th class="px-3 py-2">Name</th>
              <th class="px-3 py-2">Type</th>
              <th class="px-3 py-2 text-right">Balance</th>
            </tr>
          </thead>
          <tbody>
            <For each={report.data?.rows ?? []}>
              {(row) => (
                <tr class="border-t border-stroke/60">
                  <td class="px-3 py-2">{row.account_code}</td>
                  <td class="px-3 py-2">{row.account_name}</td>
                  <td class="px-3 py-2">{row.account_type}</td>
                  <MoneyCell value={row.amount} />
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </ReportPageLayout>
    </FinanceLayout>
  );
}
