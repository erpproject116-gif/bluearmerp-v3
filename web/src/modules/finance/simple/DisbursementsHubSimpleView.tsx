import { PageHeader, StartTile } from "../../../ui";
import { ArApAsOfReportView } from "../reports/ArApAsOfReportView";

export function DisbursementsHubSimpleView() {
  return (
    <div class="content-stack">
      <PageHeader
        title="Payments out"
        why="Pay suppliers and record cheques, transfers, and withholding tax."
      />
      <div class="tiles">
        <StartTile href="/app/finance/payables" icon="st-paid" name="Pay supplier" why="Apply to open bills" />
        <StartTile href="/app/finance/payment-vouchers/new" icon="ui-document" name="Payment voucher" why="Post payment out" />
        <StartTile href="/app/finance/payment-vouchers" icon="ui-inbox" name="Payment list" why="Posted disbursements" />
      </div>
      <ArApAsOfReportView
        mode="payable"
        title="What you owe suppliers"
        subtitle="Balances drop after you post a payment voucher."
      />
    </div>
  );
}