import { createSignal, For, Show } from "solid-js";
import { createQuery, useQueryClient } from "@tanstack/solid-query";
import { apiFetch, getAccessToken } from "../../shared/api";
import { KpiCard } from "../../shared/reports/bi/KpiCard";
import { ReportHeader } from "../../shared/reports/bi/ReportHeader";
import { simpleReportsEnabled } from "../../shared/uiMode";

type SavedView = {
  id: number;
  name: string;
  report_key: string;
  report_label?: string;
  filters: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

type ReportCatalogEntry = {
  key: string;
  label: string;
  export_path?: string;
};

function useSavedViews() {
  return createQuery(() => ({
    queryKey: ["bi-saved-views"],
    queryFn: async () => {
      const res = await apiFetch<SavedView[]>("/api/v1/bi/saved-views?pageSize=100");
      if (!res.success) throw new Error(res.message ?? "Failed to load saved views");
      return res.data ?? [];
    },
  }));
}

function useReportCatalog() {
  return createQuery(() => ({
    queryKey: ["reports-catalog"],
    queryFn: async () => {
      const res = await apiFetch<ReportCatalogEntry[]>("/api/v1/reports/catalog");
      if (!res.success) throw new Error(res.message ?? "Failed to load catalog");
      return res.data ?? [];
    },
    staleTime: 60_000,
  }));
}

export default function SavedViewsPage() {
  const qc = useQueryClient();
  const views = useSavedViews();
  const catalog = useReportCatalog();
  const [name, setName] = createSignal("");
  const [reportKey, setReportKey] = createSignal("");
  const [dateFrom, setDateFrom] = createSignal("");
  const [dateTo, setDateTo] = createSignal("");
  const [columns, setColumns] = createSignal("");
  const [groupBy, setGroupBy] = createSignal("");
  const [chart, setChart] = createSignal("none");
  const [scheduleFreq, setScheduleFreq] = createSignal("daily");
  const [scheduleTime, setScheduleTime] = createSignal("06:00");
  const [saving, setSaving] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  const [scheduleMsg, setScheduleMsg] = createSignal<string | null>(null);

  const saveView = async () => {
    setSaving(true);
    setError(null);
    const filters: Record<string, unknown> = {};
    if (dateFrom()) filters.date_from = dateFrom();
    if (dateTo()) filters.date_to = dateTo();
    const colList = columns()
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    filters.builder = {
      columns: colList,
      groupBy: groupBy().trim() || undefined,
      chart: chart() === "none" ? undefined : chart(),
    };
    const res = await apiFetch<SavedView>("/api/v1/bi/saved-views", {
      method: "POST",
      body: JSON.stringify({
        name: name().trim(),
        report_key: reportKey(),
        filters,
      }),
    });
    setSaving(false);
    if (!res.success) {
      setError(res.message ?? "Failed to save view.");
      return;
    }
    setName("");
    setDateFrom("");
    setDateTo("");
    setColumns("");
    setGroupBy("");
    setChart("none");
    void qc.invalidateQueries({ queryKey: ["bi-saved-views"] });
  };

  const scheduleView = async (view: SavedView) => {
    setError(null);
    const res = await apiFetch("/api/v1/reports/schedules", {
      method: "POST",
      body: JSON.stringify({
        report_key: view.report_key,
        frequency: scheduleFreq(),
        schedule_time: `${scheduleTime()}:00`,
        filters: view.filters ?? {},
      }),
    });
    if (!res.success) {
      setError(res.message ?? "Failed to create schedule.");
      return;
    }
    setScheduleMsg("Schedule saved. You will get the email when the job runs.");
  };

  const deleteView = async (id: number) => {
    const res = await apiFetch(`/api/v1/bi/saved-views/${id}`, { method: "DELETE" });
    if (!res.success) {
      setError(res.message ?? "Failed to delete.");
      return;
    }
    void qc.invalidateQueries({ queryKey: ["bi-saved-views"] });
  };

  const exportView = async (view: SavedView) => {
    const token = await getAccessToken();
    const url = `/api/v1/bi/export/${encodeURIComponent(view.report_key)}?saved_view_id=${view.id}`;
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      setError("Export failed.");
      return;
    }
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${view.report_key}-${view.name}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div class="space-y-6">
      
        <Show when={simpleReportsEnabled()}>
        <div class="rpt-root">
          <ReportHeader
            title="Saved report views"
            period="Your private filters"
            why="Named filter sets export through the catalog reports you chose."
          />
          <p class="rpt-note">{String(views.data?.length ?? 0)} views saved — only you can see them.</p>
          <div class="rpt-kpi-row">
            <KpiCard label="Saved views" value={String(views.data?.length ?? 0)} meaning="Views this page already lists for you." />
          </div>
        </div>
        </Show>
      
      <section class="rounded-xl border border-stroke bg-white p-5 shadow-sm">
        <h2 class="text-lg font-semibold text-text-primary">Saved report views</h2>
        <p class="text-sm text-text-secondary">
          Save named filter sets and export via the BI proxy to catalog report exports.
        </p>
      </section>

      <section class="rounded-xl border border-stroke bg-white p-5 shadow-sm">
        <h3 class="mb-4 text-sm font-semibold text-text-primary">New saved view</h3>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            class="rounded-lg border border-stroke px-3 py-2 text-sm"
            placeholder="View name"
            value={name()}
            onInput={(e) => setName(e.currentTarget.value)}
          />
          <select
            class="rounded-lg border border-stroke px-3 py-2 text-sm"
            value={reportKey()}
            onChange={(e) => setReportKey(e.currentTarget.value)}
          >
            <option value="">Select report…</option>
            <For each={catalog.data ?? []}>
              {(r) => (
                <option value={r.key} disabled={!r.export_path}>
                  {r.label}
                  {!r.export_path ? " (no export)" : ""}
                </option>
              )}
            </For>
          </select>
          <input
            type="date"
            class="rounded-lg border border-stroke px-3 py-2 text-sm"
            value={dateFrom()}
            onInput={(e) => setDateFrom(e.currentTarget.value)}
          />
          <input
            type="date"
            class="rounded-lg border border-stroke px-3 py-2 text-sm"
            value={dateTo()}
            onInput={(e) => setDateTo(e.currentTarget.value)}
          />
        </div>
        <div class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label class="block text-xs text-text-secondary">
            Columns (comma-separated)
            <input
              class="mt-1 w-full rounded-lg border border-stroke px-3 py-2 text-sm text-text-primary"
              placeholder="e.g. customer, amount"
              value={columns()}
              onInput={(e) => setColumns(e.currentTarget.value)}
            />
          </label>
          <label class="block text-xs text-text-secondary">
            Group by (optional)
            <input
              class="mt-1 w-full rounded-lg border border-stroke px-3 py-2 text-sm text-text-primary"
              placeholder="e.g. branch"
              value={groupBy()}
              onInput={(e) => setGroupBy(e.currentTarget.value)}
            />
          </label>
          <label class="block text-xs text-text-secondary">
            Chart
            <select
              class="mt-1 w-full rounded-lg border border-stroke px-3 py-2 text-sm text-text-primary"
              value={chart()}
              onChange={(e) => setChart(e.currentTarget.value)}
            >
              <option value="none">No chart</option>
              <option value="bar">Bar</option>
              <option value="line">Line</option>
              <option value="pie">Pie</option>
            </select>
          </label>
        </div>
        <button
          type="button"
          class="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          disabled={saving() || !name().trim() || !reportKey()}
          onClick={() => void saveView()}
        >
          {saving() ? "Saving…" : "Save view"}
        </button>
        <Show when={error()}>
          <p class="mt-2 text-sm text-red-600">{error()}</p>
        </Show>
        <Show when={scheduleMsg()}>
          <p class="mt-2 text-sm text-text-secondary">{scheduleMsg()}</p>
        </Show>
      </section>

      <section class="rounded-xl border border-stroke bg-white p-5 shadow-sm">
        <h3 class="mb-2 text-sm font-semibold text-text-primary">Email schedule (you only)</h3>
        <p class="mb-3 text-xs text-text-secondary">
          Pick daily, weekly, or monthly. The file is emailed to your account when the server job runs.
        </p>
        <div class="flex flex-wrap gap-3">
          <select
            class="rounded-lg border border-stroke px-3 py-2 text-sm"
            value={scheduleFreq()}
            onChange={(e) => setScheduleFreq(e.currentTarget.value)}
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
          <input
            type="time"
            class="rounded-lg border border-stroke px-3 py-2 text-sm"
            value={scheduleTime()}
            onInput={(e) => setScheduleTime(e.currentTarget.value)}
          />
        </div>
      </section>

      <Show when={views.isLoading}>
        <p class="text-sm text-text-secondary">Loading saved views…</p>
      </Show>

      <section class="rounded-xl border border-stroke bg-white p-5 shadow-sm">
        <ul class="divide-y divide-stroke/60">
          <For each={views.data ?? []}>
            {(view) => (
              <li class="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p class="text-sm font-medium text-text-primary">{view.name}</p>
                  <p class="text-xs text-text-secondary">
                    {view.report_label ?? view.report_key} · updated {view.updated_at}
                  </p>
                </div>
                <div class="flex gap-2">
                  <button
                    type="button"
                    class="rounded-lg border border-stroke px-3 py-1.5 text-xs font-medium hover:bg-surface"
                    onClick={() => void exportView(view)}
                  >
                    Export CSV
                  </button>
                  <button
                    type="button"
                    class="rounded-lg border border-stroke px-3 py-1.5 text-xs font-medium hover:bg-surface"
                    onClick={() => void scheduleView(view)}
                  >
                    Schedule email
                  </button>
                  <button
                    type="button"
                    class="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    onClick={() => void deleteView(view.id)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            )}
          </For>
        </ul>
        <Show when={!views.isLoading && (views.data?.length ?? 0) === 0}>
          <p class="text-sm text-text-secondary">No saved views yet.</p>
        </Show>
      </section>
    </div>
  );
}
