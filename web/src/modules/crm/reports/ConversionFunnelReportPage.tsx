import { createSignal, For, onMount, Show } from "solid-js";
import { KpiCard } from "../../../shared/reports/bi/KpiCard";
import { ReportHeader } from "../../../shared/reports/bi/ReportHeader";
import { DateInput } from "../../../shared/DateInput";
import { Field, inputClass } from "../../../shared/SpreadsheetGrid";
import { useAuth } from "../../../shared/auth-context";
import { getAccessToken } from "../../../shared/api";
import { simpleReportsEnabled } from "../../../shared/uiMode";
import {
  conversionFunnelExportUrl,
  useConversionFunnelReport,
  type ConversionFunnelFilters,
  type ConversionFunnelRow,
} from "../../../shared/useCrmReports";
import { LEAD_SOURCE_OPTIONS } from "../../../shared/useCrmLeads";
import { Button, DataTable } from "../../../ui";
import { CrmLayout } from "../CrmLayout";

function defaultFilters(): ConversionFunnelFilters {
  const to = new Date();
  const from = new Date();
  from.setMonth(from.getMonth() - 3);
  return { date_from: from.toISOString().slice(0, 10), date_to: to.toISOString().slice(0, 10) };
}

export default function ConversionFunnelReportPage() {
  const [draft, setDraft] = createSignal<ConversionFunnelFilters>(defaultFilters());
  const [submitted, setSubmitted] = createSignal<ConversionFunnelFilters | null>(null);
  const [generatedAt, setGeneratedAt] = createSignal(new Date());
  const auth = useAuth();

  const report = useConversionFunnelReport(() => ({
    filters: submitted() ?? defaultFilters(),
    page: 1,
    pageSize: 50,
    sort: "stage",
    order: "asc",
    enabled: submitted() !== null,
  }));

  onMount(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F8") {
        e.preventDefault();
        search();
      }
    };
    window.addEventListener("keydown", onKey);
    search();
    return () => window.removeEventListener("keydown", onKey);
  });

  const search = () => {
    setSubmitted({ ...draft() });
    setGeneratedAt(new Date());
  };

  const downloadCsv = async () => {
    const f = submitted();
    if (!f) return;
    const token = await getAccessToken();
    const res = await fetch(conversionFunnelExportUrl(f), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "conversion-funnel.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <CrmLayout>
      <Show when={simpleReportsEnabled()}>
        <div class="rpt-root mb-4">
          <ReportHeader
            title="Conversion funnel"
            period="Date range you set"
            basis="Leads through sales"
            scope="All branches"
          />
          <p class="rpt-note">{String(report.data?.rows.length ?? 0)} funnel stages — same rows as the table.</p>
          <div class="rpt-kpi-row">
            <KpiCard
              label="Stages"
              value={String(report.data?.rows.length ?? 0)}
              meaning="Stages this report already returns."
            />
          </div>
        </div>
      </Show>

      <section class="rounded-xl border border-stroke bg-white p-5 shadow-sm">
        <h2 class="text-lg font-semibold text-text-primary">Conversion funnel</h2>
        <p class="text-sm text-text-secondary">
          Leads → qualified → converted → quotes → sales orders → sales — Search (F8).
        </p>
        <div class="mt-4 grid gap-4 md:grid-cols-3">
          <Field label="Date from">
            <DateInput
              value={draft().date_from ?? ""}
              onInput={(e) => setDraft((f) => ({ ...f, date_from: e.currentTarget.value || undefined }))}
            />
          </Field>
          <Field label="Date to">
            <DateInput
              value={draft().date_to ?? ""}
              onInput={(e) => setDraft((f) => ({ ...f, date_to: e.currentTarget.value || undefined }))}
            />
          </Field>
          <Field label="Lead source">
            <select // ui-rules-ignore
              class={inputClass}
              value={draft().source ?? ""}
              onChange={(e) => setDraft((f) => ({ ...f, source: e.currentTarget.value || undefined }))}
            >
              <option value="">All sources</option>
              <For each={LEAD_SOURCE_OPTIONS}>{(o) => <option value={o.value}>{o.label}</option>}</For>
            </select>
          </Field>
        </div>
        <div class="mt-4 flex gap-2">
          <Button variant="primary" onClick={search}>
            Search (F8)
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setDraft(defaultFilters());
              setSubmitted(null);
            }}
          >
            Reset
          </Button>
        </div>
      </section>

      <Show when={submitted()}>
        <section class="mt-6 rounded-xl border border-stroke bg-white p-4 shadow-sm">
          <div class="mb-3 border-b border-stroke px-1 pb-3 text-center">
            <h2 class="text-xl font-bold">Conversion funnel</h2>
            <p class="text-sm text-text-secondary">{auth.me?.tenant.company_name}</p>
          </div>
          <DataTable<ConversionFunnelRow>
            loading={report.isFetching}
            rows={report.data?.rows ?? []}
            rowKey={(row) => row.stage}
            emptyTitle="No funnel data"
            emptyMessage="No leads or documents in this range."
            columns={[
              { key: "label", header: "Stage", render: (row) => row.label },
              {
                key: "count",
                header: "Count",
                class: "text-right",
                render: (row) => <span class="font-medium">{row.count}</span>,
              },
            ]}
          />
          <div class="mt-3 flex items-center justify-between border-t border-stroke pt-3 text-sm">
            <span>Generated {generatedAt().toLocaleString()}</span>
            <Button size="sm" variant="secondary" onClick={() => void downloadCsv()}>
              Export CSV
            </Button>
          </div>
        </section>
      </Show>
    </CrmLayout>
  );
}
