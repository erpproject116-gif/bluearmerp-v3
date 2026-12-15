import { For, Show, createMemo } from "solid-js";
import { Button, Icon, PageHeader, Skeleton, StatusPill } from "../../../ui";
import { useLeads, usePipelineStages, type Lead, type LeadStatus } from "../../../shared/useCrmLeads";
import { SimpleFirstUseEmpty } from "../../simple/SystemStates";

export function CrmLeadsBoardSimple(props: { onAddLead: () => void; onOpenLead: (row: Lead) => void }) {
  const list = useLeads(() => ({ page: 1, pageSize: 200, q: undefined }));
  const stages = usePipelineStages(() => ({ entity_kind: "lead" }));
  const rows = () => list.data?.rows ?? [];

  const boardCols = createMemo(() =>
    (stages.data ?? [])
      .filter((s) => !s.is_lost)
      .map((s) => ({ status: s.stage_key as LeadStatus, title: s.label })),
  );

  const labelFor = (key: string) => stages.data?.find((s) => s.stage_key === key)?.label ?? key;

  const byStatus = createMemo(() => {
    const map = new Map<LeadStatus, Lead[]>();
    for (const col of boardCols()) map.set(col.status, []);
    for (const row of rows()) {
      const bucket = map.get(row.status);
      if (bucket) bucket.push(row);
    }
    return map;
  });

  const firstUse = () => !list.isFetching && rows().length === 0;

  return (
    <div>
      <PageHeader
        why="Stores and buyers you are working on, grouped by stage."
        acts={
          <Button variant="primary" onClick={props.onAddLead}>
            <Icon name="act-new" size={20} />
            Add lead
          </Button>
        }
        title="Leads board"
      />
      <Show when={list.isFetching}>
        <div class="board">
          <For each={boardCols()}>{() => <Skeleton height="160px" />}</For>
        </div>
      </Show>
      <Show when={firstUse()}>
        <SimpleFirstUseEmpty
          title="No leads yet"
          message="Add your first lead to start tracking calls and quotes."
          actionLabel="Add lead"
          onAction={props.onAddLead}
        />
      </Show>
      <Show when={!list.isFetching && rows().length > 0}>
        <div class="board">
          <For each={boardCols()}>
            {(col) => (
              <section class="board-col">
                <div class="board-col-h">
                  <b>{col.title}</b>
                  <span class="badge count">{byStatus().get(col.status)?.length ?? 0}</span>
                </div>
                <For each={byStatus().get(col.status) ?? []}>
                  {(lead) => (
                    <button // ui-rules-ignore
                      type="button"
                      class="card board-card"
                      onClick={() => props.onOpenLead(lead)}
                    >
                      <b>{lead.lead_name}</b>
                      <div class="xs muted">
                        {lead.company_name || "No company"} ·{" "}
                        <StatusPill tone={col.status === "converted" ? "done" : "open"}>
                          {labelFor(lead.status)}
                        </StatusPill>
                      </div>
                      <div class="xs" style={{ "margin-top": "8px", display: "flex", "justify-content": "space-between" }}>
                        <span>{lead.pic_name || "Unassigned"}</span>
                      </div>
                    </button>
                  )}
                </For>
              </section>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
