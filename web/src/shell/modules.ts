import { TAX_MNGT_PREFIX, isTaxMngtPath } from "./tax-mngt-nav";
import { COLLECTIVE_INVOICING_PREFIX } from "./collective-invoicing-nav";
import { SERIAL_LOT_PREFIX } from "./serial-lot-nav";
import { WMS_PREFIX } from "./wms-nav";
import { ACCT_I_PREFIX } from "./acct-i-nav";
import { ACCT_II_PREFIX, isAcctIIPath } from "./acct-ii-nav";
import { isReviewPurchasesPath, REVIEW_PURCHASES_SUB_BRANCH } from "./review-purchases-nav";
import { isSubBranchPath } from "./sub-branch-nav";
import { setupFeatureTab } from "../shared/moduleSetupScopes";
import { isTenantFeatureEnabled } from "../shared/moduleAccess";
import type { MeData } from "../shared/auth-context";
import { resolveDemoPersonaModules } from "../modules/demo/demoPersonaNav";

export { TAX_MNGT_PREFIX, COLLECTIVE_INVOICING_PREFIX, SERIAL_LOT_PREFIX, WMS_PREFIX, ACCT_I_PREFIX, ACCT_II_PREFIX, isSubBranchPath };

export type ModuleFeature = {
  label: string;
  href: string;
  settingsHref: string;
  /** Path prefix for sidebar sub-branch detection (e.g. /app/after-sales). */
  prefix?: string;
  /** Tenant feature registry code (migration 057 / 187). */
  featureCode?: string;
  /** Hidden from sales team; requires CRM analytics permission. */
  analyticsOnly?: boolean;
  /** Hidden unless user can manage CRM alert rules. */
  managersOnly?: boolean;
  /**
   * Header tab tier. When any feature on a module sets this, unmarked features
   * go to the More menu. Modules with no priorities keep all tabs primary.
   */
  headerPriority?: "primary" | "overflow";
  /** When true, feature stays routable but is omitted from header tabs. */
  headerHidden?: boolean;
};

export type AppModule = {
  id: string;
  label: string;
  href: string;
  basePath: string;
  features: ModuleFeature[];
  /** Sidebar-only branches (not shown in header feature tabs). */
  subBranches?: ModuleFeature[];
};

