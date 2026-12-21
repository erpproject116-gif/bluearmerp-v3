import { A } from "@solidjs/router";
import {
  ActivityLog,
  Button,
  DataTable,
  DocumentChain,
  GuidedTransaction,
  Icon,
  KeyValue,
  LifecycleStatus,
  NextAction,
  PageHeader,
  PostingPreview,
  RelatedDocs,
  StatusPill,
} from "../../../ui";
import { createMemo } from "solid-js";
import { formatMoney } from "../../../shared/money";
import { useOpportunities, usePipelineStages, type Opportunity } from "../../../shared/useCrmLeads";
import { useListState } from "../../../shared/useListState";

function useOppStages() {
  const stages = usePipelineStages(() => ({ entity_kind: "opportunity" }));
  return createMemo(() =>
    (stages.data ?? []).map((s) => ({ id: s.stage_key, label: s.label })),
  );
}

function stageIndex(stage: string, stages: { id: string; label: string }[]) {
  return stages.findIndex((s) => s.id === stage);
}

export function CrmOpportunityListSimple(props: { onNew: () => void; onOpen: (row: Opportunity) => void }) {
  const { page, setPage, q, setQ, pageSize } = useListState("expected_close_date");
  const list = useOpportunities(() => ({ page: page(), pageSize: pageSize(), q: q() || undefined }));

  return (
    <div>
      <PageHeader
        why="Deals from first contact through price quote and win."
        acts={
          <Button variant="primary" onClick={props.onNew}>
            <Icon name="act-new" size={20} />
            New deal
          </Button>
        }
        title="Deals"
      />
      <div class="tbar card">
        <Icon name="act-search" size={16} />
        <input
          type="search"
          placeholder="Search deals or customers"
          value={q()}
          onInput={(e) => {
            setPage(1);
            setQ(e.currentTarget.value);
          }}
          style={{ border: "0", flex: "1", "min-width": "120px", "font-size": "13px", background: "transparent" }}
        />
      </div>
      <DataTable
        columns={[
          { key: "title", header: "Deal" },
          {
            key: "stage",
            header: "Stage",
            render: (r) => (
              <StatusPill tone={r.stage === "won" ? "done" : r.stage === "lost" ? "void" : "open"}>{r.stage}</StatusPill>
            ),
          },
          { key: "expected_value", header: "Value", render: (r) => formatMoney(r.expected_value ?? 0) },
          { key: "expected_close_date", header: "Close date" },
        ]}
        rows={list.data?.rows ?? []}
        rowKey={(r) => r.id}
        loading={list.isFetching}
        onRowClick={props.onOpen}
        emptyTitle="No deals yet"
        emptyMessage="Start from a lead or add a deal directly."
        emptyAction={
          <Button variant="primary" onClick={props.onNew}>
            <Icon name="act-new" size={20} />
            New deal
          </Button>
        }
      />
    </div>
  );
}

export function CrmOpportunityGuidedSimple(props: { row: Opportunity; onEdit: () => void }) {
  const row = () => props.row;
  const currentStage = () => row().stage;
  const stageList = useOppStages();
  const idx = () => stageIndex(currentStage(), stageList());
  const stageLabel = () => stageList().find((s) => s.id === currentStage())?.label ?? currentStage();

  return (
    <GuidedTransaction
      main={
        <>
          <PageHeader
            why="Lead to deal to price quote — know the next step."
            status={<StatusPill tone={currentStage() === "won" ? "done" : "open"}>{stageLabel()}</StatusPill>}
            title={row().title}
          />
          <LifecycleStatus
            steps={stageList().map((s, i) => ({
              id: s.id,
              label: s.label,
              state: i < idx() ? "done" : i === idx() ? "now" : "todo",
            }))}
          />
          <DocumentChain
            docs={[
              { id: "lead", title: "Lead", state: "done", href: "/app/crm/leads" },
              { id: "deal", title: "Deal", state: "now" },
              { id: "quote", title: "Price quote", state: "todo", href: "/app/crm/pipelines/quotations" },
            ]}
          />
          <NextAction
            title="Send a price quote"
            why="Do this when the customer is ready for numbers."
            primary={
              <Button variant="primary" onClick={props.onEdit}>
                <Icon name="act-edit" size={20} />
                Update deal
              </Button>
            }
            secondary={
              <A href="/app/crm/pipelines/quotations" class="btn">
                <Icon name="ui-document" size={20} />
                Open quotes
              </A>
            }
          />
        </>
      }
      rail={
        <>
          <MotionCardPad>
            <h3 class="sm">Summary</h3>
            <KeyValue
              items={[
                { label: "Expected value", value: formatMoney(row().expected_value ?? 0) },
                { label: "Close date", value: row().expected_close_date || "—" },
                { label: "Probability", value: row().probability != null ? `${row().probability}%` : "—" },
              ]}
            />
          </MotionCardPad>
          <PostingPreview lines={[{ id: "1", text: "No stock or ledger posting for a deal until you invoice." }]} />
          <RelatedDocs
            items={[
              { id: "fu", href: "/app/crm/follow-up-tasks", label: "Follow-up tasks" },
              { id: "n", href: "/app/crm/notifications", label: "Notifications" },
            ]}
          />
          <ActivityLog
            items={[{ id: "1", when: "Recent", who: "Team", what: "Deal updated", detail: "See full history in Full view." }]}
          />
        </>
      }
    />
  );
}

function MotionCardPad(props: { children: import("solid-js").JSX.Element }) {
  return <div class="card pad">{props.children}</div>;
}