import { QueryClientProvider } from "@tanstack/solid-query";
import { Route, Router, type RouteSectionProps, Navigate, useLocation, useParams } from "@solidjs/router";
import { lazy, Show, Suspense } from "solid-js";
const AppShell = lazy(() => import("./shell/AppShell").then((m) => ({ default: m.AppShell })));
const ApplicantDetailPage = lazy(() => import("./modules/hr/ApplicantDetailPage"));
import { AuthProvider, useAuth } from "./shared/auth-context";
import { ToastProvider } from "./shared/toast";
import { InlineGuidesProvider } from "./shared/inlineGuides";
import { AuthEntryRedirect } from "./shared/AuthRedirect";
import { ProtectedRoute } from "./shared/ProtectedRoute";
import { PageLoader } from "./shared/PageLoader";
import { UsageTracker } from "./shared/UsageTracker";
import SignInPage from "./modules/auth/SignInPage";
const SignUpPage = lazy(() => import("./modules/auth/SignUpPage"));
const ForgotPasswordPage = lazy(() => import("./modules/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./modules/auth/ResetPasswordPage"));
const DemoSignupPage = lazy(() => import("./modules/auth/DemoSignupPage"));
const GuestDemoPreparingPage = lazy(() => import("./modules/auth/GuestDemoPreparingPage"));
const WelcomePage = lazy(() => import("./modules/auth/WelcomePage"));
const TrialWelcomePage = lazy(() => import("./modules/auth/TrialWelcomePage"));
const PendingApprovalPage = lazy(() => import("./modules/auth/PendingApprovalPage"));
const AuthCallbackPage = lazy(() => import("./modules/auth/AuthCallbackPage"));
const ReleasePrintPage = lazy(() => import("./modules/services/ReleasePrintPage"));
const ServiceRequestsPage = lazy(() => import("./modules/services/pages").then((m) => ({ default: m.ServiceRequestsPage })));
const ServiceRequestSettingsPage = lazy(() => import("./modules/services/pages").then((m) => ({ default: m.ServiceRequestSettingsPage })));
const ServiceJobsPage = lazy(() => import("./modules/services/pages").then((m) => ({ default: m.ServiceJobsPage })));
const ServiceJobSettingsPage = lazy(() => import("./modules/services/pages").then((m) => ({ default: m.ServiceJobSettingsPage })));
const CustomerEquipmentPage = lazy(() => import("./modules/services/pages").then((m) => ({ default: m.CustomerEquipmentPage })));
const ServiceEquipmentSettingsPage = lazy(() => import("./modules/services/pages").then((m) => ({ default: m.ServiceEquipmentSettingsPage })));
const TechnicianSchedulePage = lazy(() => import("./modules/services/pages").then((m) => ({ default: m.TechnicianSchedulePage })));
const ServiceReleasePage = lazy(() => import("./modules/services/pages").then((m) => ({ default: m.ServiceReleasePage })));
const ServiceSlipSettingsPage = lazy(() => import("./modules/services/pages").then((m) => ({ default: m.ServiceSlipSettingsPage })));
const ServiceHistoryPage = lazy(() => import("./modules/services/pages").then((m) => ({ default: m.ServiceHistoryPage })));
const ServiceReportsPage = lazy(() => import("./modules/services/pages").then((m) => ({ default: m.ServiceReportsPage })));
const ServiceSettingsPage = lazy(() => import("./modules/services/pages").then((m) => ({ default: m.ServiceSettingsPage })));
import {
  RepairOrderReceiptPrintPage,
  RepairOrderWarrantyPrintPage,
  SalesInvoicePrintPage,
  PurchaseInvoicePrintPage,
  PartnersPage,
  LocationsPage,
  UnitsPage,
  ProjectsPage,
  DepartmentsPage,
  ItemsPage,
  ItemCategoriesPage,
  PartnersSettingsPage,
  LocationsSettingsPage,
  ProjectsSettingsPage,
  DepartmentsSettingsPage,
  ItemsSettingsPage,
  RepairOrderListPage,
  RepairOrderNewPage,
  RepairOrderStatusPage,
  RepairOrderSettingsPage,
  RegisterRepairListPage,
  RegisterRepairNewPage,
  RegisterRepairStatusPage,
  RegisterRepairConsumptionPage,
  StockMovementsPage,
  StockMovementSettingsPage,
  StockAdjustmentsPage,
  StockAdjustmentSettingsPage,
  StockEntriesPage,
  StockEntrySettingsPage,
  StockReconciliationPage,
  PriceListsPage,
  StockWorkspacePage,
  ProductBundlesPage,
  SerialRegistryListPage,
  SerialAdjustmentPage,
  LotAdjustmentPage,
  LotBatchesListPage,
  SerialMovementsListPage,
  SerialTracePage,
  SerialReceivePage,
  ReceiveStationPage,
  PackStationPage,
  SerialLotSettingsPage,
  SerialStatusReportPage,
  SerialBookReportPage,
  LotBookReportPage,
  SerialBalanceReportPage,
  SerialReconciliationReportPage,
  RepairOrderStatusPrintPage,
  TaxTypeListPage,
  TaxTypeSettingsPage,
  CurrencyListPage,
  CurrencySettingsPage,
  QuotationHubPage,
  QuotationNewPage,
  QuotationSettingsPage,
  QuotationPrintPage,
  QuotationStatusPrintPage,
  SalesOrderHubPage,
  SalesOrderNewPage,
  SalesOrderSettingsPage,
  ReleaseSalesOrderPage,
  DeliveryReceiptListPage,
  DeliveryReceiptNewPage,
  SalesOrderPrintPage,
  SalesOrderStatusPrintPage,
  PurchaseRequestListPage,
  PurchaseRequestNewPage,
  PurchaseRequestSettingsPage,
  PurchaseOrderSettingsPage,
  RfqSettingsPage,
  GoodsReceiptSettingsPage,
  SupplierInvoiceSettingsPage,
  PurchaseRequestStatusPage,
  PurchaseRequestPrintPage,
  PurchaseRequestStatusPrintPage,
  PurchaseOrderPrintPage,
  RfqPrintPage,
  SupplierQuotationPrintPage,
  SupplierInvoiceDocPrintPage,
  PurchaseOrderHubPage,
  PurchaseReturnsPage,
  RfqListPage,
  RfqDetailPage,
  SalesHubPage,
  SalesCategoriesPage,
  SalesNewPage,
  SalesSettingsPage,
  PreInvoicingStatusPage,
  ChangeSalesPriceBatchPage,
  SalesReturnsPage,
  PackingSlipPrintPage,
  Bir2307PrintPage,
  JournalEntriesPage,
  OfficialReceiptListPage,
  OfficialReceiptNewPage,
  OfficialReceiptSettingsPage,
  ArByCustomerPage,
  ApByVendorPage,
  CustomerVendorBookArPage,
  CustomerVendorBookApPage,
  SupplierPaymentStatusPage,
  ReceiptStatusPage,
  OfficialReceiptStatusPage,
  SupplierInvoiceNewPage,
  PaymentVoucherListPage,
  PaymentVoucherNewPage,
  SalesOfficialReceiptStatusPage,
  SalesSiReceiptStatusPage,
  SalesArByCustomerPage,
  CustomerCreditBalancePage,
  CreditNotesPage,
  CreditNotePrintPage,
  RetainerInvoicesPage,
  RecurringInvoicesPage,
  SalesDiscountStatusPage,
  SalesDiscountStatusPrintPage,
  SalesPrintSlipsLauncherPage,
  SalesSlipsPrintPage,
  CollectiveInvoiceListPage,
  CollectiveInvoiceStatusPage,
  CollectiveInvoiceSlipPrintPage,
  CollectiveInvoicePrintPage,
  CollectiveInvoiceStatusPrintPage,
  UsersPage,
  RolesPage,
  UserPermissionsPage,
  ProcessPoliciesPage,
  ModuleSetupHubPage,
  MappingCenterPage,
  MigrationCenterPage,
  OutboundWebhookPage,
  ModuleFeaturesPage,
  DemoDataPage,
  BookingsPage,
  BookingCalendarPage,
  HelpFeedbackPage,
  CopilotWorkspacePage,
  ActivityLogListPage,
  ChangeLogListPage,
  CrmDashboardPage,
  CrmLeadsDashboardPage,
  CrmClientsPage,
  CrmClientDetailPage,
  CrmNotificationsPage,
  FollowUpTasksPage,
  QuotationPipelinePage,
  CustomerWarrantyPage,
  AlertRulesSettingsPage,
  CrmWorkflowsPage,
  CustomerQuotationsReportPage,
  ItemDemandReportPage,
  ConversionFunnelReportPage,
  BrandingSettingsPage,
  BillingPage,
  SampleDataSettingsPage,
  OnboardingPage,
  SetupWizardPage,
  PlatformCustomersPage,
  PlatformCustomerDetailPage,
  PlatformPlansPage,
  PlatformPlanEditPage,
  PlatformCommandPage,
  PlatformCommandLayout,
  PlatformTicketsCommandPage,
  PlatformTicketDetailCommandPage,
  PlatformOnboardingCommandPage,
  PlatformFollowUpsCommandPage,
  PlatformHistoryCommandPage,
  PlatformChangeLogsCommandPage,
  PlatformAccessCommandPage,
  PlatformAnalyticsCommandPage,
  PlatformCustomerAnalyticsCommandPage,
  PlatformDay1PaymentsPage,
  ThankYouActivatedPage,
  LowStockReportPage,
  ExpiredQuotationsReportPage,
  LeadsPage,
  OpportunitiesPage,
  TicketsPage,
  TicketDetailPage,
  SentDocumentsPage,
  CommsInboxPage,
  CommsSettingsPage,
  TeamChatPage,
  OperationsHubPage,
  OperationsPacksPage,
  OperationsWorkItemSettingsPage,
  OperationsCalendarPage,
  OperationsTimelinePage,
  OperationsDashboardPage,
  OperationsTasksDashboardPage,
  OperationsAutomationPage,
  SopLibraryPage,
  SopDashboardPage,
  SopDocumentPage,
  CmsPagesPage,
  CmsPagesSettingsPage,
  CmsPageEditorPage,
  CmsPageReaderPage,
  CmsLegacyArticleRedirect,
  CmsArticlesHubPage,
  CmsMediaPage,
  CmsRedirectsPage,
  OkrListPage,
  OkrDashboardPage,
  PosPage,
  PosSettingsPage,
  HrEmployeesPage,
  HrEmployeesSettingsPage,
  PayrollRunsPage,
  RemittancesPage,
  AttendanceOverviewPage,
  AttendanceSetupPage,
  AttendanceEntryPage,
  AttendanceEmployeeDtrPage,
  LeavePage,
  CompanyRecordsPage,
  AbsenteeismPage,
  DisciplinePage,
  ApplicantsPage,
  ClientsPage,
  DeploymentsPage,
  WorkforcePage,
  HrContractsPage,
  ManpowerRequestsPage,
  ClientDtrPage,
  ClientBillingPage,
  ClientTimeInboxPage,
  PortalAccessPage,
  OffboardingPage,
  CompliancePage,
  GovernmentReportsPage,
  ApplicantsSettingsPage,
  WorkplaceProblemsPage,
  RequestsPage,
  HrOverviewPage,
  HrRoadmapPage,
  HrReportsPage,
  HireOnboardingPage,
  PerformancePage,
  LearningPage,
  PayItemsPage,
  SpecialRunsPage,
  EssSelfServicePage,
  PayslipPrintPage,
  PayslipSharedPage,
  FixedAssetsPage,
  JobCostingPage,
  BomsPage,
  WorkOrdersPage,
  ProductionReportsPage,
  ProductionIssueStationPage,
  ProductionReceiveStationPage,
  ProductionWeighPartsPage,
  NcrsPage,
  CapaPage,
  QcRequestsPage,
  CommissionRulesPage,
  SOAnalysisReportPage,
  FulfillmentProgressReportPage,
  ShipmentStatusPage,
  PendingShipmentPage,
  ShippingOrderStatusPage,
  POAnalysisReportPage,
  ItemsToReceiveReportPage,
  StockBalanceReportPage,
  StockLedgerReportPage,
  StockAgeingReportPage,
  OnHandReportPage,
  InventoryStatusReportPage,
  InvBookReportPage,
  TrialBalanceReportPage,
  GeneralLedgerReportPage,
  ProfitAndLossReportPage,
  FinancialInsightsPage,
  BalanceSheetReportPage,
  CashFlowStatementPage,
  CashBookReportPage,
  CustomerVendorBookIIPage,
  ArAgingDetailsPage,
  ApAgingDetailsPage,
  ArAgingReportPage,
  ApAgingReportPage,
  ArApStatusReportPage,
  AcctInventoryReconciliationPage,
  PaymentEntriesPage,
  ChartOfAccountsPage,
  BankReconciliationPage,
  BankingPage,
  BankingAccountPage,
  FiscalYearsPage,
  BuyingWorkspacePage,
  QuotationOverviewPage,
  SalesOrderOverviewPage,
  RfqOverviewPage,
  PurchaseRequestOverviewPage,
  PurchaseOrderOverviewPage,
  ExpenseOverviewPage,
  PurchaseReceiveHubPage,
  PurchaseStatusPage,
  PurchasePreInvoicingPage,
  PayableStatusReportPage,
  ReceivableStatusReportPage,
  CollectionsHubPage,
  ReceivablesPaymentPage,
  PayablesPaymentPage,
  BookkeepingHubPage,
  DisbursementsHubPage,
  ExpensesPage,
  RecurringExpensesPage,
  VendorCreditsPage,
  VendorCreditSettingsPage,
  VendorCreditPrintPage,
  SellingWorkspacePage,
  SellingReportsPage,
  BuyingReportsHubPage,
  SalesOrderReportsHubPage,
  FinanceReportsHubPage,
  FinanceWorkspacePage,
  PortalLoginPage,
  PortalDashboardPage,
  ClientPortalApp,
  CareersBoardPage,
  ApplyPage,
  ReportsIndexPage,
  SavedViewsPage,
  DashboardPage,
  ApprovalsQueuePage,
  SiteMapPage,
  DocumentationPage,
  WhatsNewPage,
  BudgetListPage,
  BudgetDetailPage,
  BudgetVsActualReportPage,
  IngestionRulesPage,
  DataCenterInboxPage,
  ScheduledReceiptsPage,
  ShippingOrdersPage,
  ShippingRulesPage,
  DeliveryTripsPage,
  WithholdingCodesPage,
  TaxpayerProfilePage,
  DocumentSeriesPage,
  StatutoryHubPage,
  Bir2307CertificatesPage,
  Statutory1601EQPage,
  CompensationWHTPage,
  BooksOfAccountsPage,
  StatutoryAttachmentsPage,
  YearEndClosePage,
  Statutory2550Page,
  VatSalesRegisterPage,
  VatPurchasesRegisterPage,
  PercentageTaxStubPage,
  Bir2307CertificatePrintPage,
  CheckRegisterPage,
  NotesPage,
  LandedCostPage,
  ContractsPage,
} from "./routes/lazyPages";
import CmsPublicLayout from "./modules/cms/CmsPublicLayout";
import { AdminModuleRoute } from "./shared/AdminModuleRoute";
import { ActivityLogRoute } from "./shared/ActivityLogRoute";
import { ChangeLogRoute } from "./shared/ChangeLogRoute";
import { CrmRoute } from "./shared/CrmRoute";
import { SupportRoute } from "./shared/SupportRoute";
import { CommsRoute } from "./shared/CommsRoute";
import { OperationsRoute } from "./shared/OperationsRoute";
import { SopRoute, OkrRoute, CmsRoute } from "./shared/SopOkrRoute";
import { PosRoute } from "./shared/PosRoute";
import { HrRoute } from "./shared/HrRoute";
import { BookingRoute } from "./shared/BookingRoute";
import { FixedAssetsRoute } from "./shared/FixedAssetsRoute";
import { JobCostingRoute } from "./shared/JobCostingRoute";
import { ManufacturingRoute } from "./shared/ManufacturingRoute";
const ProductionCostsPage = lazy(() => import("./modules/production/ProductionCostsPage"));
const ProductionModeLayout = lazy(() =>
  import("./modules/production/ProductionModeLayout").then((m) => ({ default: m.ProductionModeLayout })),
);
const ProductionHubPage = lazy(() =>
  import("./modules/production/ProductionHubPage").then((m) => ({ default: m.ProductionHubPage })),
);
const ProductionOrderNewPage = lazy(() => import("./modules/manufacturing/ProductionOrderNewPage"));
const WasteReasonsPage = lazy(() => import("./modules/manufacturing/WasteReasonsPage"));
import { QualityRoute } from "./shared/QualityRoute";
import { CrmAnalyticsRoute } from "./shared/CrmAnalyticsRoute";
const CrmTaskModalProvider = lazy(() =>
  import("./shared/CrmTaskModal").then((m) => ({ default: m.CrmTaskModalProvider })),
);
import { PlatformCommandRoute } from "./shared/PlatformCommandRoute";
import { BrandingProvider } from "./shared/branding/BrandingProvider";
import { SetupGate } from "./shared/SetupGate";

