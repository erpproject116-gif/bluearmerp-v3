import { Show } from "solid-js";

import { DeptReportsHub } from "../../../shared/reports/DeptReportsHub";
import { KpiCard } from "../../../shared/reports/bi/KpiCard";
import { ReportHeader } from "../../../shared/reports/bi/ReportHeader";
import { simpleReportsEnabled } from "../../../shared/uiMode";

const links = [
  { label: "Fulfillment progress", href: "/app/sales-order/reports/fulfillment-progress", blurb: "Delivery and billing completion by order." },
  { label: "SO analysis", href: "/app/sales-order/reports/so-analysis", blurb: "Sales order totals and trends." },
  { label: "Shipment status", href: "/app/sales-order/reports/shipment-status", blurb: "Where deliveries stand." },
  { label: "Pending shipment", href: "/app/sales-order/reports/pending-shipment", blurb: "Orders still waiting to ship." },
  { label: "Shipping order status", href: "/app/sales-order/reports/shipping-order-status", blurb: "Shipping order progress." },
  { label: "Sales order status", href: "/app/sales-order/sales-orders?view=status", blurb: "Status board for sales orders." },
  { label: "Open orders", href: "/app/sales-order/sales-orders?view=outstanding", blurb: "Orders not yet closed." },
];

export default function SalesOrderReportsHubPage() {
  return (
    <>
      
        <Show when={simpleReportsEnabled()}>
        <div class="rpt-root mb-4">
          <ReportHeader
            title="Sales order reports"
            period="Set dates on each report"
            why="Delivery and order reports for the sales order desk."
          />
          <p class="rpt-note">{links.length} report cards are listed below.</p>
          <div class="rpt-kpi-row">
            <KpiCard label="Reports" value={String(links.length)} meaning="Cards already on this hub." />
          </div>
        </div>
        </Show>
      
    <DeptReportsHub
      simple
      title="Sales order reports"
      description="Delivery and order reports for the sales order desk. Open a card, set filters, then run the report."
      links={links}
    />
    </>
  );
}
