import { type JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Button, PageHeader, SearchField, SimpleT2List, StatusPill, type StatusTone } from "../../ui";
import { formatMoney } from "../../shared/money";

export type SimpleDocRow = {
  id: number;
  title: string;
  subtitle?: string;
  amount?: number | null;
  statusTone: StatusTone;
  statusLabel: string;
  href?: string;
};

export type SimpleDocumentListProps = {
  why?: JSX.Element;
  title: JSX.Element;
  primaryAction?: { label: string; href?: string; onClick?: () => void };
  rows: SimpleDocRow[];
  loading?: boolean;
  total?: number;
  q: string;
  onSearch: (v: string) => void;
  searchPlaceholder?: string;
  amountHeader?: string;
  emptyTitle?: string;
  onOpen?: (row: SimpleDocRow) => void;
};

export function SimpleDocumentList(props: SimpleDocumentListProps) {
  return (
    <div class="content-stack">
      <PageHeader
        title={props.title}
        why={props.why}
        acts={
          props.primaryAction ? (
            props.primaryAction.href ? (
              <A href={props.primaryAction.href} class="btn primary">
                {props.primaryAction.label}
              </A>
            ) : (
              <Button variant="primary" icon="act-new" onClick={() => props.primaryAction!.onClick?.()}>
                {props.primaryAction.label}
              </Button>
            )
          ) : undefined
        }
      />
      <SimpleT2List
        rows={props.rows}
        loading={props.loading}
        getKey={(r) => r.id}
        onOpen={props.onOpen}
        toolbar={
          <SearchField value={props.q} onInput={props.onSearch} placeholder={props.searchPlaceholder ?? "Search document no. or name"} />
        }
        footer={
          props.total != null ? (
            <span>
              Showing {props.rows.length} of {props.total}
            </span>
          ) : undefined
        }
        columns={[
          {
            key: "doc",
            header: "Document",
            title: (r) => r.title,
            subtitle: (r) => r.subtitle,
          },
          {
            key: "amount",
            header: props.amountHeader ?? "Amount",
            align: "right",
            cell: (r) => (r.amount != null ? formatMoney(r.amount) : "—"),
          },
          {
            key: "status",
            header: "Status",
            cell: (r) => (
              <StatusPill tone={r.statusTone}>{r.statusLabel}</StatusPill>
            ),
          },
        ]}
        emptyTitle={props.emptyTitle ?? "No documents yet"}
      />
    </div>
  );
}

export function poStatusTone(status: string): StatusTone {
  const s = status.toLowerCase();
  if (s.includes("draft")) return "draft";
  if (s.includes("cancel") || s.includes("void")) return "void";
  if (s.includes("received") || s.includes("done") || s.includes("complete")) return "done";
  if (s.includes("partial")) return "partial";
  if (s.includes("late") || s.includes("overdue")) return "late";
  return "open";
}