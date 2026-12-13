import { createMemo, createSignal, onMount } from "solid-js";
import { A, useLocation, useNavigate } from "@solidjs/router";
import { SimpleGate } from "../../../ui";
import { SimpleDocumentList } from "../../simple/SimpleDocumentList";
import { mapDeliveryReceipts } from "../../simple/simpleDocMappers";
import { SpreadsheetGrid } from "../../../shared/SpreadsheetGrid";
import { apiFetch } from "../../../shared/api";
import { useListState } from "../../../shared/useListState";
import { useToast } from "../../../shared/toast";
import {
  useDeliveryReceiptList,
  useInvalidateDeliveryReceipts,
  type DeliveryReceiptRow,
} from "../../../shared/useDeliveryReceiptList";
import { SalesOrderLayout } from "../SalesOrderLayout";
import { DeliveryReceiptModal } from "./DeliveryReceiptModal";
import { ActivityHistoryLink } from "../../../shared/ActivityHistoryLink";

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "posted", label: "Posted" },
];

function statusLabel(status: string): string {
  return STATUS_TABS.find((t) => t.value === status)?.label ?? status.replace(/_/g, " ");
}

type PageOptions = { openNewOnMount?: boolean; listHref?: string };

export function DeliveryReceiptListPageInner(props: PageOptions = {}) {
  const loc = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const invalidate = useInvalidateDeliveryReceipts();
  const listHref = () => props.listHref ?? "/app/sales-order/delivery-receipts";
  const { page, setPage, q, setQ, statusFilter, setStatusFilter, sort, order, toggleSort, pageSize, setPageSize } = useListState(
    "delivery_date",
    25,
    { defaultOrder: "desc", defaultStatus: "" },
  );
  const [selectedId, setSelectedId] = createSignal<number | null>(null);
  const [modalOpen, setModalOpen] = createSignal(false);
  const [prefilterSOId, setPrefilterSOId] = createSignal<number | null>(null);
  const [posting, setPosting] = createSignal(false);

  const list = useDeliveryReceiptList(() => ({
    page: page(),
    pageSize: pageSize(),
    sort: sort(),
    order: order(),
    q: q() || undefined,
    status: statusFilter() || undefined,
  }));

  const selectedRow = createMemo(() => list.data?.rows.find((r) => r.id === selectedId()) ?? null);

  const openNew = () => setModalOpen(true);
  const closeModal = () => {
    setModalOpen(false);
    if (loc.pathname.endsWith("/new")) navigate(listHref(), { replace: true });
  };

  onMount(() => {
    const params = new URLSearchParams(loc.search);
    const soId = Number(params.get("sales_order_id"));
    if (Number.isFinite(soId) && soId > 0) {
      setPrefilterSOId(soId);
    }
    if (props.openNewOnMount || loc.pathname.endsWith("/new")) openNew();
  });

  const postSelected = async () => {
    const row = selectedRow();
    if (!row) {
      toast.warning("Select a draft delivery receipt to post.");
      return;
    }
    if (row.status !== "draft") {
      toast.warning("Only draft delivery receipts can be posted.");
      return;
    }
    setPosting(true);
    const res = await apiFetch(`/api/v1/sales-order/delivery-receipts/${row.id}/post`, { method: "POST" });
    setPosting(false);
    if (res.success) {
      toast.success("Delivery receipt posted.");
      invalidate();
    } else {
      toast.error(res.message ?? "Failed to post delivery receipt.");
    }
  };

  const simpleRows = createMemo(() => mapDeliveryReceipts(list.data?.rows ?? []));
  const simpleView = (
    <SimpleDocumentList
      title="Delivery notes"
      why="What left the warehouse toward the customer."
      rows={simpleRows()}
      loading={list.isFetching}
      total={list.data?.total}
      q={q()}
      onSearch={(v) => {
        setQ(v);
        setPage(1);
      }}
      primaryAction={{ label: "New delivery note", onClick: openNew }}
      onOpen={(row) => {
        setSelectedId(row.id);
        openNew();
      }}
    />
  );

  const fullView = (
    <>
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="space-y-2 text-sm text-text-secondary">
          <p class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-950">
            <span class="font-medium">Delivery history.</span> Posted and draft delivery notes against sales orders.
            For new invoices use{" "}
            <A href="/app/sales/sales/new" class="font-medium text-brand-700 hover:underline">
              New Sales
            </A>
            .
          </p>
          <p>Deliver released sales order quantities to customers.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="rounded-lg border border-stroke px-4 py-2 text-sm hover:bg-slate-50 disabled:opacity-50"
            disabled={posting() || selectedRow()?.status !== "draft"}
            onClick={() => void postSelected()}
          >
            {posting() ? "Posting…" : "Post selected"}
          </button>
          <A
            href="/app/sales-order/sales-orders/release"
            class="rounded-lg border border-stroke px-4 py-2 text-sm hover:bg-slate-50"
          >
            Release sales order
          </A>
        </div>
      </div>

      <SpreadsheetGrid<DeliveryReceiptRow>
        columns={[
          { key: "date_no_display", header: "Date-no", clickable: true },
          { key: "delivery_no", header: "Delivery no.", clickable: true },
          { key: "partner_name", header: "Customer" },
          { key: "sales_order_no", header: "SO no." },
          {
            key: "status",
            header: "Status",
            sortable: false,
            render: (r) => <span class="capitalize">{statusLabel(r.status)}</span>,
          },
          {
            key: "history",
            header: "History",
            sortable: false,
            render: (r) => (
              <ActivityHistoryLink
                module="sales_order"
                targetType="dr_delivery_receipt"
                targetId={r.id}
                title={`History — ${r.delivery_no}`}
              />
            ),
          },
        ]}
        rows={list.data?.rows ?? []}
        loading={list.isFetching}
        selectedId={selectedId()}
        onSelect={setSelectedId}
        onNew={openNew}
        onEdit={() => {}}
        settingsHref="/app/sales-order/sales-orders/settings"
        codeKey="delivery_no"
        nameKey="date_no_display"
        sortKey={sort()}
        sortOrder={order()}
        onSort={toggleSort}
        page={page()}
        pageSize={pageSize()} onPageSizeChange={setPageSize}
        total={list.data?.total ?? 0}
        onPageChange={setPage}
        search={q()}
        onSearchChange={setQ}
        searchPlaceholder="Search delivery no., customer…"
        status={statusFilter()}
        onStatusChange={setStatusFilter}
        statusLabel="Status"
        statusOptions={STATUS_TABS}
        onRefresh={invalidate}
      />
    </>
  );

  return (
    <SalesOrderLayout>
      <SimpleGate fallback={fullView}>{simpleView}</SimpleGate>

      <DeliveryReceiptModal
        open={modalOpen()}
        prefilterSalesOrderId={prefilterSOId()}
        onClose={closeModal}
        onSaved={() => {
          invalidate();
          closeModal();
        }}
      />
    </SalesOrderLayout>
  );
}

export default function DeliveryReceiptListPage() {
  return <DeliveryReceiptListPageInner />;
}