/** Sidebar shows modules + sub-branches; header shows module label + feature nav for the active branch. */
export const appModules: AppModule[] = [
  {
    id: "dashboard",
    label: "Home",
    href: "/app/dashboard",
    basePath: "/app/dashboard",
    features: [
      { label: "Dashboard", href: "/app/dashboard", settingsHref: "/app/dashboard" },
      { label: "Onboarding", href: "/app/dashboard/onboarding", settingsHref: "/app/dashboard/onboarding" },
      { label: "Recent updates", href: "/app/dashboard/recent-updates", settingsHref: "/app/dashboard/recent-updates" },
      { label: "Operations intel", href: "/app/dashboard?tab=intel", settingsHref: "/app/dashboard" },
      { label: "Period summary", href: "/app/dashboard/period-summary", settingsHref: "/app/reports" },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    href: "/app/reports",
    basePath: "/app/reports",
    features: [
      { label: "Dashboard & charts", href: "/app/reports#reports-bi", settingsHref: "/app/reports" },
      { label: "Catalog", href: "/app/reports#report-catalog", settingsHref: "/app/reports" },
      { label: "Saved Views", href: "/app/reports/saved-views", settingsHref: "/app/reports" },
      {
        label: "Financial Insights",
        href: "/app/finance/acct-i/financial-insights",
        settingsHref: "/app/finance/acct-i/financial-insights",
      },
    ],
  },
  {
    id: "inventory",
    label: "Stock",
    href: "/app/inventory",
    basePath: "/app/inventory",
    features: [
      { label: "Overview", href: "/app/inventory", settingsHref: "/app/inventory", headerPriority: "primary" },
      { label: "Units", href: "/app/inventory/units", settingsHref: "/app/inventory/units", headerPriority: "overflow" },
      { label: "Projects", href: "/app/inventory/projects", settingsHref: "/app/inventory/projects/settings", headerPriority: "overflow" },
      { label: "Departments", href: "/app/inventory/departments", settingsHref: "/app/inventory/departments/settings", headerPriority: "overflow" },
      { label: "Items", href: "/app/inventory/items", settingsHref: "/app/inventory/items/settings", headerPriority: "primary" },
      { label: "Item categories", href: "/app/inventory/item-categories", settingsHref: "/app/inventory/item-categories", headerPriority: "primary" },
      { label: "Stock Movements", href: "/app/inventory/stock-movements", settingsHref: "/app/inventory/stock-movements/settings", headerPriority: "primary" },
      { label: "Stock Adjustments", href: "/app/inventory/stock-adjustments", settingsHref: "/app/inventory/stock-adjustments/settings", headerPriority: "primary" },
      { label: "Stocks Transfer", href: "/app/inventory/stock-entries", settingsHref: "/app/inventory/stock-entries/settings", headerPriority: "primary" },
      { label: "Stock Reconciliation", href: "/app/inventory/stock-reconciliation", settingsHref: "/app/inventory/stock-reconciliation", headerPriority: "overflow" },
      { label: "Inv. Balance by Location", href: "/app/inventory/find-stock", settingsHref: "/app/inventory/find-stock", headerPriority: "primary" },
      { label: "Item Inv. Book (history)", href: "/app/inventory/reports/inv-book", settingsHref: "/app/inventory/reports/inv-book", headerPriority: "overflow" },
      { label: "Stock Ledger", href: "/app/inventory/reports/stock-ledger", settingsHref: "/app/inventory/reports/stock-ledger", headerPriority: "overflow" },
      { label: "Stock Balance", href: "/app/inventory/reports/stock-balance", settingsHref: "/app/inventory/reports/stock-balance", headerPriority: "overflow" },
      { label: "On Hand", href: "/app/inventory/reports/on-hand", settingsHref: "/app/inventory/reports/on-hand", headerPriority: "overflow" },
      { label: "Stock Ageing", href: "/app/inventory/reports/stock-ageing", settingsHref: "/app/inventory/reports/stock-ageing", headerPriority: "overflow" },
      { label: "Price List", href: "/app/inventory/price-lists", settingsHref: "/app/inventory/price-lists", featureCode: "inventory.price_lists", headerPriority: "overflow" },
      { label: "Product Bundles", href: "/app/inventory/product-bundles", settingsHref: "/app/inventory/product-bundles", headerPriority: "overflow" },
    ],
    subBranches: [
      {
        label: "Batch & serial tracking",
        prefix: SERIAL_LOT_PREFIX,
        href: "/app/inventory/serial-lot/registry",
        settingsHref: "/app/inventory/serial-lot/settings",
        featureCode: "inventory.serial_lot",
      },
      {
        label: "Warehouse",
        prefix: WMS_PREFIX,
        href: "/app/inventory/wms/scheduled-receipts",
        settingsHref: "/app/inventory/wms/scheduled-receipts",
        featureCode: "inventory.wms",
      },
    ],
  },
  {
    id: "production",
    label: "Production",
    href: "/app/production",
    basePath: "/app/production",
    features: [
      { label: "Assembly · Recipes", href: "/app/production/assembly/recipes", settingsHref: "/app/production/assembly/recipes", featureCode: "manufacturing.boms", headerPriority: "primary" },
      { label: "Assembly · Jobs", href: "/app/production/assembly/jobs", settingsHref: "/app/production/assembly/jobs", featureCode: "manufacturing.work_orders", headerPriority: "primary" },
      { label: "Cutting · Recipes", href: "/app/production/disassembly/recipes", settingsHref: "/app/production/disassembly/recipes", featureCode: "manufacturing.boms", headerPriority: "primary" },
      { label: "Cutting · Jobs", href: "/app/production/disassembly/jobs", settingsHref: "/app/production/disassembly/jobs", featureCode: "manufacturing.work_orders", headerPriority: "primary" },
      { label: "Recipe · Recipes", href: "/app/production/recipe/recipes", settingsHref: "/app/production/recipe/recipes", featureCode: "manufacturing.boms", headerPriority: "primary" },
      { label: "Recipe · Jobs", href: "/app/production/recipe/jobs", settingsHref: "/app/production/recipe/jobs", featureCode: "manufacturing.work_orders", headerPriority: "primary" },
      { label: "Reports", href: "/app/production/reports", settingsHref: "/app/production/reports", featureCode: "manufacturing.work_orders", headerPriority: "primary" },
      setupFeatureTab("/app/production"),
    ],
  },
  {
    id: "buying",
    label: "Purchase overview",
    href: "/app/buying",
    basePath: "/app/buying",
    features: [
      { label: "Workspace", href: "/app/buying", settingsHref: "/app/buying", headerPriority: "primary" },
      { label: "Expenses", href: "/app/purchases/expenses", settingsHref: "/app/purchases/expenses", featureCode: "finance.expenses", headerPriority: "primary" },
      { label: "Recurring Expenses", href: "/app/purchases/recurring-expenses", settingsHref: "/app/purchases/recurring-expenses", featureCode: "finance.recurring_expenses", headerPriority: "primary" },
      { label: "Reports", href: "/app/buying/reports", settingsHref: "/app/buying", headerPriority: "primary" },
      { label: "Purchase Status", href: "/app/buying/reports/purchase-status", settingsHref: "/app/purchases/purchase-receive/settings" },
      { label: "Pre-Invoicing (Purchases)", href: "/app/purchases/purchase-receive/pre-invoicing", settingsHref: "/app/purchases/purchase-receive/settings" },
      setupFeatureTab("/app/buying"),
    ],
  },
  {
    id: "selling",
    label: "Sale overview",
    href: "/app/selling",
    basePath: "/app/selling",
    features: [
      { label: "Workspace", href: "/app/selling", settingsHref: "/app/selling", headerPriority: "primary" },
      { label: "Reports", href: "/app/selling/reports", settingsHref: "/app/sales/sales/settings", headerPriority: "primary" },
      { label: "Sales Status", href: "/app/selling/reports", settingsHref: "/app/sales/sales/settings" },
      { label: "Receivable Status", href: "/app/selling/reports/receivable-status", settingsHref: "/app/sales/sales/settings" },
      { label: "Commissions", href: "/app/selling/commissions", settingsHref: "/app/selling/commissions" },
      setupFeatureTab("/app/selling"),
    ],
  },
  {
    id: "after_sales",
    label: "After-Sales",
    href: "/app/after-sales/repair-orders",
    basePath: "/app/after-sales",
    features: [
      {
        label: "Repair Orders",
        href: "/app/after-sales/repair-orders",
        settingsHref: "/app/after-sales/repair-orders/settings",
        prefix: "/app/after-sales/repair-orders",
        headerPriority: "primary",
      },
      {
        label: "Status",
        href: "/app/after-sales/repair-orders/status",
        settingsHref: "/app/after-sales/repair-orders/settings",
      },
      {
        label: "Customer Intake",
        href: "/app/after-sales/register-repair",
        settingsHref: "/app/after-sales/repair-orders/settings",
        prefix: "/app/after-sales/register-repair",
        headerPriority: "overflow",
      },
      {
        label: "Intake Status",
        href: "/app/after-sales/register-repair/status",
        settingsHref: "/app/after-sales/repair-orders/settings",
      },
      {
        label: "Parts Consumption",
        href: "/app/after-sales/repair-orders/parts",
        settingsHref: "/app/after-sales/repair-orders/settings",
      },
      {
        label: "Customer Warranty",
        href: "/app/after-sales/warranty",
        settingsHref: "/app/crm/settings/alert-rules",
        headerPriority: "primary",
      },
    ],
  },
  {
    id: "quotation",
    label: "Quotation",
    href: "/app/quotation/quotations",
    basePath: "/app/quotation",
    features: [
      { label: "Quotations", href: "/app/quotation/quotations", settingsHref: "/app/quotation/quotations/settings", headerPriority: "primary" },
      {
        label: "Quote board",
        href: "/app/crm/pipelines/quotations",
        settingsHref: "/app/crm/settings/alert-rules",
      },
      setupFeatureTab("/app/quotation"),
    ],
  },
  {
    id: "sales",
    label: "Sales",
    href: "/app/sales/sales",
    basePath: "/app/sales",
    features: [
      { label: "Sales", href: "/app/sales/sales", settingsHref: "/app/sales/sales/settings", headerPriority: "primary" },
      { label: "Sales categories", href: "/app/sales/sales-categories", settingsHref: "/app/sales/sales-categories", headerPriority: "overflow" },
      {
        label: "New Receivable Payment",
        href: "/app/finance/receivables",
        settingsHref: "/app/finance/official-receipts/settings",
        featureCode: "finance.acct_ii",
        headerPriority: "primary",
      },
      { label: "Retainer Invoices", href: "/app/sales/retainer-invoices", settingsHref: "/app/sales/sales/settings", headerPriority: "primary" },
      { label: "Recurring Invoices", href: "/app/sales/recurring-invoices", settingsHref: "/app/sales/sales/settings", headerPriority: "primary" },
      { label: "Credit Notes", href: "/app/sales/credit-notes", settingsHref: "/app/sales/sales/settings", headerPriority: "primary" },
      { label: "Reports", href: "/app/selling/reports", settingsHref: "/app/sales/sales/settings", headerPriority: "primary" },
      {
        label: "Pre-invoicing",
        href: "/app/sales/sales/pre-invoicing",
        settingsHref: "/app/sales/sales/settings",
      },
      {
        label: "Price batch",
        href: "/app/sales/sales/price-batch",
        settingsHref: "/app/sales/sales/settings",
      },
      { label: "Discount status", href: "/app/sales/reports/discount-status", settingsHref: "/app/sales/sales/settings" },
      { label: "Print slips", href: "/app/sales/reports/print-slips", settingsHref: "/app/sales/sales/settings" },
      { label: "Returns", href: "/app/sales/sales-returns", settingsHref: "/app/sales/sales/settings" },
      { label: "Commissions", href: "/app/sales/commission-rules", settingsHref: "/app/sales/commission-rules?tab=accounting" },
      { label: "SI receipts", href: "/app/sales/reports/si-receipt-status", settingsHref: "/app/sales/sales/settings" },
      { label: "Customer credit", href: "/app/sales/reports/customer-credit-balance", settingsHref: "/app/sales/sales/settings" },
      { label: "Accounts receivable by customer", href: "/app/sales/reports/ar-by-customer", settingsHref: "/app/sales/sales/settings" },
      setupFeatureTab("/app/sales"),
    ],
    subBranches: [
      {
        label: "Combined invoices",
        prefix: COLLECTIVE_INVOICING_PREFIX,
        href: "/app/sales/collective-invoicing/list",
        settingsHref: "/app/sales/sales/settings",
        featureCode: "sales.collective_invoicing",
      },
    ],
  },
  {
    id: "sales_order",
    label: "Sales Order",
    href: "/app/sales-order/sales-orders",
    basePath: "/app/sales-order",
    features: [
      { label: "Sales orders", href: "/app/sales-order/sales-orders", settingsHref: "/app/sales-order/sales-orders/settings", headerPriority: "primary" },
      { label: "Reports", href: "/app/sales-order/reports", settingsHref: "/app/sales-order/sales-orders/settings", headerPriority: "primary" },
      {
        label: "Pick list",
        href: "/app/sales-order/sales-orders/release",
        settingsHref: "/app/sales-order/sales-orders/settings",
      },
      {
        label: "Delivery notes",
        href: "/app/sales-order/delivery-receipts",
        settingsHref: "/app/sales-order/sales-orders/settings",
      },
      { label: "Fulfillment progress", href: "/app/sales-order/reports/fulfillment-progress", settingsHref: "/app/sales-order/sales-orders/settings" },
      { label: "Sales order analysis", href: "/app/sales-order/reports/so-analysis", settingsHref: "/app/sales-order/sales-orders/settings" },
      { label: "Shipment Status", href: "/app/sales-order/reports/shipment-status", settingsHref: "/app/sales-order/sales-orders/settings" },
      { label: "Pending Shipment", href: "/app/sales-order/reports/pending-shipment", settingsHref: "/app/sales-order/sales-orders/settings" },
      { label: "Shipping Order Status", href: "/app/sales-order/reports/shipping-order-status", settingsHref: "/app/sales-order/sales-orders/settings" },
      { label: "Shipping Orders", href: "/app/sales-order/shipping/orders", settingsHref: "/app/sales-order/shipping/orders" },
      { label: "Shipping Rules", href: "/app/sales-order/shipping/rules", settingsHref: "/app/sales-order/shipping/rules" },
      { label: "Delivery Trips", href: "/app/sales-order/shipping/trips", settingsHref: "/app/sales-order/shipping/trips" },
      setupFeatureTab("/app/sales-order"),
    ],
  },
  {
    id: "purchase_request",
    label: "Purchase Request",
    href: "/app/purchase-request/purchase-requests/new",
    basePath: "/app/purchase-request",
    features: [
      { label: "Purchase Request List", href: "/app/purchase-request/purchase-requests", settingsHref: "/app/purchase-request/purchase-requests/settings", headerPriority: "primary" },
      { label: "Status", href: "/app/purchase-request/purchase-requests/status", settingsHref: "/app/purchase-request/purchase-requests/settings" },
      setupFeatureTab("/app/purchase-request"),
    ],
  },
  {
    id: "purchase_order",
    label: "Purchase Order",
    href: "/app/purchase-order/purchase-orders",
    basePath: "/app/purchase-order",
    features: [
      { label: "Purchase orders", href: "/app/purchase-order/purchase-orders", settingsHref: "/app/purchase-order/purchase-orders/settings", headerPriority: "primary" },
      { label: "Reports", href: "/app/buying/reports", settingsHref: "/app/purchase-order/purchase-orders/settings", headerPriority: "primary" },
      {
        label: "RFQ",
        href: "/app/purchase-order/rfq",
        settingsHref: "/app/purchase-order/rfq/settings",
        prefix: "/app/purchase-order/rfq",
      },
      { label: "Returns", href: "/app/purchase-order/purchase-returns", settingsHref: "/app/purchase-order/purchase-orders/settings" },
      { label: "Purchase order analysis", href: "/app/purchase-order/reports/po-analysis", settingsHref: "/app/purchase-order/purchase-orders/settings" },
      { label: "To receive", href: "/app/purchase-order/reports/items-to-receive", settingsHref: "/app/purchase-order/purchase-orders/settings" },
      setupFeatureTab("/app/purchase-order"),
    ],
  },
  {
    id: "purchases",
    label: "Purchases",
    href: "/app/purchases/purchase-receive",
    basePath: "/app/purchases",
    features: [
      { label: "Purchases", href: "/app/purchases/purchase-receive", settingsHref: "/app/purchases/purchase-receive/settings", headerPriority: "primary" },
      {
        label: "New Payable Payment",
        href: "/app/finance/payables",
        settingsHref: "/app/finance/official-receipts/settings",
        featureCode: "finance.acct_ii",
        headerPriority: "primary",
      },
      { label: "Expenses", href: "/app/purchases/expenses", settingsHref: "/app/purchases/expenses", featureCode: "finance.expenses", headerPriority: "primary" },
      { label: "Recurring Expenses", href: "/app/purchases/recurring-expenses", settingsHref: "/app/purchases/recurring-expenses", featureCode: "finance.recurring_expenses", headerPriority: "primary" },
      { label: "Vendor Credits", href: "/app/purchases/vendor-credits", settingsHref: "/app/purchases/vendor-credits/settings", featureCode: "finance.vendor_credits", headerPriority: "primary" },
      { label: "Reports", href: "/app/buying/reports", settingsHref: "/app/purchases/purchase-receive/settings", headerPriority: "primary" },
      {
        label: "Pre-invoicing",
        href: "/app/purchases/purchase-receive/pre-invoicing",
        settingsHref: "/app/purchases/purchase-receive/settings",
      },
      {
        label: "Payment status",
        href: "/app/purchases/purchase-receive/payment-status",
        settingsHref: "/app/purchases/purchase-receive/settings",
      },
      {
        label: "A/P by vendor",
        href: "/app/purchases/purchase-receive/ap-by-vendor",
        settingsHref: "/app/purchases/purchase-receive/settings",
      },
      setupFeatureTab("/app/purchases"),
    ],
  },
  {
    id: "crm",
    label: "CRM",
    href: "/app/crm/dashboard",
    basePath: "/app/crm",
    features: [
      { label: "My pipeline", href: "/app/crm/dashboard", settingsHref: "/app/crm/settings/alert-rules" },
      { label: "Leads dashboard", href: "/app/crm/leads/dashboard", settingsHref: "/app/crm/settings/alert-rules" },
      { label: "Notifications", href: "/app/crm/notifications", settingsHref: "/app/crm/settings/alert-rules" },
      { label: "Follow-up Tasks", href: "/app/crm/follow-up-tasks", settingsHref: "/app/crm/settings/alert-rules" },
      { label: "Leads", href: "/app/crm/leads", settingsHref: "/app/crm/settings/alert-rules" },
      { label: "Clients", href: "/app/crm/clients", settingsHref: "/app/crm/settings/alert-rules" },
      { label: "Opportunities", href: "/app/crm/opportunities", settingsHref: "/app/crm/settings/alert-rules" },
      {
        label: "Quote board",
        href: "/app/crm/pipelines/quotations",
        settingsHref: "/app/crm/settings/alert-rules",
      },
      { label: "Alert Rules", href: "/app/crm/settings/alert-rules", settingsHref: "/app/crm/settings/alert-rules", managersOnly: true },
      {
        label: "Workflows",
        href: "/app/crm/workflows",
        settingsHref: "/app/crm/workflows",
        headerPriority: "overflow",
      },
    ],
  },
  {
    id: "quality",
    label: "Quality",
    href: "/app/quality/ncrs",
    basePath: "/app/quality",
    features: [
      { label: "NCRs", href: "/app/quality/ncrs", settingsHref: "/app/quality/ncrs" },
      { label: "Quality check requests", href: "/app/quality/qc-requests", settingsHref: "/app/quality/ncrs" },
      { label: "CAPA", href: "/app/quality/capa", settingsHref: "/app/quality/ncrs" },
    ],
  },
  {
    id: "support",
    label: "Support",
    href: "/app/support/tickets",
    basePath: "/app/support",
    features: [
      { label: "Tickets", href: "/app/support/tickets", settingsHref: "/app/support/tickets" },
    ],
  },
  {
    id: "services",
    label: "Services",
    href: "/app/services/requests",
    basePath: "/app/services",
    features: [
      { label: "Service Requests", href: "/app/services/requests", settingsHref: "/app/services/requests/settings", headerPriority: "primary" },
      { label: "Service Job Orders", href: "/app/services/jobs", settingsHref: "/app/services/jobs/settings", headerPriority: "primary" },
      { label: "Customer Equipment", href: "/app/services/equipment", settingsHref: "/app/services/equipment/settings", headerPriority: "primary" },
      { label: "Technician Schedule", href: "/app/services/schedule", settingsHref: "/app/services/jobs/settings", headerPriority: "primary" },
      { label: "Service Release", href: "/app/services/releases", settingsHref: "/app/services/releases/settings", headerPriority: "primary" },
      { label: "Service History", href: "/app/services/history", settingsHref: "/app/services/settings", headerPriority: "primary" },
      { label: "Service Reports", href: "/app/services/reports", settingsHref: "/app/services/settings", headerPriority: "primary" },
      { label: "Service Settings", href: "/app/services/settings", settingsHref: "/app/services/settings", headerPriority: "primary" },
    ],
  },
  {
    id: "booking",
    label: "Booking",
    href: "/app/booking/bookings",
    basePath: "/app/booking",
    features: [
      { label: "Calendar", href: "/app/booking/calendar", settingsHref: "/app/booking/calendar" },
      { label: "Bookings", href: "/app/booking/bookings", settingsHref: "/app/booking/bookings" },
      { label: "Resources", href: "/app/booking/resources", settingsHref: "/app/booking/resources" },
      { label: "Services", href: "/app/booking/services", settingsHref: "/app/booking/services" },
    ],
  },
  {
    id: "comms",
    label: "Communications",
    href: "/app/comms/chat",
    basePath: "/app/comms",
    features: [
      { label: "Team Chat", href: "/app/comms/chat", settingsHref: "/app/comms/settings" },
      { label: "Inbox", href: "/app/comms/inbox", settingsHref: "/app/comms/settings" },
      { label: "Sent Documents", href: "/app/comms/sent-documents", settingsHref: "/app/comms/settings" },
      { label: "Settings", href: "/app/comms/settings", settingsHref: "/app/comms/settings" },
    ],
  },
  {
    id: "operations",
    label: "Project Management",
    href: "/app/operations",
    basePath: "/app/operations",
    features: [
      { label: "Work hub", href: "/app/operations", settingsHref: "/app/operations/work-items/settings" },
      { label: "Industry packs", href: "/app/operations/packs", settingsHref: "/app/operations/packs" },
      { label: "Calendar", href: "/app/operations/calendar", settingsHref: "/app/operations/calendar" },
      { label: "Timeline", href: "/app/operations/timeline", settingsHref: "/app/operations/timeline" },
      { label: "Project dashboard", href: "/app/operations/dashboard", settingsHref: "/app/operations/dashboard" },
      { label: "Tasks dashboard", href: "/app/operations/tasks", settingsHref: "/app/operations/dashboard" },
      { label: "Job costing", href: "/app/operations/job-costing", settingsHref: "/app/operations/job-costing" },
      { label: "Automation", href: "/app/operations/automation", settingsHref: "/app/operations/automation" },
    ],
  },
  {
    id: "sop",
    label: "SOP",
    href: "/app/sop",
    basePath: "/app/sop",
    features: [
      { label: "Library", href: "/app/sop", settingsHref: "/app/sop" },
      { label: "Dashboard", href: "/app/sop/dashboard", settingsHref: "/app/sop/dashboard" },
    ],
  },
  {
    id: "cms",
    label: "Pages",
    href: "/app/cms",
    basePath: "/app/cms",
    features: [
      { label: "Pages", href: "/app/cms", settingsHref: "/app/cms/pages/settings" },
      { label: "Articles", href: "/articles", settingsHref: "/app/cms/pages/settings", prefix: "/articles", headerPriority: "primary" },
      { label: "Media", href: "/app/cms/media", settingsHref: "/app/cms/pages/settings" },
      { label: "Redirects", href: "/app/cms/redirects", settingsHref: "/app/cms/pages/settings" },
    ],
  },
  {
    id: "okr",
    label: "OKRs",
    href: "/app/okr",
    basePath: "/app/okr",
    features: [
      { label: "Objectives", href: "/app/okr", settingsHref: "/app/okr" },
      { label: "Dashboard", href: "/app/okr/dashboard", settingsHref: "/app/okr/dashboard" },
    ],
  },
  {
    id: "pos",
    label: "POS",
    href: "/app/pos",
    basePath: "/app/pos",
    features: [
      { label: "Terminal", href: "/app/pos", settingsHref: "/app/pos" },
      { label: "Manage", href: "/app/pos/manage", settingsHref: "/app/pos/manage", managersOnly: true },
      setupFeatureTab("/app/pos"),
    ],
  },
  {
    id: "hr",
    label: "HR & Payroll",
    href: "/app/hr",
    basePath: "/app/hr",
    features: [
      { label: "Overview", href: "/app/hr", settingsHref: "/app/hr", headerHidden: true },
      { label: "Userflow Guides", href: "/app/hr/roadmap", settingsHref: "/app/hr/roadmap", headerHidden: true },
      { label: "Employees", href: "/app/hr/employees", settingsHref: "/app/hr/employees/settings", headerHidden: true },
      { label: "Applicants", href: "/app/hr/applicants", settingsHref: "/app/hr/applicants/settings", headerHidden: true },
      { label: "Clients & sites", href: "/app/hr/clients", settingsHref: "/app/hr/clients", headerHidden: true },
      { label: "Roster", href: "/app/hr/deployments", settingsHref: "/app/hr/deployments", headerHidden: true },
      { label: "Workforce board", href: "/app/hr/workforce", settingsHref: "/app/hr/workforce", headerHidden: true },
      { label: "Contracts & job orders", href: "/app/hr/contracts", settingsHref: "/app/hr/contracts", headerHidden: true },
      { label: "Manpower requests", href: "/app/hr/manpower-requests", settingsHref: "/app/hr/manpower-requests", headerHidden: true },
      { label: "Portal access", href: "/app/hr/clients/portal-access", settingsHref: "/app/hr/clients/portal-access", headerHidden: true },
      { label: "Client time inbox", href: "/app/hr/client-time-inbox", settingsHref: "/app/hr/client-time-inbox", headerHidden: true },
      { label: "Client DTR", href: "/app/hr/attendance/client-dtr", settingsHref: "/app/hr/attendance/client-dtr", headerHidden: true },
      { label: "Client billing", href: "/app/hr/client-billing", settingsHref: "/app/hr/client-billing", headerHidden: true },
      { label: "Offboarding", href: "/app/hr/offboarding", settingsHref: "/app/hr/offboarding", headerHidden: true },
      { label: "Compliance docs", href: "/app/hr/compliance", settingsHref: "/app/hr/compliance", headerHidden: true },
      { label: "Government reports", href: "/app/hr/government-reports", settingsHref: "/app/hr/government-reports", headerHidden: true },
      { label: "Attendance / DTR", href: "/app/hr/attendance", settingsHref: "/app/hr/attendance", headerHidden: true },
      { label: "Leave", href: "/app/hr/leave", settingsHref: "/app/hr/leave", headerHidden: true },
      { label: "Policies & notices", href: "/app/hr/records", settingsHref: "/app/hr/records", headerHidden: true },
      { label: "Absenteeism", href: "/app/hr/absenteeism", settingsHref: "/app/hr/absenteeism", headerHidden: true },
      { label: "Discipline", href: "/app/hr/discipline", settingsHref: "/app/hr/discipline", headerHidden: true },
      { label: "Workplace problems", href: "/app/hr/workplace-problems", settingsHref: "/app/hr/workplace-problems", headerHidden: true },
      { label: "Reports", href: "/app/hr/reports", settingsHref: "/app/hr/reports", headerHidden: true },
      { label: "Hire onboarding", href: "/app/hr/hire-onboarding", settingsHref: "/app/hr/hire-onboarding", headerHidden: true },
      { label: "Evaluations", href: "/app/hr/evaluations", settingsHref: "/app/hr/evaluations", headerHidden: true },
      { label: "Requests", href: "/app/hr/requests", settingsHref: "/app/hr/requests", headerHidden: true },
      { label: "Learning", href: "/app/hr/learning", settingsHref: "/app/hr/learning", headerHidden: true },
      { label: "Pay items", href: "/app/hr/pay-items", settingsHref: "/app/hr/pay-items", headerHidden: true },
      { label: "Payroll", href: "/app/hr/payroll-runs", settingsHref: "/app/hr/payroll-runs", headerHidden: true },
      { label: "13th / Final pay", href: "/app/hr/special-runs", settingsHref: "/app/hr/special-runs", headerHidden: true },
      { label: "Remittances", href: "/app/hr/remittances", settingsHref: "/app/hr/remittances", headerHidden: true },
      { label: "My HR (ESS)", href: "/app/hr/ess", settingsHref: "/app/hr/ess", headerHidden: true },
    ],
  },
  {
    id: "fixed_assets",
    label: "Fixed Assets",
    href: "/app/fixed-assets",
    basePath: "/app/fixed-assets",
    features: [
      { label: "Asset Register", href: "/app/fixed-assets", settingsHref: "/app/fixed-assets" },
    ],
  },
  {
    id: "finance",
    label: "Accounting overview",
    href: "/app/finance",
    basePath: "/app/finance",
    features: [
      { label: "Workspace", href: "/app/finance", settingsHref: "/app/finance/official-receipts/settings", headerPriority: "primary" },
      {
        label: "Bookkeeping",
        href: "/app/finance/bookkeeping",
        settingsHref: "/app/finance/setup",
        featureCode: "finance.acct_i",
        headerPriority: "primary",
      },
      {
        label: "New Receivable Payment",
        href: "/app/finance/receivables",
        settingsHref: "/app/finance/official-receipts/settings",
        featureCode: "finance.acct_ii",
        headerPriority: "primary",
      },
      {
        label: "New Payable Payment",
        href: "/app/finance/payables",
        settingsHref: "/app/finance/official-receipts/settings",
        featureCode: "finance.acct_ii",
        headerPriority: "primary",
      },
      { label: "Banking", href: "/app/finance/banking", settingsHref: "/app/finance/banking", headerPriority: "primary" },
      { label: "Reports", href: "/app/finance/reports", settingsHref: "/app/finance/official-receipts/settings", headerPriority: "primary" },
      { label: "Receipts", href: "/app/finance/official-receipts", settingsHref: "/app/finance/official-receipts/settings" },
      { label: "Vouchers", href: "/app/finance/payment-vouchers", settingsHref: "/app/finance/official-receipts/settings" },
      { label: "Budgets", href: "/app/finance/budgets", settingsHref: "/app/finance/budgets" },
      { label: "BIR Statutory", href: "/app/finance/statutory", settingsHref: "/app/finance/statutory/document-series", featureCode: "finance.statutory_read", headerPriority: "overflow" },
      { label: "Payroll", href: "/app/hr/payroll-runs", settingsHref: "/app/hr/payroll-runs" },
      { label: "Remittances", href: "/app/hr/remittances", settingsHref: "/app/hr/remittances" },
      { label: "Assets", href: "/app/fixed-assets", settingsHref: "/app/fixed-assets" },
      setupFeatureTab("/app/finance"),
    ],
    subBranches: [
      {
        label: "Ledger",
        prefix: ACCT_I_PREFIX,
        href: "/app/finance/acct-i/reports/general-ledger",
        settingsHref: "/app/finance/acct-i/reports/general-ledger",
        featureCode: "finance.acct_i",
      },
      {
        label: "Receivables & payables",
        prefix: ACCT_II_PREFIX,
        href: "/app/finance/receivables",
        settingsHref: "/app/finance/acct-ii/setup",
        featureCode: "finance.acct_ii",
      },
      {
        label: "Taxes",
        prefix: TAX_MNGT_PREFIX,
        href: "/app/quotation/tax-mngt/tax-types",
        settingsHref: "/app/quotation/tax-mngt/tax-types/settings",
        featureCode: "quotation.tax_mngt",
      },
      {
        label: "Supplier payments",
        prefix: REVIEW_PURCHASES_SUB_BRANCH,
        href: "/app/finance/payment-vouchers",
        settingsHref: "/app/finance/official-receipts/settings",
        featureCode: "finance.payment_vouchers",
      },
    ],
  },
  {
    id: "data_center",
    label: "Data Center",
    href: "/app/data-center/ingestion-rules",
    basePath: "/app/data-center",
    features: [
      { label: "Ingestion rules", href: "/app/data-center/ingestion-rules", settingsHref: "/app/data-center/ingestion-rules" },
      { label: "Import inbox", href: "/app/data-center/inbox", settingsHref: "/app/data-center/inbox" },
    ],
  },
  {
    id: "activity_logs",
    label: "Activity Logs",
    href: "/app/activity-logs",
    basePath: "/app/activity-logs",
    features: [
      {
        label: "All activity",
        href: "/app/activity-logs",
        settingsHref: "/app/activity-logs",
      },
      {
        label: "Change log",
        href: "/app/activity-logs/changes",
        settingsHref: "/app/activity-logs/changes",
      },
    ],
  },
  {
    id: "documentation",
    label: "Help & guides",
    href: "/app/documentation",
    basePath: "/app/documentation",
    features: [
      { label: "Help & guides", href: "/app/documentation", settingsHref: "/app/documentation" },
      { label: "Baiko", href: "/app/baiko", settingsHref: "/app/baiko", headerPriority: "primary" },
    ],
  },
  {
    id: "user_management",
    label: "User Management",
    href: "/app/user-management/users",
    basePath: "/app/user-management",
    features: [
      {
        label: "People",
        href: "/app/user-management/users",
        settingsHref: "/app/user-management/users",
        headerPriority: "primary",
      },
      {
        label: "Jobs",
        href: "/app/user-management/roles",
        settingsHref: "/app/user-management/roles",
        headerPriority: "primary",
      },
      {
        label: "Data scopes",
        href: "/app/user-management/user-permissions",
        settingsHref: "/app/user-management/user-permissions",
        headerPriority: "primary",
      },
      {
        label: "Module & Features",
        href: "/app/user-management/tenant-modules",
        settingsHref: "/app/user-management/tenant-modules",
        headerPriority: "primary",
      },
      {
        label: "Process Policies",
        href: "/app/user-management/process-policies",
        settingsHref: "/app/user-management/process-policies",
        featureCode: "process_policies",
      },
      {
        label: "Mapping Center",
        href: "/app/user-management/mapping-center",
        settingsHref: "/app/user-management/mapping-center",
        headerPriority: "overflow",
      },
      {
        label: "Migration Center",
        href: "/app/user-management/migration-center",
        settingsHref: "/app/user-management/migration-center",
        headerPriority: "overflow",
      },
      {
        label: "Outbound webhooks",
        href: "/app/user-management/outbound-webhook",
        settingsHref: "/app/user-management/outbound-webhook",
        headerPriority: "overflow",
      },
      {
        label: "Demo Data",
        href: "/app/user-management/demo-data",
        settingsHref: "/app/user-management/demo-data",
        headerPriority: "overflow",
      },
      {
        label: "Help feedback",
        href: "/app/user-management/help-feedback",
        settingsHref: "/app/user-management/help-feedback",
        headerPriority: "overflow",
      },
      {
        label: "Billing & subscription",
        href: "/app/settings/billing",
        settingsHref: "/app/settings/billing",
        headerPriority: "primary",
      },
      {
        label: "Branding",
        href: "/app/settings/branding",
        settingsHref: "/app/settings/branding",
        headerPriority: "overflow",
      },
    ],
  },
];

export function resolveModule(pathname: string): AppModule | undefined {
  const finance = () => appModules.find((m) => m.id === "finance");

  if (
    isReviewPurchasesPath(pathname) ||
    isTaxMngtPath(pathname) ||
    pathname === "/app/fixed-assets" ||
    pathname.startsWith("/app/fixed-assets/") ||
    pathname === "/app/sales/reports/ar-by-customer" ||
    pathname === "/app/sales/reports/official-receipt-status" ||
    pathname === "/app/sales/reports/si-receipt-status" ||
    pathname === "/app/sales/reports/customer-credit-balance"
  ) {
    return finance();
  }

  if (pathname === "/articles" || pathname.startsWith("/articles/") || pathname === "/app/articles" || pathname.startsWith("/app/articles/")) {
    return appModules.find((m) => m.id === "cms");
  }

  if (pathname.startsWith("/app/settings/billing") || pathname.startsWith("/app/settings/branding")) {
    return appModules.find((m) => m.id === "user_management");
  }

  return appModules.find((m) => pathname === m.basePath || pathname.startsWith(`${m.basePath}/`));
}

function matchesSubBranch(pathname: string, branch: ModuleFeature): boolean {
  if (branch.prefix === REVIEW_PURCHASES_SUB_BRANCH) {
    return isReviewPurchasesPath(pathname);
  }
  if (branch.prefix === ACCT_II_PREFIX) {
    return isAcctIIPath(pathname);
  }
  return (
    branch.href === pathname ||
    branch.settingsHref === pathname ||
    (branch.prefix != null && isSubBranchPath(pathname, branch.prefix))
  );
}

export function resolveSubBranch(module: AppModule, pathname: string): ModuleFeature | undefined {
  return module.subBranches?.find((b) => matchesSubBranch(pathname, b));
}

export function resolveFeature(module: AppModule, pathname: string): ModuleFeature | undefined {
  const exact = (f: ModuleFeature) => f.href === pathname || f.settingsHref === pathname;
  const prefix = (f: ModuleFeature) =>
    (f.prefix != null && isSubBranchPath(pathname, f.prefix)) ||
    (pathname.startsWith(f.href + "/") && f.href !== module.basePath);

  return (
    module.features.find(exact) ??
    module.features.find(prefix) ??
    module.subBranches?.find((b) => matchesSubBranch(pathname, b))
  );
}

export function isFeatureSettings(pathname: string, feature: ModuleFeature): boolean {
  if (feature.settingsHref === feature.href) return false;
  return pathname === feature.settingsHref;
}

export function featureHeaderTitle(feature: ModuleFeature, pathname: string): string {
  return isFeatureSettings(pathname, feature) ? `${feature.label} settings` : feature.label;
}

/** Header tabs: drop redundant New-* shortcuts and report clutter. Always keep Setup. */
export function visibleHeaderFeatures(module: AppModule, me?: MeData | null): ModuleFeature[] {
  if (module.id === "production") return [];
  let features = module.features.filter((feature) => {
    if (feature.headerHidden) return false;
    if (feature.href.endsWith("/setup")) return true;
    if (feature.href.endsWith("/new")) return false;
    if (module.id === "inventory" && feature.href.includes("/reports/")) return false;
    if (module.id === "finance" && feature.href.includes("/reports/")) return false;
    if (feature.featureCode && me) {
      return isTenantFeatureEnabled(me, feature.featureCode, module.id);
    }
    return true;
  });
  if (features.length === 1 && features[0].href === module.href) {
    return [];
  }
  return features;
}

export type HeaderFeatureSplit = {
  primary: ModuleFeature[];
  overflow: ModuleFeature[];
};

/** Max primary header tabs before extras move to the More menu (erp UX simplification). */
export const HEADER_PRIMARY_TAB_CAP = 6;

function capPrimaryHeaderTabs(primary: ModuleFeature[], overflow: ModuleFeature[]): HeaderFeatureSplit {
  if (primary.length <= HEADER_PRIMARY_TAB_CAP) {
    return { primary, overflow };
  }
  const setupTabs = primary.filter((f) => f.href.endsWith("/setup"));
  const rest = primary.filter((f) => !f.href.endsWith("/setup"));
  const room = Math.max(0, HEADER_PRIMARY_TAB_CAP - setupTabs.length);
  return {
    primary: [...rest.slice(0, room), ...setupTabs],
    overflow: [...rest.slice(room), ...overflow],
  };
}

/** Split visible header features into primary tabs vs More menu. */
export function splitHeaderFeatures(module: AppModule, me?: MeData | null): HeaderFeatureSplit {
  const all = visibleHeaderFeatures(module, me);
  const hasExplicit = all.some((f) => f.headerPriority != null);
  const primary = hasExplicit ? all.filter((f) => f.headerPriority === "primary") : all;
  const overflow = hasExplicit ? all.filter((f) => f.headerPriority !== "primary") : [];
  // Services is specified as eight header tabs. Other modules keep the shared cap.
  if (module.id === "services") return { primary, overflow };
  return capPrimaryHeaderTabs(primary, overflow);
}

/** Demo / guest tour view: filtered copy of app modules when a persona is selected. */
export function appModulesForSession(me?: MeData | null): AppModule[] {
  return resolveDemoPersonaModules(appModules, me);
}
