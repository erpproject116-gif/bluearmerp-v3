import { createMemo, Show } from "solid-js";
import {
  Button,
  FilterChip,
  PageHeader,
  SearchField,
  SimpleT2List,
  StatusPill,
} from "../../../ui";
import { formatMoney } from "../../../shared/money";
import { useCrmClientsHealth } from "../../../shared/useCrmClients";
import type { Partner } from "../PartnersPage";

type Props = {
  kindFilter: string;
  pageTitle: string;
  q: string;
  setQ: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  rows: Partner[];
  loading: boolean;
  total: number;
  page: number;
  pageSize: number;
  onOpen: (row: Partner) => void;
  onNew: () => void;
};

export function PartnersSimpleView(props: Props) {
  const crm = useCrmClientsHealth(() => ({
    page: 1,
    pageSize: 500,
    q: props.q || undefined,
  }));

  const arByPartner = createMemo(() => {
    const map = new Map<number, number>();
    for (const row of crm.data?.rows ?? []) {
      map.set(row.partner_id, row.open_ar_balance);
    }
    return map;
  });

  const why = () =>
    props.kindFilter === "vendor"
      ? "Suppliers you buy from and what you still owe them."
      : "The stores and people you sell to, and how much each one owes you.";

  const newLabel = () =>
    props.kindFilter === "vendor" ? "Add supplier" : props.kindFilter === "customer" ? "Add customer" : "Add customer or vendor";

  const partnerStatus = (row: Partner) => {
    if (row.status !== "active") {
      return <StatusPill tone="void">{row.status}</StatusPill>;
    }
    if (row.credit_limit_on_hold) {
      return <StatusPill tone="late">On credit hold</StatusPill>;
    }
    if (props.kindFilter !== "vendor") {
      const ar = arByPartner().get(row.id);
      if (ar != null && ar > 0) {
        return <StatusPill tone="open">Owes {formatMoney(ar)}</StatusPill>;
      }
      return <StatusPill tone="done">Paid up</StatusPill>;
    }
    return <StatusPill tone="done">Active</StatusPill>;
  };

  return (
    <div class="content-stack">
      <PageHeader
        why={why()}
        title={props.pageTitle}
        acts={
          <Button variant="primary" icon="act-new" onClick={() => props.onNew()}>
            {newLabel()}
          </Button>
        }
      />
      <SimpleT2List
        rows={props.rows}
        loading={props.loading || (props.kindFilter !== "vendor" && crm.isFetching)}
        getKey={(r) => r.id}
        onOpen={props.onOpen}
        toolbar={
          <>
            <SearchField
              value={props.q}
              placeholder="Search name, code or mobile"
              onInput={(v) => props.setQ(v)}
            />
            <Show when={props.kindFilter !== "vendor"}>
              <FilterChip
                label="Owes money"
                active={props.statusFilter === "active"}
                onClick={() => props.setStatusFilter(props.statusFilter ? "" : "active")}
                onClear={() => props.setStatusFilter("")}
              />
            </Show>
          </>
        }
        footer={
          <span>
            Showing {props.rows.length} of {props.total}{" "}
            {props.kindFilter === "vendor" ? "suppliers" : "customers"}
          </span>
        }
        columns={[
          {
            key: "name",
            header: props.kindFilter === "vendor" ? "Supplier" : "Customer",
            title: (r) => r.company_name,
            subtitle: (r) => `${r.partner_code}${r.mobile ? ` · ${r.mobile}` : ""}`,
          },
          {
            key: "balance",
            header: props.kindFilter === "vendor" ? "Credit limit" : "Owes you",
            align: "right",
            cell: (r) => {
              if (props.kindFilter === "vendor") {
                return r.credit_limit != null ? formatMoney(Number(r.credit_limit)) : "—";
              }
              const ar = arByPartner().get(r.id);
              return formatMoney(ar ?? 0);
            },
          },
          {
            key: "status",
            header: "Status",
            cell: (r) => partnerStatus(r),
          },
        ]}
        emptyTitle={props.kindFilter === "vendor" ? "No suppliers yet" : "No customers yet"}
        emptyBody="Add one when you start selling or buying on credit."
        emptyAction={
          <Button variant="primary" icon="act-new" onClick={() => props.onNew()}>
            {newLabel()}
          </Button>
        }
      />
    </div>
  );
}