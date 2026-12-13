import { SimpleGate } from "../../../ui";
import { QuotationListPageInner } from "./QuotationListPage";

export default function QuotationNewPage() {
  return (
    <SimpleGate fallback={<QuotationListPageInner openNewOnMount />}>
      <QuotationListPageInner openNewOnMount />
    </SimpleGate>
  );
}
