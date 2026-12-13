import { Button, DataTable, Icon, PageHeader, StatusPill } from "../../../ui";
import { useFollowUpTasks } from "../../../shared/useFollowUpTasks";
import { useListState } from "../../../shared/useListState";

export function CrmFollowUpSimple(props: { onNew: () => void; onOpen: (id: number) => void }) {
  const { page, q, pageSize } = useListState("due_date");
  const list = useFollowUpTasks(() => ({ page: page(), pageSize: pageSize(), q: q() || undefined }));

  return (
    <div>
      <PageHeader
        why="Calls, visits and reminders tied to leads and customers."
        acts={
          <Button variant="primary" onClick={props.onNew}>
            <Icon name="act-new" size={20} />
            New task
          </Button>
        }
        title="Follow-ups"
      />
      <DataTable
        columns={[
          { key: "title", header: "Task" },
          { key: "due_date", header: "Due" },
          {
            key: "stage",
            header: "Stage",
            render: (r) => (
              <StatusPill tone={r.stage === "overdue" ? "late" : "open"}>{r.stage?.replace(/_/g, " ") ?? "—"}</StatusPill>
            ),
          },
          { key: "customer_name", header: "Customer" },
        ]}
        rows={list.data?.rows ?? []}
        rowKey={(r) => r.id}
        loading={list.isFetching}
        onRowClick={(r) => props.onOpen(r.id)}
        emptyTitle="No follow-ups yet"
        emptyMessage="Add a reminder when you promise to call or visit."
        emptyAction={
          <Button variant="primary" onClick={props.onNew}>
            <Icon name="act-new" size={20} />
            New task
          </Button>
        }
      />
    </div>
  );
}