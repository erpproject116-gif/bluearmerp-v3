import { formatMoney } from "../../../shared/money";
import { PageHeader, SearchField, SimpleT2List, StatusPill } from "../../../ui";
import type { ClientHealthRow } from "../../../shared/useCrmClients";

type Props = {
  q: string;
  setQ: (v: string) => void;
  rows: ClientHealthRow[];
  loading: boolean;
};

export function CrmClientsSimpleView(props: Props) {
  return (
    <div class="content-stack">
      <PageHeader
        title="Customers"
        why="Who you sell to and how healthy each account looks."
      />
      <SimpleT2List
        rows={props.rows}
        loading={props.loading}
        getKey={(r) => r.partner_id}
        toolbar={<SearchField value={props.q} placeholder="Search company…" onInput={props.setQ} />}
        onOpen={(r) => {
          window.location.href = `/app/crm/clients/${r.partner_id}`;
        }}
        columns={[
          {
            key: "client",
            header: "Customer",
            title: (r) => r.company_name,
            subtitle: (r) => r.partner_code,
          },
          {
            key: "ar",
            header: "Owes you",
            align: "right",
            cell: (r) => formatMoney(r.open_ar_balance),
          },
          {
            key: "status",
            header: "Status",
            cell: (r) =>
              r.open_ar_balance > 0 ? (
                <StatusPill tone="open">Owes {formatMoney(r.open_ar_balance)}</StatusPill>
              ) : (
                <StatusPill tone="done">Paid up</StatusPill>
              ),
          },
        ]}
        emptyTitle="No customers yet"
        emptyBody="Add customers under Customers & vendors in Stock."
      />
    </div>
  );
}