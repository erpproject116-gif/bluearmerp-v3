import { A } from "@solidjs/router";
import { createSignal, For, Show } from "solid-js";
import { KpiCard } from "../../../shared/reports/bi/KpiCard";
import { apiFetch } from "../../../shared/api";
import { useToast } from "../../../shared/toast";
import {
  patchSalesProgressFromReport,
  useInvalidateSalesStatusReport,
  useSalesStatusReport,
} from "../../../shared/useSalesStatusReport";
import { ReportTypeTabs, type ReportType } from "../../../shared/reports/ReportTypeTabs";
import { simpleReportsEnabled } from "../../../shared/uiMode";
import { SalesModal, type SalesDetail } from "../../sales/sales/SalesModal";
import { SalesStatusFilter } from "../../sales/sales/SalesStatusFilter";
import { SalesStatusReport } from "../../sales/sales/SalesStatusReport";
import { defaultStatusFilters, type SalesStatusFilters } from "../../sales/sales/salesStatusFilters";
import type { SalesTemplateCode } from "../../sales/sales/SalesLineGrid";

const reportLinks = [
  { label: "Sales invoice status", href: "/app/sales/sales?view=status" },
  { label: "A/R by customer (Accounting)", href: "/app/sales/reports/ar-by-customer" },
  { label: "Customer credit (Accounting)", href: "/app/sales/reports/customer-credit-balance" },
  { label: "SI receipt status (Accounting)", href: "/app/sales/reports/si-receipt-status" },
  { label: "Official receipt status (Accounting)", href: "/app/sales/reports/official-receipt-status" },
  { label: "Receipt status", href: "/app/finance/reports/receipt-status" },
  { label: "Receivable status", href: "/app/selling/reports/receivable-status" },
  { label: "SO analysis", href: "/app/sales-order/reports/so-analysis" },
  { label: "Discount status", href: "/app/sales/reports/discount-status" },
  { label: "Print slips", href: "/app/sales/reports/print-slips" },
  { label: "Quotation status", href: "/app/quotation/quotations?view=status" },
];

export default function SellingReportsPage() {
  const toast = useToast();
  const invalidate = useInvalidateSalesStatusReport();
  const [draftFilters, setDraftFilters] = createSignal<SalesStatusFilters>(defaultStatusFilters());
  const [submittedFilters, setSubmittedFilters] = createSignal<SalesStatusFilters>(defaultStatusFilters());
  const [page, setPage] = createSignal(1);
  const [generatedAt, setGeneratedAt] = createSignal(new Date());
  const [pageSize, setPageSize] = createSignal(50);
  const [modalOpen, setModalOpen] = createSignal(false);
  const [editing, setEditing] = createSignal<SalesDetail | null>(null);

  const report = useSalesStatusReport(() => ({
    filters: submittedFilters(),
    page: page(),
    pageSize: pageSize(),
    sort: "order_date",
    order: "desc",
    enabled: true,
  }));

  const search = () => {
    setSubmittedFilters({ ...draftFilters() });
    setPage(1);
    setGeneratedAt(new Date());
  };

  const reset = () => {
    const next = defaultStatusFilters();
    setDraftFilters(next);
    setSubmittedFilters(next);
    setPage(1);
  };

  const patch = (p: Partial<SalesStatusFilters>) => setDraftFilters((prev) => ({ ...prev, ...p }));

  const openSales = async (salesId: number) => {
    const res = await apiFetch<SalesDetail>(`/api/v1/sales/${salesId}`);
    if (!res.success || !res.data) {
      toast.warning(res.message ?? "Failed to load sales.");
      return;
    }
    setEditing(res.data);
    setModalOpen(true);
  };

  const editingTemplate = (): SalesTemplateCode =>
    (editing()?.template_code ?? "default") as SalesTemplateCode;

  return (
    <div class="space-y-6">
      
        <Show when={simpleReportsEnabled()}>
        <div class="rpt-root">
          <p class="rpt-note">
            {reportLinks.length} selling reports are linked here. The sales status table returned {String(report.data?.total ?? 0)} rows.
          </p>
          <div class="rpt-kpi-row">
            <KpiCard label="Rows" value={String(report.data?.total ?? 0)} meaning="The row count the sales status table already returns." />
          </div>
        </div>
        </Show>
      
      <section class="rounded-xl border border-stroke bg-white p-5 shadow-sm">
        <h2 class="text-lg font-semibold text-text-primary">Selling reports</h2>
        <ul class="mt-3 flex flex-wrap gap-3 text-sm">
          <For each={reportLinks}>
            {(link) => (
              <li>
                <A href={link.href} class="font-medium text-brand-600 hover:underline">{link.label}</A>
              </li>
            )}
          </For>
        </ul>
      </section>

      <SalesStatusFilter
        title="Sales Status"
        subtitle="Details · Summary · by Line — set filters, then Search (F8)."
        value={draftFilters}
        onChange={setDraftFilters}
        onSearch={search}
        onReset={reset}
      />
      <ReportTypeTabs
        value={() => draftFilters().report_type ?? "details"}
        onChange={(t: ReportType) => patch({ report_type: t })}
      />

      <SalesStatusReport
        filters={submittedFilters()}
          rows={report.data?.rows ?? []}
          totalQty={report.data?.summary.total_qty ?? 0}
          totalAmount={report.data?.summary.total_amount ?? 0}
          totalRows={report.data?.total ?? 0}
          page={page()}
          pageSize={pageSize()} onPageSizeChange={setPageSize}
          loading={report.isFetching}
          generatedAt={generatedAt}
          onPageChange={setPage}
          onDateNoClick={(id) => void openSales(id)}
          onProgressChange={async (id, status) => {
            const res = await patchSalesProgressFromReport(id, status);
            if (!res.success) toast.warning(res.message ?? "Failed to update progress.");
            else invalidate();
          }}
        />

      <SalesModal
        open={modalOpen()}
        editing={editing()}
        templateCode={editingTemplate()}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          invalidate();
          setModalOpen(false);
        }}
      />
    </div>
  );
}
