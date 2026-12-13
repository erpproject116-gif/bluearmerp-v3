import { PageHeader, StartTile } from "../../../ui";
import { ArApAsOfReportView } from "../reports/ArApAsOfReportView";

export function CollectionsHubSimpleView() {
  return (
    <div class="content-stack">
      <PageHeader
        title="Payments in"
        why="Collect from customers and clear what they owe on their invoices."
      />
      <div class="tiles">
        <StartTile href="/app/finance/receivables" icon="st-paid" name="New receivable payment" why="Apply to open invoices" />
        <StartTile href="/app/finance/official-receipts/new" icon="ui-document" name="Official receipt" why="Record money received" />
        <StartTile href="/app/finance/official-receipts" icon="ui-inbox" name="Receipt list" why="See posted collections" />
      </div>
      <ArApAsOfReportView
        mode="receivable"
        title="Who owes you"
        subtitle="Balances update when you post an official receipt."
      />
    </div>
  );
}