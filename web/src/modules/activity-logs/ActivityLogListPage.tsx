import { createEffect, createSignal, For, Show } from "solid-js";
import { A, useSearchParams } from "@solidjs/router";
import { SpreadsheetGrid } from "../../shared/SpreadsheetGrid";
import { entityRecordHref } from "../../shared/entityRoutes";
import { useListState } from "../../shared/useListState";
import { useActivityLogList } from "../../shared/useActivityLogList";
import { ActivityLogFilterPanel, ActivityLogLayout } from "./ActivityLogLayout";
import { SimpleGate } from "../../ui";
import { GenericListSimple } from "../simple/Set2SimpleViews";

function formatTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function ActivityLogListPage() {
  const [params] = useSearchParams();
  const { page, setPage, sort, order, toggleSort, pageSize, setPageSize } = useListState("created_at", 25, {
    defaultOrder: "desc",
  });

  const [draftFilters, setDraftFilters] = createSignal({
    dateFrom: "",
    dateTo: "",
    actorUserId: "",
    actionCode: typeof params.action_code === "string" ? params.action_code : "",
    targetType: typeof params.target_type === "string" ? params.target_type : "",
    targetId: typeof params.target_id === "string" ? params.target_id : "",
    module: typeof params.module === "string" ? params.module : "",
    referenceNo: typeof params.reference_no === "string" ? params.reference_no : "",
  });
  const [submittedFilters, setSubmittedFilters] = createSignal({ ...draftFilters() });
  const [selectedId, setSelectedId] = createSignal<number | null>(null);
  const [expandedId, setExpandedId] = createSignal<number | null>(null);

  createEffect(() => {
    const moduleParam = typeof params.module === "string" ? params.module : "";
    const actionCodeParam = typeof params.action_code === "string" ? params.action_code : "";
    const targetTypeParam = typeof params.target_type === "string" ? params.target_type : "";
    const targetIdParam = typeof params.target_id === "string" ? params.target_id : "";
    const refParam = typeof params.reference_no === "string" ? params.reference_no : "";
    if (
      moduleParam !== draftFilters().module ||
      actionCodeParam !== draftFilters().actionCode ||
      targetTypeParam !== draftFilters().targetType ||
      targetIdParam !== draftFilters().targetId ||
      refParam !== draftFilters().referenceNo
    ) {
      const next = {
        ...draftFilters(),
        module: moduleParam,
        actionCode: actionCodeParam,
        targetType: targetTypeParam,
        targetId: targetIdParam,
        referenceNo: refParam,
      };
      setDraftFilters(next);
      setSubmittedFilters(next);
    }
  });

  const list = useActivityLogList(() => {
    const f = submittedFilters();
    return {
      page: page(),
      pageSize: pageSize(),
      sort: sort(),
      order: order(),
      dateFrom: f.dateFrom || undefined,
      dateTo: f.dateTo || undefined,
      actorUserId: f.actorUserId || undefined,
      actionCode: f.actionCode || undefined,
      targetType: f.targetType || undefined,
      targetId: f.targetId || undefined,
      module: f.module || undefined,
      referenceNo: f.referenceNo || undefined,
    };
  });

  const search = () => {
    setSubmittedFilters({ ...draftFilters() });
    setPage(1);
  };

  const reset = () => {
    const moduleParam = typeof params.module === "string" ? params.module : "";
    const actionCodeParam = typeof params.action_code === "string" ? params.action_code : "";
    const cleared = {
      dateFrom: "",
      dateTo: "",
      actorUserId: "",
      actionCode: actionCodeParam,
      targetType: typeof params.target_type === "string" ? params.target_type : "",
      targetId: typeof params.target_id === "string" ? params.target_id : "",
      module: moduleParam,
      referenceNo: typeof params.reference_no === "string" ? params.reference_no : "",
    };
    setDraftFilters(cleared);
    setSubmittedFilters(cleared);
    setPage(1);
  };

  const full = (
    <div class="flex min-h-0 flex-1 flex-col gap-4 p-5">
        <ActivityLogFilterPanel
          draftFilters={draftFilters}
          setDraftFilters={setDraftFilters}
          onSearch={search}
          onReset={reset}
          showReferenceNo
        />

        <Show when={list.error}>
          <p class="text-sm text-red-600">{(list.error as Error).message}</p>
        </Show>

        <SpreadsheetGrid
          columns={[
            {
              key: "created_at",
              header: "When",
              sortable: true,
              render: (row) => <span class="whitespace-nowrap">{formatTimestamp(row.created_at)}</span>,
            },
            {
              key: "actor_name",
              header: "Actor",
              sortable: true,
              render: (row) => <span>{row.actor_name ?? (row.actor_user_id ? `#${row.actor_user_id}` : "—")}</span>,
            },
            {
              key: "summary",
              header: "What happened",
              render: (row) => (
                <button
                  type="button"
                  class="text-left text-sm text-text-primary hover:text-brand-600"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandedId((id) => (id === row.id ? null : row.id));
                  }}
                >
                  {row.summary || row.action_code}
                </button>
              ),
            },
            {
              key: "reference_no",
              header: "Reference",
              render: (row) => {
                const href =
                  row.target_type && row.target_id
                    ? entityRecordHref(row.target_type, row.target_id)
                    : null;
                return (
                  <span class="text-sm text-text-secondary">
                    {row.reference_no ? (
                      <>
                        <span>{row.reference_label ?? ""} </span>
                        {href ? (
                          <A href={href} class="font-medium text-brand-600 hover:underline">
                            {row.reference_no}
                          </A>
                        ) : (
                          <span class="font-medium">{row.reference_no}</span>
                        )}
                      </>
                    ) : (
                      "—"
                    )}
                  </span>
                );
              },
            },
          ]}
          rows={list.data?.rows ?? []}
          loading={list.isFetching}
          selectedId={selectedId()}
          onSelect={setSelectedId}
          onEdit={() => {}}
          onNew={() => {}}
          codeKey="action_code"
          nameKey="summary"
          sortKey={sort()}
          sortOrder={order()}
          onSort={toggleSort}
          page={page()}
          pageSize={pageSize()} onPageSizeChange={setPageSize}
          total={list.data?.total ?? 0}
          onPageChange={setPage}
          onRefresh={() => void list.refetch()}
        />

        <Show when={expandedId()}>
          {(id) => {
            const row = () => list.data?.rows.find((r) => r.id === id());
            return (
              <Show when={row()}>
                {(r) => (
                  <section class="rounded-xl border border-stroke bg-white p-4 text-sm shadow-sm">
                    <p class="font-medium text-text-primary">{r().summary}</p>
                    <Show when={(r().details?.length ?? 0) > 0}>
                      <ul class="mt-2 list-disc space-y-1 pl-5 text-text-secondary">
                        <For each={r().details ?? []}>{(d) => <li>{d}</li>}</For>
                      </ul>
                    </Show>
                  </section>
                )}
              </Show>
            );
          }}
        </Show>
      </div>
  );

  return (
    <ActivityLogLayout>
      <SimpleGate fallback={full}>
        <GenericListSimple
          title="Activity log"
          why="See who changed records and when."
          addLabel="Filter in full view"
          columns={[
            { key: "when", header: "When" },
            { key: "actor_name", header: "Who" },
            { key: "summary", header: "What happened" },
          ]}
          rows={(list.data?.rows ?? []).map((r) => ({
            ...r,
            when: formatTimestamp(r.created_at),
          }))}
          loading={list.isFetching}
          rowKey={(r) => String(r.id)}
        />
      </SimpleGate>
    </ActivityLogLayout>
  );
}
