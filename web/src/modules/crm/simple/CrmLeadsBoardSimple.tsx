import { For, Show, createMemo } from "solid-js";
import { Button, Icon, PageHeader, Skeleton, StatusPill } from "../../../ui";
import { useLeads, type Lead, type LeadStatus } from "../../../shared/useCrmLeads";
import { SimpleFirstUseEmpty } from "../../simple/SystemStates";

const BOARD: { status: LeadStatus; title: string }[] = [
  { status: "new", title: "New leads" },
  { status: "contacted", title: "Contacted" },
  { status: "qualified", title: "Qualified" },
  { status: "converted", title: "Won" },
];

const STATUS_LABEL: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  converted: "Won",
  lost: "Lost",
};

export function CrmLeadsBoardSimple(props: { onAddLead: () => void; onOpenLead: (row: Lead) => void }) {
  const list = useLeads(() => ({ page: 1, pageSize: 200, q: undefined }));
  const rows = () => list.data?.rows ?? [];

  const byStatus = createMemo(() => {
    const map = new Map<LeadStatus, Lead[]>();
    for (const col of BOARD) map.set(col.status, []);
    for (const row of rows()) {
      const bucket = map.get(row.status);
      if (bucket) bucket.push(row);
      else if (row.status === "lost") {
        /* hide lost in simple board */
      }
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
          <For each={BOARD}>{() => <Skeleton height="160px" />}</For>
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
          <For each={BOARD}>
            {(col) => (
              <section class="board-col">
                <div class="board-col-h">
                  <b>{col.title}</b>
                  <span class="badge count">{byStatus().get(col.status)?.length ?? 0}</span>
                </div>
                <For each={byStatus().get(col.status) ?? []}>
                  {(lead) => (
                    <button type="button" class="card board-card" onClick={() => props.onOpenLead(lead)}>
                      <b>{lead.lead_name}</b>
                      <div class="xs muted">
                        {lead.company_name || "No company"} ·{" "}
                        <StatusPill tone={col.status === "converted" ? "done" : "open"}>
                          {STATUS_LABEL[lead.status] ?? lead.status}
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