import { queryClient } from "./shared/queryClient";
import { readPersistedAccessToken } from "./shared/api";
import { AppBootPlaceholder } from "./shell/AppBootPlaceholder";

function LegacyInventoryAfterSalesRedirect() {
  const loc = useLocation();
  const target = loc.pathname.replace("/app/inventory/after-sales", "/app/after-sales") + (loc.search || "");
  return <Navigate href={target} />;
}

function AuthLoginRedirect() {
  const loc = useLocation();
  return <Navigate href={`/signin${loc.search}`} />;
}

function AppLayout(props: RouteSectionProps) {
  const auth = useAuth();
  return (
    <ProtectedRoute optimistic={auth.bootstrapping && !!readPersistedAccessToken()}>
      <SetupGate>
        <CrmTaskModalProvider>
          <AppShell>
            <Show when={!auth.bootstrapping} fallback={<AppBootPlaceholder />}>
              {props.children}
            </Show>
          </AppShell>
        </CrmTaskModalProvider>
      </SetupGate>
    </ProtectedRoute>
  );
}

function PlatformCommandShell(props: RouteSectionProps) {
  return (
    <PlatformCommandRoute>
      <PlatformCommandLayout>{props.children}</PlatformCommandLayout>
    </PlatformCommandRoute>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
      <AuthProvider>
        <InlineGuidesProvider>
        <BrandingProvider>
        <Router root={(props) => (
          <Suspense fallback={<PageLoader />}>
            <UsageTracker />
            {props.children}
          </Suspense>
        )}>
        <Route path="/signin" component={SignInPage} />
        <Route path="/auth/login" component={AuthLoginRedirect} />
        <Route path="/signup" component={SignUpPage} />
        <Route path="/forgot-password" component={ForgotPasswordPage} />
        <Route path="/auth/reset-password" component={ResetPasswordPage} />
        <Route path="/demo" component={DemoSignupPage} />
        <Route path="/demo/guest" component={GuestDemoPreparingPage} />
        <Route path="/welcome" component={WelcomePage} />
        <Route path="/trial/welcome" component={TrialWelcomePage} />
        <Route path="/pending-approval" component={PendingApprovalPage} />
        <Route path="/auth/callback" component={AuthCallbackPage} />
        <Route path="/portal/login" component={PortalLoginPage} />
        <Route path="/portal/dashboard" component={PortalDashboardPage} />
        <Route path="/app/hr/client-portal" component={ClientPortalApp} />
        <Route path="/app/hr/client-portal/*" component={ClientPortalApp} />
        <Route path="/apply/:code" component={ApplyPage} />
        <Route path="/careers/:code" component={CareersBoardPage} />
        <Route path="/careers/:code/:jobId" component={CareersBoardPage} />
        <Route path="/payslip/:token" component={PayslipSharedPage} />
        <Route path="/articles" component={CmsPublicLayout}>
          <Route path="/" component={CmsArticlesHubPage} />
          <Route path="/:topic" component={CmsArticlesHubPage} />
          <Route path="/:topic/:slug" component={CmsPageReaderPage} />
        </Route>
        <Route path="/app/articles/:topic/:slug" component={() => {
          const p = useParams();
          return <Navigate href={`/articles/${p.topic}/${p.slug}`} />;
        }} />
        <Route path="/app/articles/:topic" component={() => {
          const p = useParams();
          return <Navigate href={`/articles/${p.topic}`} />;
        }} />
        <Route path="/app/articles" component={() => <Navigate href="/articles" />} />
        <Route path="/" component={AuthEntryRedirect} />
        <Route path="/app/hr/payslips/:payslipId/print" component={PayslipPrintPage} />
        <Route path="/app/after-sales/repair-orders/:orderId/receipt" component={RepairOrderReceiptPrintPage} />
        <Route path="/app/after-sales/repair-orders/:orderId/warranty" component={RepairOrderWarrantyPrintPage} />
        <Route path="/app/after-sales/repair-orders/status/print" component={RepairOrderStatusPrintPage} />
        <Route path="/app/inventory/after-sales/*" component={LegacyInventoryAfterSalesRedirect} />
        <Route path="/app/quotation/quotations/:quotationId/print" component={QuotationPrintPage} />
        <Route path="/app/quotation/quotations/status/print" component={QuotationStatusPrintPage} />
        <Route path="/app/sales-order/sales-orders/:salesOrderId/print" component={SalesOrderPrintPage} />
        <Route path="/app/sales-order/sales-orders/status/print" component={SalesOrderStatusPrintPage} />
        <Route path="/app/purchase-request/purchase-requests/:purchaseRequestId/print" component={PurchaseRequestPrintPage} />
        <Route path="/app/purchase-request/purchase-requests/status/print" component={PurchaseRequestStatusPrintPage} />
        <Route path="/app/purchase-order/purchase-orders/:purchaseOrderId/print" component={PurchaseOrderPrintPage} />
        <Route path="/app/purchase-order/rfq/:rfqId/print" component={RfqPrintPage} />
        <Route path="/app/purchase-order/supplier-quotations/:sqId/print" component={SupplierQuotationPrintPage} />
        <Route path="/app/purchases/purchase-receive/:purchaseId/print-doc" component={SupplierInvoiceDocPrintPage} />
        <Route path="/app/purchases/purchases/:purchaseId/print-doc" component={SupplierInvoiceDocPrintPage} />
        <Route path="/app/sales/sales/:id/print" component={PackingSlipPrintPage} />
        <Route path="/app/sales/sales/:id/invoice/print" component={SalesInvoicePrintPage} />
        <Route path="/app/finance/supplier-invoices/:id/print" component={PurchaseInvoicePrintPage} />
        <Route path="/app/purchases/purchase-receive/:id/print" component={PurchaseInvoicePrintPage} />
        <Route path="/app/purchases/purchases/:id/print" component={PurchaseInvoicePrintPage} />
        <Route path="/app/sales/credit-notes/:id/print" component={CreditNotePrintPage} />
        <Route path="/app/purchases/vendor-credits/:id/print" component={VendorCreditPrintPage} />
        <Route path="/app/buying/vendor-credits/:id/print" component={VendorCreditPrintPage} />
        <Route path="/app/finance/payment-vouchers/:id/2307" component={Bir2307PrintPage} />
        <Route path="/app/finance/statutory/2307-certificates/:id/print" component={Bir2307CertificatePrintPage} />
        <Route path="/app/sales/reports/discount-status/print" component={SalesDiscountStatusPrintPage} />
        <Route path="/app/sales/collective-invoicing/status/print" component={CollectiveInvoiceStatusPrintPage} />
        <Route path="/app/sales/collective-invoicing/:id/slip/print" component={CollectiveInvoiceSlipPrintPage} />
        <Route path="/app/sales/collective-invoicing/:id/invoice/print" component={CollectiveInvoicePrintPage} />
        <Route path="/app/sales/reports/print-slips/print" component={SalesSlipsPrintPage} />
        <Route path="/app/pos" component={() => (
          <ProtectedRoute>
            <PosRoute><PosPage /></PosRoute>
          </ProtectedRoute>
        )} />
        <Route path="/app/platform-command" component={PlatformCommandShell}>
          <Route path="/" component={PlatformCommandPage} />
          <Route path="/analytics" component={PlatformAnalyticsCommandPage} />
          <Route path="/customers" component={PlatformCustomersPage} />
          <Route path="/customers/:id/analytics" component={PlatformCustomerAnalyticsCommandPage} />
          <Route path="/customers/:id" component={PlatformCustomerDetailPage} />
          <Route path="/tickets" component={PlatformTicketsCommandPage} />
          <Route path="/tickets/:id" component={PlatformTicketDetailCommandPage} />
          <Route path="/onboarding" component={PlatformOnboardingCommandPage} />
          <Route path="/day1-payments" component={PlatformDay1PaymentsPage} />
          <Route path="/follow-ups" component={PlatformFollowUpsCommandPage} />
          <Route path="/history" component={PlatformHistoryCommandPage} />
          <Route path="/change-logs" component={PlatformChangeLogsCommandPage} />
          <Route path="/access" component={PlatformAccessCommandPage} />
          <Route path="/plans" component={PlatformPlansPage} />
          <Route path="/plans/:id" component={PlatformPlanEditPage} />
        </Route>
        <Route path="/app" component={AppLayout}>
          <Route path="/dashboard/onboarding" component={DashboardPage} />
          <Route path="/dashboard/getting-started" component={() => <Navigate href="/app/dashboard/onboarding" />} />
          <Route path="/dashboard/recent-updates" component={DashboardPage} />
          <Route path="/dashboard" component={DashboardPage} />
          <Route path="/dashboard/period-summary" component={() => <Navigate href="/app/reports#reports-bi" />} />
          <Route path="/thank-you-activated" component={ThankYouActivatedPage} />
          <Route path="/dashboard/approvals" component={ApprovalsQueuePage} />
          <Route path="/dashboard/site-map" component={SiteMapPage} />
          <Route path="/reports/saved-views" component={SavedViewsPage} />
          <Route path="/reports" component={ReportsIndexPage} />
          <Route path="/documentation/kb/:articleId" component={DocumentationPage} />
          <Route path="/documentation/kb" component={DocumentationPage} />
          <Route path="/documentation/whats-new" component={WhatsNewPage} />
          <Route path="/documentation" component={DocumentationPage} />
          <Route path="/documentation/:sectionId" component={DocumentationPage} />
          <Route path="/baiko" component={CopilotWorkspacePage} />
          <Route path="/copilot" component={() => <Navigate href="/app/baiko" />} />
          <Route path="/pos/setup" component={ModuleSetupHubPage} />
          <Route path="/pos/manage" component={PosSettingsPage} />
          <Route path="/inventory" component={StockWorkspacePage} />
          <Route path="/inventory/setup" component={ModuleSetupHubPage} />
          <Route path="/inventory/partners" component={PartnersPage} />
          <Route path="/inventory/partners/settings" component={PartnersSettingsPage} />
          <Route path="/inventory/locations" component={LocationsPage} />
          <Route path="/inventory/locations/settings" component={LocationsSettingsPage} />
          <Route path="/inventory/units" component={UnitsPage} />
          <Route path="/inventory/projects" component={ProjectsPage} />
          <Route path="/inventory/projects/settings" component={ProjectsSettingsPage} />
          <Route path="/inventory/departments" component={DepartmentsPage} />
          <Route path="/inventory/departments/settings" component={DepartmentsSettingsPage} />
          <Route path="/inventory/items" component={ItemsPage} />
          <Route path="/inventory/item-categories" component={ItemCategoriesPage} />
          <Route path="/inventory/items/settings" component={ItemsSettingsPage} />
          <Route path="/inventory/reports/stock-balance" component={StockBalanceReportPage} />
          <Route path="/inventory/reports/stock-ledger" component={StockLedgerReportPage} />
          <Route path="/inventory/reports/stock-ageing" component={StockAgeingReportPage} />
          <Route path="/inventory/reports/on-hand" component={OnHandReportPage} />
          <Route path="/inventory/find-stock" component={InventoryStatusReportPage} />
          <Route path="/inventory/reports/inventory-status" component={InventoryStatusReportPage} />
          <Route path="/inventory/reports/inv-book" component={InvBookReportPage} />
          <Route path="/inventory/stock-movements" component={StockMovementsPage} />
          <Route path="/inventory/stock-movements/settings" component={StockMovementSettingsPage} />
          <Route path="/inventory/stock-adjustments" component={StockAdjustmentsPage} />
          <Route path="/inventory/stock-adjustments/settings" component={StockAdjustmentSettingsPage} />
          <Route path="/inventory/stock-entries" component={StockEntriesPage} />
          <Route path="/inventory/stock-entries/settings" component={StockEntrySettingsPage} />
          <Route path="/inventory/stock-reconciliation" component={StockReconciliationPage} />
          <Route path="/inventory/price-lists" component={PriceListsPage} />
          <Route path="/inventory/product-bundles" component={ProductBundlesPage} />
          <Route path="/inventory/wms/scheduled-receipts" component={ScheduledReceiptsPage} />
          <Route path="/inventory/serial-lot/registry" component={SerialRegistryListPage} />
          <Route path="/inventory/serial-lot/adjustment" component={SerialAdjustmentPage} />
          <Route path="/inventory/serial-lot/lot-adjustment" component={LotAdjustmentPage} />
          <Route path="/inventory/serial-lot/lots" component={LotBatchesListPage} />
          <Route path="/inventory/serial-lot/movements" component={SerialMovementsListPage} />
          <Route path="/inventory/serial-lot/reports/status" component={SerialStatusReportPage} />
          <Route path="/inventory/serial-lot/reports/book" component={SerialBookReportPage} />
          <Route path="/inventory/serial-lot/reports/lot-book" component={LotBookReportPage} />
          <Route path="/inventory/serial-lot/reports/balance" component={SerialBalanceReportPage} />
          <Route path="/inventory/serial-lot/reports/reconciliation" component={SerialReconciliationReportPage} />
          <Route path="/inventory/serial-lot/trace" component={SerialTracePage} />
          <Route path="/inventory/serial-lot/receive-station" component={ReceiveStationPage} />
          <Route path="/inventory/serial-lot/pack-station" component={PackStationPage} />
          <Route path="/inventory/serial-lot/receive" component={SerialReceivePage} />
          <Route path="/inventory/serial-lot/settings" component={SerialLotSettingsPage} />
          <Route path="/production" component={() => (
            <ManufacturingRoute><ProductionHubPage /></ManufacturingRoute>
          )} />
          <Route path="/production/orders/new" component={() => (
            <ManufacturingRoute><ProductionOrderNewPage /></ManufacturingRoute>
          )} />
          <Route path="/production/waste-reasons" component={() => (
            <ManufacturingRoute><WasteReasonsPage /></ManufacturingRoute>
          )} />
          <Route path="/production/recipe-soon" component={() => (
            <Navigate href="/app/production/orders/new?type=recipe" />
          )} />
          <Route path="/production/:mode/recipes" component={() => (
            <ManufacturingRoute><ProductionModeLayout><BomsPage /></ProductionModeLayout></ManufacturingRoute>
          )} />
          <Route path="/production/:mode/jobs" component={() => (
            <ManufacturingRoute><ProductionModeLayout><WorkOrdersPage /></ProductionModeLayout></ManufacturingRoute>
          )} />
          <Route path="/production/boms" component={() => (
            <Navigate href="/app/production/assembly/recipes" />
          )} />
          <Route path="/production/work-orders" component={() => (
            <Navigate href="/app/production/assembly/jobs" />
          )} />
          <Route path="/production/issue-station" component={() => (
            <ManufacturingRoute><ProductionIssueStationPage /></ManufacturingRoute>
          )} />
          <Route path="/production/receive-station" component={() => (
            <ManufacturingRoute><ProductionReceiveStationPage /></ManufacturingRoute>
          )} />
          <Route path="/production/weigh-parts" component={() => (
            <ManufacturingRoute><ProductionWeighPartsPage /></ManufacturingRoute>
          )} />
          <Route path="/production/reports" component={() => (
            <ManufacturingRoute><ProductionReportsPage /></ManufacturingRoute>
          )} />
          <Route path="/production/costs" component={() => (
            <ManufacturingRoute><ProductionCostsPage /></ManufacturingRoute>
          )} />
          <Route path="/production/setup" component={() => (
            <ManufacturingRoute><ModuleSetupHubPage /></ManufacturingRoute>
          )} />
          <Route path="/inventory/serial-lot/manufacturing/work-orders" component={() => (
            <Navigate href="/app/production/assembly/jobs" />
          )} />
          <Route path="/inventory/serial-lot/manufacturing/boms" component={() => (
            <Navigate href="/app/production/assembly/recipes" />
          )} />
          <Route path="/manufacturing/work-orders" component={() => (
            <Navigate href="/app/production/assembly/jobs" />
          )} />
          <Route path="/manufacturing/boms" component={() => (
            <Navigate href="/app/production/assembly/recipes" />
          )} />
          <Route path="/inventory/work-orders" component={() => (
            <Navigate href="/app/production/assembly/jobs" />
          )} />
          <Route path="/inventory/boms" component={() => (
            <Navigate href="/app/production/assembly/recipes" />
          )} />
          <Route path="/after-sales/repair-orders/new" component={RepairOrderNewPage} />
          <Route path="/after-sales/repair-orders/status" component={RepairOrderStatusPage} />
          <Route path="/after-sales/repair-orders/parts" component={RegisterRepairConsumptionPage} />
          <Route path="/after-sales/repair-orders/settings" component={RepairOrderSettingsPage} />
          <Route path="/after-sales/repair-orders" component={RepairOrderListPage} />
          <Route path="/after-sales/register-repair/new" component={RegisterRepairNewPage} />
          <Route path="/after-sales/register-repair/status" component={RegisterRepairStatusPage} />
          <Route path="/after-sales/register-repair/consumption" component={() => (
            <Navigate href="/app/after-sales/repair-orders/parts" />
          )} />
          <Route path="/after-sales/register-repair" component={RegisterRepairListPage} />
          <Route path="/after-sales/warranty" component={CustomerWarrantyPage} />
          <Route path="/quotation/setup" component={ModuleSetupHubPage} />
          <Route path="/quotation/tax-mngt/tax-types/settings" component={TaxTypeSettingsPage} />
          <Route path="/quotation/tax-mngt/tax-types" component={TaxTypeListPage} />
          <Route path="/quotation/tax-mngt/currencies/settings" component={CurrencySettingsPage} />
          <Route path="/quotation/tax-mngt/currencies" component={CurrencyListPage} />
          <Route path="/quotation/quotations/new" component={QuotationNewPage} />
          <Route path="/quotation/quotations/status" component={() => <Navigate href="/app/quotation/quotations?view=status" />} />
          <Route path="/quotation/quotations/outstanding" component={() => <Navigate href="/app/quotation/quotations?view=outstanding" />} />
          <Route path="/quotation/quotations/settings" component={QuotationSettingsPage} />
          <Route path="/quotation/quotations" component={QuotationHubPage} />
          <Route path="/quotation" component={QuotationOverviewPage} />
          <Route path="/selling/setup" component={ModuleSetupHubPage} />
          <Route path="/selling/commissions" component={CommissionRulesPage} />
          <Route path="/selling/reports/receivable-status" component={ReceivableStatusReportPage} />
          <Route path="/selling/reports" component={SellingReportsPage} />
          <Route path="/selling" component={SellingWorkspacePage} />
          <Route path="/buying/setup" component={ModuleSetupHubPage} />
          <Route path="/buying/reports/payable-status" component={PayableStatusReportPage} />
          <Route path="/buying/reports/purchase-status" component={PurchaseStatusPage} />
          <Route path="/buying/reports/pre-invoicing" component={PurchasePreInvoicingPage} />
          <Route path="/buying/reports" component={BuyingReportsHubPage} />
          <Route path="/buying" component={BuyingWorkspacePage} />
          <Route path="/sales-order/setup" component={ModuleSetupHubPage} />
          <Route path="/sales-order/reports/so-analysis" component={SOAnalysisReportPage} />
          <Route path="/sales-order/reports/fulfillment-progress" component={FulfillmentProgressReportPage} />
          <Route path="/sales-order/reports/shipment-status" component={ShipmentStatusPage} />
          <Route path="/sales-order/reports/pending-shipment" component={PendingShipmentPage} />
          <Route path="/sales-order/reports/shipping-order-status" component={ShippingOrderStatusPage} />
          <Route path="/sales-order/reports" component={SalesOrderReportsHubPage} />
          <Route path="/sales-order/sales-orders/new" component={SalesOrderNewPage} />
          <Route path="/sales-order/sales-orders/status" component={() => <Navigate href="/app/sales-order/sales-orders?view=status" />} />
          <Route path="/sales-order/sales-orders/outstanding" component={() => <Navigate href="/app/sales-order/sales-orders?view=outstanding" />} />
          <Route path="/sales-order/sales-orders/release" component={ReleaseSalesOrderPage} />
          <Route path="/sales-order/delivery-receipts/new" component={DeliveryReceiptNewPage} />
          <Route path="/sales-order/delivery-receipts" component={DeliveryReceiptListPage} />
          <Route path="/sales-order/sales-orders/settings" component={SalesOrderSettingsPage} />
          <Route path="/sales-order/sales-orders" component={SalesOrderHubPage} />
          <Route path="/sales-order/shipping/rules" component={ShippingRulesPage} />
          <Route path="/sales-order/shipping/orders" component={ShippingOrdersPage} />
          <Route path="/sales-order/shipping/trips" component={DeliveryTripsPage} />
          <Route path="/sales-order" component={SalesOrderOverviewPage} />
          <Route path="/purchase-order/setup" component={ModuleSetupHubPage} />
          <Route path="/purchase-order/reports/po-analysis" component={POAnalysisReportPage} />
          <Route path="/purchase-order/purchase-orders/status" component={() => <Navigate href="/app/purchase-order/purchase-orders?view=status" />} />
          <Route path="/purchase-order/purchase-orders/outstanding" component={() => <Navigate href="/app/purchase-order/purchase-orders?view=outstanding" />} />
          <Route path="/purchase-order/reports/items-to-receive" component={ItemsToReceiveReportPage} />
          <Route path="/purchase-order/purchase-orders" component={PurchaseOrderHubPage} />
          <Route path="/purchase-order/rfq/settings" component={RfqSettingsPage} />
          <Route path="/purchase-order/rfq" component={RfqListPage} />
          <Route path="/purchase-order/rfq/:id" component={RfqDetailPage} />
          <Route path="/purchase-order/purchase-returns" component={PurchaseReturnsPage} />
          <Route path="/purchase-order/goods-receipt" component={() => <Navigate href="/app/purchases/purchase-receive?view=history&from=goods-receipt" />} />
          <Route path="/purchase-order/goods-receipt/settings" component={GoodsReceiptSettingsPage} />
          <Route path="/purchase-order/purchase-orders/settings" component={PurchaseOrderSettingsPage} />
          <Route path="/purchase-order" component={PurchaseOrderOverviewPage} />
          <Route path="/rfq" component={RfqOverviewPage} />
          <Route path="/purchase-request/setup" component={ModuleSetupHubPage} />
          <Route path="/purchase-request/purchase-orders" component={() => <Navigate href="/app/purchase-order/purchase-orders" />} />
          <Route path="/purchase-request/goods-receipt" component={() => <Navigate href="/app/purchases/purchase-receive?view=history&from=goods-receipt" />} />
          <Route path="/purchase-request/purchase-requests/new" component={PurchaseRequestNewPage} />
          <Route path="/purchase-request/purchase-requests/status" component={PurchaseRequestStatusPage} />
          <Route path="/purchase-request/purchase-requests/settings" component={PurchaseRequestSettingsPage} />
          <Route path="/purchase-request/purchase-requests" component={PurchaseRequestListPage} />
          <Route path="/purchase-request" component={PurchaseRequestOverviewPage} />
          <Route path="/user-management/tenant-modules" component={() => (
            <AdminModuleRoute>
              <ModuleFeaturesPage />
            </AdminModuleRoute>
          )} />
          <Route path="/sales/setup" component={ModuleSetupHubPage} />
          <Route path="/sales/sales/new" component={SalesNewPage} />
          <Route path="/sales/sales/status" component={() => <Navigate href="/app/sales/sales?view=status" />} />
          <Route path="/sales/sales/pre-invoicing" component={PreInvoicingStatusPage} />
          <Route path="/sales/sales/price-batch" component={ChangeSalesPriceBatchPage} />
          <Route path="/sales/sales/settings" component={SalesSettingsPage} />
          <Route path="/sales/sales-categories" component={SalesCategoriesPage} />
          <Route path="/sales/sales" component={SalesHubPage} />
          <Route path="/sales/reports/official-receipt-status" component={SalesOfficialReceiptStatusPage} />
          <Route path="/sales/reports/si-receipt-status" component={SalesSiReceiptStatusPage} />
          <Route path="/sales/reports/ar-by-customer" component={SalesArByCustomerPage} />
          <Route path="/sales/reports/customer-credit-balance" component={CustomerCreditBalancePage} />
          <Route path="/sales/reports/discount-status" component={SalesDiscountStatusPage} />
          <Route path="/sales/collective-invoicing/list" component={CollectiveInvoiceListPage} />
          <Route path="/sales/collective-invoicing/status" component={CollectiveInvoiceStatusPage} />
          <Route path="/sales/reports/print-slips" component={SalesPrintSlipsLauncherPage} />
          <Route path="/sales/sales-returns" component={SalesReturnsPage} />
          <Route path="/sales/credit-notes" component={CreditNotesPage} />
          <Route path="/sales/retainer-invoices" component={RetainerInvoicesPage} />
          <Route path="/sales/recurring-invoices" component={RecurringInvoicesPage} />
          <Route path="/sales" component={SellingWorkspacePage} />
          <Route path="/finance/acct-ii/contracts" component={ContractsPage} />
          <Route path="/finance/acct-ii/landed-costs" component={LandedCostPage} />
          <Route path="/finance/acct-ii/notes" component={NotesPage} />
          <Route path="/finance/acct-ii/withholding-codes" component={WithholdingCodesPage} />
          <Route path="/finance/statutory" component={StatutoryHubPage} />
          <Route path="/finance/statutory/taxpayer-profile" component={TaxpayerProfilePage} />
          <Route path="/finance/statutory/document-series" component={DocumentSeriesPage} />
          <Route path="/finance/statutory/2307-certificates" component={Bir2307CertificatesPage} />
          <Route path="/finance/statutory/1601-eq" component={Statutory1601EQPage} />
          <Route path="/finance/statutory/compensation-wht" component={CompensationWHTPage} />
          <Route path="/finance/statutory/books" component={BooksOfAccountsPage} />
          <Route path="/finance/statutory/year-end-close" component={YearEndClosePage} />
          <Route path="/finance/statutory/attachments" component={StatutoryAttachmentsPage} />
          <Route path="/finance/statutory/vat/sales" component={VatSalesRegisterPage} />
          <Route path="/finance/statutory/vat/purchases" component={VatPurchasesRegisterPage} />
          <Route path="/finance/statutory/2550" component={Statutory2550Page} />
          <Route path="/finance/statutory/percentage-tax" component={PercentageTaxStubPage} />
          <Route path="/finance/acct-ii/checks" component={CheckRegisterPage} />
          <Route path="/finance/acct-ii/setup" component={ModuleSetupHubPage} />
          <Route path="/finance/collections" component={CollectionsHubPage} />
          <Route path="/finance/receivables" component={ReceivablesPaymentPage} />
          <Route path="/finance/payables" component={PayablesPaymentPage} />
          <Route path="/finance/bookkeeping" component={BookkeepingHubPage} />
          <Route path="/finance/disbursements" component={DisbursementsHubPage} />
          <Route path="/purchases/expenses" component={ExpensesPage} />
          <Route path="/purchases/recurring-expenses" component={RecurringExpensesPage} />
          <Route path="/purchases/vendor-credits/settings" component={VendorCreditSettingsPage} />
          <Route path="/purchases/vendor-credits" component={VendorCreditsPage} />
          <Route path="/buying/expenses" component={ExpensesPage} />
          <Route path="/buying/vendor-credits" component={VendorCreditsPage} />
          <Route path="/finance/acct-i/reports/balance-sheet" component={BalanceSheetReportPage} />
          <Route path="/finance/acct-i/reports/profit-and-loss" component={ProfitAndLossReportPage} />
          <Route path="/finance/acct-i/financial-insights" component={FinancialInsightsPage} />
          <Route path="/finance/acct-i/reports/cash-flow-statement" component={CashFlowStatementPage} />
          <Route path="/finance/acct-i/reports/cash-book" component={() => <CashBookReportPage />} />
          {/* Keep <Route path=...> on one line — extract-app-routes.mjs parses line by line. */}
          <Route path="/finance/acct-i/reports/fund-statement" component={() => <CashBookReportPage title="Fund Statement" apiPath="/api/v1/finance/reports/fund-statement" exportName="fund-statement.csv" />} />
          <Route path="/finance/acct-i/reports/general-ledger" component={GeneralLedgerReportPage} />
          <Route path="/finance/acct-i/reports/trial-balance" component={TrialBalanceReportPage} />
          <Route path="/finance/acct-i/payment-entries" component={PaymentEntriesPage} />
          <Route path="/finance/acct-i/bank-reconciliation" component={BankReconciliationPage} />
          <Route path="/finance/banking" component={BankingPage} />
          <Route path="/finance/banking/:id" component={BankingAccountPage} />
          <Route path="/finance/acct-i/fiscal-years" component={FiscalYearsPage} />
          <Route path="/finance/acct-i/chart-of-accounts" component={ChartOfAccountsPage} />
          <Route path="/finance/acct-i/journal-entries" component={JournalEntriesPage} />
          <Route path="/purchases/setup" component={ModuleSetupHubPage} />
          <Route path="/purchases/purchase-receive/new" component={SupplierInvoiceNewPage} />
          <Route path="/purchases/purchase-receive/settings" component={SupplierInvoiceSettingsPage} />
          <Route path="/purchases/purchase-receive/status" component={() => <Navigate href="/app/purchases/purchase-receive?view=status" />} />
          <Route path="/purchases/purchase-receive/pre-invoicing" component={PurchasePreInvoicingPage} />
          <Route path="/purchases/purchase-receive/payment-status" component={SupplierPaymentStatusPage} />
          <Route path="/purchases/purchase-receive/ap-by-vendor" component={ApByVendorPage} />
          <Route path="/purchases/purchase-receive" component={PurchaseReceiveHubPage} />
          {/* Legacy Bills slug — keep bookmarks and emails working */}
          <Route path="/purchases/purchases/new" component={() => <Navigate href="/app/purchases/purchase-receive/new" />} />
          <Route path="/purchases/purchases/settings" component={() => <Navigate href="/app/purchases/purchase-receive/settings" />} />
          <Route path="/purchases/purchases/status" component={() => <Navigate href="/app/purchases/purchase-receive?view=status" />} />
          <Route path="/purchases/purchases/pre-invoicing" component={() => <Navigate href="/app/purchases/purchase-receive/pre-invoicing" />} />
          <Route path="/purchases/purchases/payment-status" component={() => <Navigate href="/app/purchases/purchase-receive/payment-status" />} />
          <Route path="/purchases/purchases/ap-by-vendor" component={() => <Navigate href="/app/purchases/purchase-receive/ap-by-vendor" />} />
          <Route path="/purchases/purchases/:id/print" component={PurchaseInvoicePrintPage} />
          <Route path="/purchases/purchases/:purchaseId/print-doc" component={SupplierInvoiceDocPrintPage} />
          <Route path="/purchases/purchases" component={() => <Navigate href="/app/purchases/purchase-receive" />} />
          <Route path="/purchases" component={BuyingWorkspacePage} />
          <Route path="/expenses" component={ExpenseOverviewPage} />
          <Route path="/finance/supplier-invoices/new" component={() => <Navigate href="/app/purchases/purchase-receive/new" />} />
          <Route path="/finance/supplier-invoices/settings" component={() => <Navigate href="/app/purchases/purchase-receive/settings" />} />
          <Route path="/finance/supplier-invoices" component={() => <Navigate href="/app/purchases/purchase-receive" />} />
          <Route path="/finance/payment-vouchers/new" component={PaymentVoucherNewPage} />
          <Route path="/finance/payment-vouchers" component={PaymentVoucherListPage} />
          <Route path="/finance/chart-of-accounts" component={() => <Navigate href="/app/finance/acct-i/chart-of-accounts" />} />
          <Route path="/finance/bank-reconciliation" component={() => <Navigate href="/app/finance/acct-i/bank-reconciliation" />} />
          <Route path="/finance/fiscal-years" component={() => <Navigate href="/app/finance/acct-i/fiscal-years" />} />
          <Route path="/finance/payment-entries" component={() => <Navigate href="/app/finance/acct-i/payment-entries" />} />
          <Route path="/finance/journal-entries" component={() => <Navigate href="/app/finance/acct-i/journal-entries" />} />
          <Route path="/finance/official-receipts/new" component={OfficialReceiptNewPage} />
          <Route path="/finance/official-receipts/settings" component={OfficialReceiptSettingsPage} />
          <Route path="/finance/official-receipts" component={OfficialReceiptListPage} />
          <Route path="/finance/reports/budget-vs-actual" component={BudgetVsActualReportPage} />
          <Route path="/finance/budgets/:id" component={BudgetDetailPage} />
          <Route path="/finance/budgets" component={BudgetListPage} />
          <Route path="/finance/reports/trial-balance" component={() => <Navigate href="/app/finance/acct-i/reports/trial-balance" />} />
          <Route path="/finance/reports/general-ledger" component={() => <Navigate href="/app/finance/acct-i/reports/general-ledger" />} />
          <Route path="/finance/reports/profit-and-loss" component={() => <Navigate href="/app/finance/acct-i/reports/profit-and-loss" />} />
          <Route path="/finance/reports/balance-sheet" component={() => <Navigate href="/app/finance/acct-i/reports/balance-sheet" />} />
          <Route path="/finance/reports/ar-aging" component={ArAgingReportPage} />
          <Route path="/finance/reports/ar-aging-details" component={ArAgingDetailsPage} />
          <Route path="/finance/reports/ap-aging-details" component={ApAgingDetailsPage} />
          <Route path="/finance/reports/customer-vendor-book-ii-ar" component={() => <CustomerVendorBookIIPage bookType="ar" />} />
          <Route path="/finance/reports/customer-vendor-book-ii-ap" component={() => <CustomerVendorBookIIPage bookType="ap" />} />
          <Route path="/finance/reports/ap-aging" component={ApAgingReportPage} />
          <Route path="/finance/reports/ar-ap-status" component={ArApStatusReportPage} />
          <Route path="/finance/reports/acct-inventory-reconciliation" component={AcctInventoryReconciliationPage} />
          <Route path="/finance/reports/ap-by-vendor" component={ApByVendorPage} />
          <Route path="/finance/reports/supplier-payment-status" component={SupplierPaymentStatusPage} />
          <Route path="/finance/reports/ar-by-customer" component={ArByCustomerPage} />
          <Route path="/finance/reports/customer-vendor-book-ar" component={CustomerVendorBookArPage} />
          <Route path="/finance/reports/customer-vendor-book-ap" component={CustomerVendorBookApPage} />
          <Route path="/finance/reports/receipt-status" component={ReceiptStatusPage} />
          <Route path="/finance/reports/official-receipt-status" component={OfficialReceiptStatusPage} />
          <Route path="/finance/reports" component={FinanceReportsHubPage} />
          <Route path="/finance/setup" component={ModuleSetupHubPage} />
          <Route path="/finance" component={FinanceWorkspacePage} />
          <Route path="/crm/dashboard" component={() => (
            <CrmRoute><CrmDashboardPage /></CrmRoute>
          )} />
          <Route path="/crm/leads/dashboard" component={() => (
            <CrmRoute><CrmLeadsDashboardPage /></CrmRoute>
          )} />
          <Route path="/crm/notifications" component={() => (
            <CrmRoute><CrmNotificationsPage /></CrmRoute>
          )} />
          <Route path="/crm/follow-up-tasks" component={() => (
            <CrmRoute><FollowUpTasksPage /></CrmRoute>
          )} />
          <Route path="/crm/leads" component={() => (
            <CrmRoute><LeadsPage /></CrmRoute>
          )} />
          <Route path="/crm/clients/:id" component={() => (
            <CrmRoute><CrmClientDetailPage /></CrmRoute>
          )} />
          <Route path="/crm/clients" component={() => (
            <CrmRoute><CrmClientsPage /></CrmRoute>
          )} />
          <Route path="/crm/opportunities" component={() => (
            <CrmRoute><OpportunitiesPage /></CrmRoute>
          )} />
          <Route path="/crm/pipelines/quotations" component={() => (
            <CrmRoute><QuotationPipelinePage /></CrmRoute>
          )} />
          <Route path="/crm/warranty-assets" component={() => {
            const loc = useLocation();
            return <Navigate href={`/app/after-sales/warranty${loc.search || ""}`} />;
          }} />
          <Route path="/crm/settings/alert-rules" component={() => (
            <CrmRoute><AlertRulesSettingsPage /></CrmRoute>
          )} />
          <Route path="/crm/workflows" component={() => (
            <CrmRoute><CrmWorkflowsPage /></CrmRoute>
          )} />
          <Route path="/crm/reports/customer-quotations" component={() => (
            <CrmRoute><CrmAnalyticsRoute><CustomerQuotationsReportPage /></CrmAnalyticsRoute></CrmRoute>
          )} />
          <Route path="/crm/reports/item-demand" component={() => (
            <CrmRoute><CrmAnalyticsRoute><ItemDemandReportPage /></CrmAnalyticsRoute></CrmRoute>
          )} />
          <Route path="/crm/reports/conversion" component={() => (
            <CrmRoute><CrmAnalyticsRoute><ConversionFunnelReportPage /></CrmAnalyticsRoute></CrmRoute>
          )} />
          <Route path="/crm/reports/expired-quotations" component={() => (
            <CrmRoute><CrmAnalyticsRoute><ExpiredQuotationsReportPage /></CrmAnalyticsRoute></CrmRoute>
          )} />
          <Route path="/crm/reports/low-stock" component={() => (
            <CrmRoute><CrmAnalyticsRoute><LowStockReportPage /></CrmAnalyticsRoute></CrmRoute>
          )} />
          <Route path="/support/tickets" component={() => (
            <SupportRoute><TicketsPage /></SupportRoute>
          )} />
          <Route path="/support/tickets/:id" component={() => (
            <SupportRoute><TicketDetailPage /></SupportRoute>
          )} />
          <Route path="/services/requests" component={ServiceRequestsPage} />
          <Route path="/services/requests/settings" component={ServiceRequestSettingsPage} />
          <Route path="/services/jobs" component={ServiceJobsPage} />
          <Route path="/services/jobs/settings" component={ServiceJobSettingsPage} />
          <Route path="/services/equipment" component={CustomerEquipmentPage} />
          <Route path="/services/equipment/settings" component={ServiceEquipmentSettingsPage} />
          <Route path="/services/schedule" component={TechnicianSchedulePage} />
          <Route path="/services/releases" component={ServiceReleasePage} />
          <Route path="/services/releases/settings" component={ServiceSlipSettingsPage} />
          <Route path="/services/releases/:id/print" component={ReleasePrintPage} />
          <Route path="/services/history" component={ServiceHistoryPage} />
          <Route path="/services/reports" component={ServiceReportsPage} />
          <Route path="/services/settings" component={ServiceSettingsPage} />
          <Route path="/services" component={ServiceRequestsPage} />
          <Route path="/booking/calendar" component={() => (
            <BookingRoute><BookingCalendarPage /></BookingRoute>
          )} />
          <Route path="/booking/bookings" component={() => (
            <BookingRoute><BookingsPage /></BookingRoute>
          )} />
          <Route path="/booking/resources" component={() => (
            <BookingRoute><BookingsPage /></BookingRoute>
          )} />
          <Route path="/booking/services" component={() => (
            <BookingRoute><BookingsPage /></BookingRoute>
          )} />
          <Route path="/booking" component={() => (
            <BookingRoute><BookingsPage /></BookingRoute>
          )} />
          <Route path="/comms/inbox" component={() => (
            <CommsRoute><CommsInboxPage /></CommsRoute>
          )} />
          <Route path="/comms/chat" component={() => (
            <CommsRoute><TeamChatPage /></CommsRoute>
          )} />
          <Route path="/comms/sent-documents" component={() => (
            <CommsRoute><SentDocumentsPage /></CommsRoute>
          )} />
          <Route path="/comms/settings" component={() => (
            <CommsRoute><CommsSettingsPage /></CommsRoute>
          )} />
          <Route path="/operations/packs" component={() => (
            <OperationsRoute><OperationsPacksPage /></OperationsRoute>
          )} />
          <Route path="/operations/work-items/settings" component={() => (
            <OperationsRoute><OperationsWorkItemSettingsPage /></OperationsRoute>
          )} />
          <Route path="/operations/calendar" component={() => (
            <OperationsRoute><OperationsCalendarPage /></OperationsRoute>
          )} />
          <Route path="/operations/timeline" component={() => (
            <OperationsRoute><OperationsTimelinePage /></OperationsRoute>
          )} />
          <Route path="/operations/dashboard" component={() => (
            <OperationsRoute><OperationsDashboardPage /></OperationsRoute>
          )} />
          <Route path="/operations/tasks" component={() => (
            <OperationsRoute><OperationsTasksDashboardPage /></OperationsRoute>
          )} />
          <Route path="/operations/automation" component={() => (
            <OperationsRoute><OperationsAutomationPage /></OperationsRoute>
          )} />
          <Route path="/operations/job-costing" component={() => (
            <OperationsRoute>
              <JobCostingRoute><JobCostingPage /></JobCostingRoute>
            </OperationsRoute>
          )} />
          <Route path="/operations" component={() => (
            <OperationsRoute><OperationsHubPage /></OperationsRoute>
          )} />
          <Route path="/sop/dashboard" component={() => (
            <SopRoute><SopDashboardPage /></SopRoute>
          )} />
          <Route path="/sop/documents/:id" component={() => (
            <SopRoute><SopDocumentPage /></SopRoute>
          )} />
          <Route path="/sop" component={() => (
            <SopRoute><SopLibraryPage /></SopRoute>
          )} />
          <Route path="/cms/pages/settings" component={() => (
            <CmsRoute><CmsPagesSettingsPage /></CmsRoute>
          )} />
          <Route path="/cms/pages/:id" component={() => (
            <CmsRoute><CmsPageEditorPage /></CmsRoute>
          )} />
          <Route path="/cms/p/:slug" component={() => (
            <CmsRoute><CmsLegacyArticleRedirect /></CmsRoute>
          )} />
          <Route path="/cms/media" component={() => (
            <CmsRoute><CmsMediaPage /></CmsRoute>
          )} />
          <Route path="/cms/redirects" component={() => (
            <CmsRoute><CmsRedirectsPage /></CmsRoute>
          )} />
          <Route path="/cms" component={() => (
            <CmsRoute><CmsPagesPage /></CmsRoute>
          )} />
          <Route path="/okr/dashboard" component={() => (
            <OkrRoute><OkrDashboardPage /></OkrRoute>
          )} />
          <Route path="/okr" component={() => (
            <OkrRoute><OkrListPage /></OkrRoute>
          )} />
          <Route path="/hr/employees/settings" component={() => (
            <HrRoute><HrEmployeesSettingsPage /></HrRoute>
          )} />
          <Route path="/hr/employees" component={() => (
            <HrRoute><HrEmployeesPage /></HrRoute>
          )} />
          <Route path="/hr/applicants/settings" component={() => (
            <HrRoute><ApplicantsSettingsPage /></HrRoute>
          )} />
          <Route path="/hr/applicants/:id" component={() => (
            <HrRoute><ApplicantDetailPage /></HrRoute>
          )} />
          <Route path="/hr/applicants" component={() => (
            <HrRoute><ApplicantsPage /></HrRoute>
          )} />
          <Route path="/hr/clients/portal-access" component={() => (
            <HrRoute><PortalAccessPage /></HrRoute>
          )} />
          <Route path="/hr/clients" component={() => (
            <HrRoute><ClientsPage /></HrRoute>
          )} />
          <Route path="/hr/contracts" component={() => (
            <HrRoute><HrContractsPage /></HrRoute>
          )} />
          <Route path="/hr/manpower-requests" component={() => (
            <HrRoute><ManpowerRequestsPage /></HrRoute>
          )} />
          <Route path="/hr/attendance/client-dtr" component={() => (
            <HrRoute><ClientDtrPage /></HrRoute>
          )} />
          <Route path="/hr/client-time-inbox" component={() => (
            <HrRoute><ClientTimeInboxPage /></HrRoute>
          )} />
          <Route path="/hr/client-billing" component={() => (
            <HrRoute><ClientBillingPage /></HrRoute>
          )} />
          <Route path="/hr/offboarding" component={() => (
            <HrRoute><OffboardingPage /></HrRoute>
          )} />
          <Route path="/hr/compliance" component={() => (
            <HrRoute><CompliancePage /></HrRoute>
          )} />
          <Route path="/hr/government-reports" component={() => (
            <HrRoute><GovernmentReportsPage /></HrRoute>
          )} />
          <Route path="/hr/deployments" component={() => (
            <HrRoute><DeploymentsPage /></HrRoute>
          )} />
          <Route path="/hr/workforce" component={() => (
            <HrRoute><WorkforcePage /></HrRoute>
          )} />
          <Route path="/hr/workplace-problems" component={() => (
            <HrRoute><WorkplaceProblemsPage /></HrRoute>
          )} />
          <Route path="/hr/requests" component={() => (
            <HrRoute><RequestsPage /></HrRoute>
          )} />
          <Route path="/hr/payroll-runs" component={() => (
            <HrRoute><PayrollRunsPage /></HrRoute>
          )} />
          <Route path="/hr/pay-items" component={() => (
            <HrRoute><PayItemsPage /></HrRoute>
          )} />
          <Route path="/hr/special-runs" component={() => (
            <HrRoute><SpecialRunsPage /></HrRoute>
          )} />
          <Route path="/hr/ess" component={EssSelfServicePage} />
          <Route path="/hr/remittances" component={() => (
            <HrRoute><RemittancesPage /></HrRoute>
          )} />
          <Route path="/hr/attendance/overview" component={() => (
            <HrRoute><AttendanceOverviewPage /></HrRoute>
          )} />
          <Route path="/hr/attendance/setup" component={() => (
            <HrRoute><AttendanceSetupPage /></HrRoute>
          )} />
          <Route path="/hr/attendance/entry" component={() => (
            <HrRoute><AttendanceEntryPage /></HrRoute>
          )} />
          <Route path="/hr/attendance/employees/:employeeId" component={() => (
            <HrRoute><AttendanceEmployeeDtrPage /></HrRoute>
          )} />
          <Route path="/hr/attendance" component={() => <Navigate href="/app/hr/attendance/overview" />} />
          <Route path="/hr/leave" component={() => (
            <HrRoute><LeavePage /></HrRoute>
          )} />
          <Route path="/hr/records" component={() => (
            <HrRoute><CompanyRecordsPage /></HrRoute>
          )} />
          <Route path="/hr/absenteeism" component={() => (
            <HrRoute><AbsenteeismPage /></HrRoute>
          )} />
          <Route path="/hr/discipline/:id" component={() => (
            <HrRoute><DisciplinePage /></HrRoute>
          )} />
          <Route path="/hr/discipline" component={() => (
            <HrRoute><DisciplinePage /></HrRoute>
          )} />
          <Route path="/hr/hire-onboarding" component={() => (
            <HrRoute><HireOnboardingPage /></HrRoute>
          )} />
          <Route path="/hr/evaluations" component={() => (
            <HrRoute><PerformancePage /></HrRoute>
          )} />
          <Route path="/hr/learning" component={() => (
            <HrRoute><LearningPage /></HrRoute>
          )} />
          <Route path="/hr/reports" component={() => (
            <HrRoute><HrReportsPage /></HrRoute>
          )} />
          <Route path="/hr/roadmap" component={() => (
            <HrRoute><HrRoadmapPage /></HrRoute>
          )} />
          <Route path="/hr" component={() => (
            <HrRoute><HrOverviewPage /></HrRoute>
          )} />
          <Route path="/fixed-assets" component={() => (
            <FixedAssetsRoute><FixedAssetsPage /></FixedAssetsRoute>
          )} />
          <Route path="/job-costing" component={() => <Navigate href="/app/operations/job-costing" />} />
          <Route path="/sales/commission-rules" component={CommissionRulesPage} />
          <Route path="/quality/qc-requests" component={() => (
            <QualityRoute><QcRequestsPage /></QualityRoute>
          )} />
          <Route path="/quality/capa" component={() => (
            <QualityRoute><CapaPage /></QualityRoute>
          )} />
          <Route path="/quality/ncrs" component={() => (
            <QualityRoute><NcrsPage /></QualityRoute>
          )} />
          <Route path="/data-center/ingestion-rules" component={IngestionRulesPage} />
          <Route path="/data-center/inbox" component={DataCenterInboxPage} />
          <Route path="/activity-logs/changes" component={() => (
            <ChangeLogRoute>
              <ChangeLogListPage />
            </ChangeLogRoute>
          )} />
          <Route path="/activity-logs" component={() => (
            <ActivityLogRoute>
              <ActivityLogListPage />
            </ActivityLogRoute>
          )} />
          <Route path="/settings/branding" component={BrandingSettingsPage} />
          <Route path="/settings/billing" component={BillingPage} />
          <Route path="/settings/sample-data" component={SampleDataSettingsPage} />
          <Route path="/setup/*" component={SetupWizardPage} />
          <Route path="/setup" component={SetupWizardPage} />
          <Route path="/onboarding" component={OnboardingPage} />
          <Route path="/platform/customers" component={() => <Navigate href="/app/platform-command/customers" />} />
          <Route path="/platform/customers/:id" component={() => {
            const p = useParams<{ id: string }>();
            return <Navigate href={`/app/platform-command/customers/${p.id}`} />;
          }} />
          <Route path="/platform/plans" component={() => <Navigate href="/app/platform-command/plans" />} />
          <Route path="/platform/plans/:id" component={() => {
            const p = useParams<{ id: string }>();
            return <Navigate href={`/app/platform-command/plans/${p.id}`} />;
          }} />
          <Route path="/user-management/users" component={() => (
            <AdminModuleRoute>
              <UsersPage />
            </AdminModuleRoute>
          )} />
          <Route path="/user-management/roles" component={() => (
            <AdminModuleRoute>
              <RolesPage />
            </AdminModuleRoute>
          )} />
          <Route path="/user-management/user-permissions" component={() => (
            <AdminModuleRoute>
              <UserPermissionsPage />
            </AdminModuleRoute>
          )} />
          <Route path="/user-management/process-policies" component={() => (
            <AdminModuleRoute>
              <ProcessPoliciesPage />
            </AdminModuleRoute>
          )} />
          <Route path="/user-management/mapping-center" component={() => (
            <AdminModuleRoute>
              <MappingCenterPage />
            </AdminModuleRoute>
          )} />
          <Route path="/user-management/migration-center" component={() => (
            <AdminModuleRoute>
              <MigrationCenterPage />
            </AdminModuleRoute>
          )} />
          <Route path="/user-management/outbound-webhook" component={() => (
            <AdminModuleRoute>
              <OutboundWebhookPage />
            </AdminModuleRoute>
          )} />
          <Route path="/user-management/demo-data" component={() => (
            <AdminModuleRoute>
              <DemoDataPage />
            </AdminModuleRoute>
          )} />
          <Route path="/user-management/help-feedback" component={() => (
            <AdminModuleRoute>
              <HelpFeedbackPage />
            </AdminModuleRoute>
          )} />
        </Route>
        <Route path="*" component={AuthEntryRedirect} />
      </Router>
        </BrandingProvider>
        </InlineGuidesProvider>
      </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
