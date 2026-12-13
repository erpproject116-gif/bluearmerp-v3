import { createMemo, createSignal, onMount, Show } from "solid-js";
import { SimpleGate } from "../../../ui";
import { SimpleDocumentList } from "../../simple/SimpleDocumentList";
import { mapPaymentVouchers } from "../../simple/simpleDocMappers";
import { formatPeso } from "../../../shared/money";
import { useLocation, useNavigate } from "@solidjs/router";
import { SpreadsheetGrid } from "../../../shared/SpreadsheetGrid";
import { FINANCE_SETTINGS_HREF } from "../../../shared/entityTypes";
import { useListState } from "../../../shared/useListState";
import {
  useInvalidatePaymentVouchers,
  usePaymentVoucherList,
  type PaymentVoucherRow,
} from "../../../shared/usePaymentVoucherList";
import { FinanceLayout } from "../FinanceLayout";
import { PaymentVoucherModal } from "./PaymentVoucherModal";
import { ActivityHistoryLink } from "../../../shared/ActivityHistoryLink";



function paymentLabel(m: string) {
  if (m === "cash") return "Cash";
  if (m === "check") return "Check";
  if (m === "bank_transfer") return "Bank Transfer";
  return m;
}

type PageOptions = { openNewOnMount?: boolean };

export function PaymentVoucherListPageInner(props: PageOptions = {}) {
  const loc = useLocation();
  const navigate = useNavigate();
  const invalidate = useInvalidatePaymentVouchers();
  const { page, setPage, q, setQ, sort, order, toggleSort, pageSize, setPageSize } = useListState("payment_date", 25, {
    defaultOrder: "desc",
  });
  const [selectedId, setSelectedId] = createSignal<number | null>(null);
  const [modalOpen, setModalOpen] = createSignal(false);

  const list = usePaymentVoucherList(() => ({
    page: page(),
    pageSize: pageSize(),
    sort: sort(),
    order: order(),
    q: q() || undefined,
  }));

  const openNew = () => setModalOpen(true);

  const closeModal = () => {
    setModalOpen(false);
    if (loc.pathname.endsWith("/new")) navigate("/app/finance/payment-vouchers", { replace: true });
  };

  onMount(() => {
    if (props.openNewOnMount || loc.pathname.endsWith("/new")) openNew();
  });

  const simpleRows = createMemo(() =>
    mapPaymentVouchers(
      (list.data?.rows ?? []).map((r) => ({
        id: r.id,
        payment_voucher_no: r.payment_no,
        partner_name: r.vendor_name,
        total_amount: r.amount_total,
        status: "posted",
      })),
    ),
  );
  const simpleView = (
    <SimpleDocumentList
      title="Payments out"
      why="Pay suppliers and record bank outflows."
      rows={simpleRows()}
      loading={list.isFetching}
      total={list.data?.total}
      q={q()}
      onSearch={setQ}
      primaryAction={{ label: "New payment voucher", onClick: openNew }}
    />
  );

  return (
    <FinanceLayout>
      <SimpleGate
        fallback={
          <>
      <Show when={selectedId()}>
        <div class="mb-3 flex justify-end">
          <a
            href={`/app/finance/payment-vouchers/${selectedId()}/2307`}
            target="_blank"
            rel="noopener noreferrer"
            class="rounded-lg border border-stroke bg-white px-3 py-1.5 text-sm font-medium text-brand-600 hover:bg-brand-50"
          >
            Print BIR 2307
          </a>
        </div>
      </Show>
      <SpreadsheetGrid<PaymentVoucherRow>
        columns={[
          { key: "date_no_display", header: "Date-no", clickable: true },
          { key: "payment_no", header: "Payment No.", clickable: true },
          { key: "vendor_name", header: "Vendor" },
          { key: "payment_method", header: "Method", render: (r) => paymentLabel(r.payment_method) },
          { key: "reference_no", header: "Reference", render: (r) => r.reference_no ?? "" },
          { key: "amount_total", header: "Amount", render: (r) => formatPeso(r.amount_total) },
          {
            key: "history",
            header: "History",
            sortable: false,
            render: (r) => (
              <ActivityHistoryLink
                module="finance"
                targetType="fin_payment_voucher"
                targetId={r.id}
                title={`History — ${r.payment_no}`}
              />
            ),
          },
        ]}
        rows={list.data?.rows ?? []}
        loading={list.isFetching}
        selectedId={selectedId()}
        onSelect={setSelectedId}
        onEdit={() => {}}
        onNew={openNew}
        newLabel="New payment voucher"
        codeKey="payment_no"
        nameKey="date_no_display"
        sortKey={sort()}
        sortOrder={order()}
        onSort={toggleSort}
        total={list.data?.total ?? 0}
        page={page()}
        pageSize={pageSize()} onPageSizeChange={setPageSize}
        onPageChange={setPage}
        search={q()}
        onSearchChange={setQ}
        onRefresh={invalidate}
        settingsHref={FINANCE_SETTINGS_HREF.officialReceipt}
      />
          </>
        }
      >
        {simpleView}
      </SimpleGate>
      <PaymentVoucherModal open={modalOpen()} onClose={closeModal} onSaved={() => { invalidate(); closeModal(); }} />
    </FinanceLayout>
  );
}

export default function PaymentVoucherListPage() {
  return <PaymentVoucherListPageInner />;
}
