import { SimpleGate } from "../../../ui";
import { SalesOrderListPageInner } from "./SalesOrderListPage";

export default function SalesOrderNewPage() {
  return (
    <SimpleGate fallback={<SalesOrderListPageInner openNewOnMount />}>
      <SalesOrderListPageInner openNewOnMount />
    </SimpleGate>
  );
}
