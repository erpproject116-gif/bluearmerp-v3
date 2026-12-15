import { Show, createSignal, onMount } from "solid-js";
import { A } from "@solidjs/router";
import { KpiCard } from "../../../shared/reports/bi/KpiCard";
import { ReportHeader } from "../../../shared/reports/bi/ReportHeader";
import { DateInput } from "../../../shared/DateInput";
import { Field } from "../../../shared/SpreadsheetGrid";
import { getAccessToken } from "../../../shared/api";
import { canViewCrmAnalytics, useAuth } from "../../../shared/auth-context";
import { simpleReportsEnabled } from "../../../shared/uiMode";
import {
  leadsBySourceExportUrl,
  useLeadsBySourceReport,
  type LeadsBySourceFilters,
  type LeadsBySourceRow,
} from "../../../shared/useCrmReports";
import { Button, DataTable } from "../../../ui";

function defaultFilters(): LeadsBySourceFilters {
  const to = new Date();
  const from = new Date();
  from.setMonth(from.getMonth() - 3);
  return { date_from: from.toISOString().slice(0, 10), date_to: to.toISOString().slice(0, 10) };
}

/** Hosted on /app/crm/leads/dashboard (NAV LOCK: no new App.tsx route). */
export function LeadsBySourceReportPanel() {
  const auth = useAuth();
  const analytics = () => canViewCrmAnalytics(auth.me);
  const [draft, setDraft] = createSignal<LeadsBySourceFilters>(defaultFilters());
  const [submitted, setSubmitted] = createSignal<LeadsBySourceFilters | null>(null);
  const [generatedAt, setGeneratedAt] = createSignal(new Date());

  const report = useLeadsBySourceReport(() => ({
    filters: submitted() ?? defaultFilters(),
    page: 1,
    pageSize: 200,
    sort: "source",
    order: "asc",
    enabled: analytics() && submitted() !== null,
  }));

  const totalLeads = () => (report.data?.rows ?? []).reduce((sum, r) => sum + (r.count ?? 0), 0);

  onMount(() => {
    if (analytics()) {
      setSubmitted({ ...draft() });
      setGeneratedAt(new Date());
    }
  });

  const search = () => {
    setSubmitted({ ...draft() });
    setGeneratedAt(new Date());
  };

  const downloadCsv = async () => {
    const f = submitted();
    if (!f) return;
    const token = await getAccessToken();
    const res = await fetch(leadsBySourceExportUrl(f), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "leads-by-source.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Show when={analytics()}>
      <section id="leads-by-source" class="mt-6 space-y-4">
        <Show when={simpleReportsEnabled()}>
          <div class="rpt-root">
            <ReportHeader
              title="Leads by source"
              period="Date range you set"
              basis="Lead created date"
              scope="All branches"
            />
            <p class="rpt-note">{totalLeads()} leads in this range — same total as the table.</p>
            <div class="rpt-kpi-row">
              <KpiCard label="Leads" value={String(totalLeads())} meaning="Sum of counts in this report." />
            </div>
          </div>
        </Show>

        <div class="rounded-xl border border-stroke bg-white p-5 shadow-sm">
          <div class="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 class="text-lg font-semibold text-text-primary">Leads by source</h2>
              <p class="text-sm text-text-secondary">Which sources bring leads.</p>
            </div>
            <A href="/app/crm/reports/conversion" class="text-sm font-medium text-brand-600 hover:underline">
              Conversion funnel
            </A>
          </div>
          <div class="mt-4 grid gap-4 md:grid-cols-2">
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
          </div>
          <div class="mt-4 flex gap-2">
            <Button variant="primary" onClick={search}>
              Search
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
        </div>

        <Show when={submitted()}>
          <div class="rounded-xl border border-stroke bg-white p-4 shadow-sm">
            <DataTable<LeadsBySourceRow>
              loading={report.isFetching}
              rows={report.data?.rows ?? []}
              rowKey={(row) => `${row.source}-${row.status}`}
              emptyTitle="No leads in this date range"
              emptyMessage="Try a wider date range or add leads with a source."
              columns={[
                {
                  key: "source",
                  header: "Source",
                  render: (row) => (
                    <A
                      href={`/app/crm/leads?source=${encodeURIComponent(row.source)}`}
                      class="font-medium text-brand-700 hover:underline"
                    >
                      {row.source}
                    </A>
                  ),
                },
                {
                  key: "status",
                  header: "Status",
                  render: (row) => <span class="capitalize">{row.status}</span>,
                },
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
          </div>
        </Show>
      </section>
    </Show>
  );
}
