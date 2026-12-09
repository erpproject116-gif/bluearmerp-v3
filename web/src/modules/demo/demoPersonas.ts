export type DemoLocale = "en" | "tl";

export type DemoPersonaId = "owner" | "branch_manager" | "cashier_stock_clerk" | "bookkeeper";

export type DemoTourStepKind = "look" | "do" | "see" | "next";

export type DemoTourStep = {
  id: string;
  kind: DemoTourStepKind;
  href: string;
  title: Record<DemoLocale, string>;
  body: Record<DemoLocale, string>;
  cta: Record<DemoLocale, string>;
};

export type DemoPersona = {
  id: DemoPersonaId;
  label: Record<DemoLocale, string>;
  tagline: Record<DemoLocale, string>;
  tryLine: Record<DemoLocale, string>;
  /** Registered routes used in tours + menu filter (must exist in shell/modules.ts). */
  menuHrefPrefixes: string[];
  floorNav: { id: string; label: string; href: string }[];
  tourSteps: DemoTourStep[];
};

/** Canonical demo routes referenced by personas (vitest asserts each is in modules.ts). */
export const DEMO_CANONICAL_ROUTES = {
  dashboard: "/app/dashboard",
  pos: "/app/pos",
  stockOverview: "/app/inventory",
  items: "/app/inventory/items",
  purchaseOrders: "/app/purchase-order/purchase-orders",
  arAging: "/app/finance/reports/ar-aging",
  supplierBills: "/app/purchases/purchase-receive",
  payroll: "/app/hr/payroll-runs",
  receivables: "/app/finance/receivables",
  findStock: "/app/inventory/find-stock",
  stockTransfer: "/app/inventory/stock-entries",
  sellingReports: "/app/selling/reports",
  documentation: "/app/documentation",
} as const;

const sharedDoc = DEMO_CANONICAL_ROUTES.documentation;
const dash = DEMO_CANONICAL_ROUTES.dashboard;

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: "owner",
    label: { en: "Owner", tl: "Owner" },
    tagline: {
      en: "See how the whole business is doing, across all branches.",
      tl: "Tingnan kung kumusta ang buong negosyo, lahat ng branch.",
    },
    tryLine: {
      en: "You will try: today’s sales, who owes you, what to reorder",
      tl: "Susubukan mo: sales ngayon, sino ang may utang, ano ang kailangan i-reorder",
    },
    menuHrefPrefixes: [
      dash,
      "/app/reports",
      "/app/selling",
      "/app/sales",
      "/app/sales-order",
      "/app/finance",
      "/app/inventory",
      "/app/buying",
      "/app/purchase-order",
      "/app/purchase-request",
      "/app/purchases",
      DEMO_CANONICAL_ROUTES.pos,
      "/app/hr",
      sharedDoc,
      "/app/settings/billing",
    ],
    floorNav: [
      { id: "home", label: "Home", href: dash },
      { id: "sell", label: "Sales", href: DEMO_CANONICAL_ROUTES.sellingReports },
      { id: "stock", label: "Stock", href: DEMO_CANONICAL_ROUTES.findStock },
      { id: "help", label: "Help", href: sharedDoc },
    ],
    tourSteps: [
      {
        id: "owner-look-sales",
        kind: "look",
        href: dash,
        title: { en: "Look at today’s sales", tl: "Tingnan ang sales ngayon" },
        body: {
          en: "Open Dashboard and scan the sales cards and chart — all sample data.",
          tl: "Buksan ang Dashboard at tingnan ang sales cards at chart — sample data lahat.",
        },
        cta: { en: "Open Dashboard", tl: "Buksan ang Dashboard" },
      },
      {
        id: "owner-do-ar",
        kind: "do",
        href: DEMO_CANONICAL_ROUTES.arAging,
        title: { en: "See who owes you", tl: "Tingnan kung sino ang may utang" },
        body: {
          en: "Open AR aging and open a late invoice row.",
          tl: "Buksan ang AR aging at tingnan ang late na invoice.",
        },
        cta: { en: "Open AR aging", tl: "Buksan ang AR aging" },
      },
      {
        id: "owner-see-reorder",
        kind: "see",
        href: DEMO_CANONICAL_ROUTES.findStock,
        title: { en: "Check what is running low", tl: "Tingnan kung ano ang paubos" },
        body: {
          en: "Use stock on hand to spot items below reorder level.",
          tl: "Gamitin ang stock on hand para makita ang items na kailangan i-reorder.",
        },
        cta: { en: "View low stock", tl: "Tingnan ang low stock" },
      },
      {
        id: "owner-next-po",
        kind: "next",
        href: DEMO_CANONICAL_ROUTES.purchaseOrders,
        title: { en: "Plan what to buy next", tl: "Planuhin ang bibilhin" },
        body: {
          en: "Glance at open purchase orders — that is how you restock across branches.",
          tl: "Tingnan ang open purchase orders — ganiyan mag-restock sa mga branch.",
        },
        cta: { en: "Open purchase orders", tl: "Buksan ang PO" },
      },
    ],
  },
  {
    id: "branch_manager",
    label: { en: "Branch manager", tl: "Branch manager" },
    tagline: {
      en: "Run one branch: staff, stock and the day’s takings.",
      tl: "Patakbuhin ang isang branch: staff, stock, at kita ng araw.",
    },
    tryLine: {
      en: "You will try: branch sales, low stock, a stock transfer",
      tl: "Susubukan mo: sales ng branch, low stock, stock transfer",
    },
    menuHrefPrefixes: [
      dash,
      "/app/selling",
      "/app/sales",
      "/app/inventory",
      DEMO_CANONICAL_ROUTES.pos,
      sharedDoc,
    ],
    floorNav: [
      { id: "home", label: "Home", href: dash },
      { id: "sell", label: "Sales", href: DEMO_CANONICAL_ROUTES.sellingReports },
      { id: "stock", label: "Stock", href: DEMO_CANONICAL_ROUTES.findStock },
      { id: "help", label: "Help", href: sharedDoc },
    ],
    tourSteps: [
      {
        id: "bm-look-sales",
        kind: "look",
        href: DEMO_CANONICAL_ROUTES.sellingReports,
        title: { en: "Look at branch sales", tl: "Tingnan ang sales ng branch" },
        body: {
          en: "Open sale overview reports and filter to your branch in sample data.",
          tl: "Buksan ang sale overview reports at tingnan ang branch mo sa sample data.",
        },
        cta: { en: "Open sales reports", tl: "Buksan ang sales reports" },
      },
      {
        id: "bm-do-low",
        kind: "do",
        href: DEMO_CANONICAL_ROUTES.findStock,
        title: { en: "Find low stock", tl: "Hanapin ang low stock" },
        body: {
          en: "Check on-hand quantities before the shelves run empty.",
          tl: "Tingnan ang on-hand bago maubos ang shelf.",
        },
        cta: { en: "Stock on hand", tl: "Stock on hand" },
      },
      {
        id: "bm-see-transfer",
        kind: "see",
        href: DEMO_CANONICAL_ROUTES.stockTransfer,
        title: { en: "Track a stock transfer", tl: "Subaybayan ang stock transfer" },
        body: {
          en: "Open stock transfers — sample rows show goods in transit between branches.",
          tl: "Buksan ang stock transfers — may sample rows ng goods sa pagitan ng branch.",
        },
        cta: { en: "Open transfers", tl: "Buksan ang transfers" },
      },
      {
        id: "bm-next-dashboard",
        kind: "next",
        href: dash,
        title: { en: "Back to your branch home", tl: "Bumalik sa home ng branch" },
        body: {
          en: "Dashboard lists what needs attention today for your branch.",
          tl: "Sa Dashboard makikita kung ano ang kailangan ng pansin ngayon sa branch.",
        },
        cta: { en: "Go to Dashboard", tl: "Pumunta sa Dashboard" },
      },
    ],
  },
  {
    id: "cashier_stock_clerk",
    label: { en: "Cashier or stock clerk", tl: "Cashier o stock clerk" },
    tagline: {
      en: "Ring up sales and keep the shelves counted.",
      tl: "Mag-ring ng sales at panatilihing tama ang bilang sa shelf.",
    },
    tryLine: {
      en: "You will try: a counter sale, receiving goods, a stock count",
      tl: "Susubukan mo: counter sale, receive ng goods, stock count",
    },
    menuHrefPrefixes: [
      dash,
      DEMO_CANONICAL_ROUTES.pos,
      DEMO_CANONICAL_ROUTES.stockOverview,
      DEMO_CANONICAL_ROUTES.items,
      "/app/purchases",
      sharedDoc,
    ],
    floorNav: [
      { id: "sell", label: "Sell", href: DEMO_CANONICAL_ROUTES.pos },
      { id: "stock", label: "Stock", href: DEMO_CANONICAL_ROUTES.findStock },
      { id: "items", label: "Items", href: DEMO_CANONICAL_ROUTES.items },
      { id: "help", label: "Help", href: sharedDoc },
    ],
    tourSteps: [
      {
        id: "cs-look-pos",
        kind: "look",
        href: DEMO_CANONICAL_ROUTES.pos,
        title: { en: "Ring up a counter sale", tl: "Mag-counter sale" },
        body: {
          en: "Open POS and walk through a sample cart — cash or GCash, your pick.",
          tl: "Buksan ang POS at subukan ang sample cart — cash o GCash, pili ka.",
        },
        cta: { en: "Open POS", tl: "Buksan ang POS" },
      },
      {
        id: "cs-do-receive",
        kind: "do",
        href: DEMO_CANONICAL_ROUTES.supplierBills,
        title: { en: "Receive goods", tl: "Receive ng goods" },
        body: {
          en: "Open purchase receive and see how incoming stock updates counts.",
          tl: "Buksan ang purchase receive at tingnan kung paano tumataas ang stock.",
        },
        cta: { en: "Open receiving", tl: "Buksan ang receiving" },
      },
      {
        id: "cs-see-items",
        kind: "see",
        href: DEMO_CANONICAL_ROUTES.items,
        title: { en: "Check item master", tl: "Tingnan ang items" },
        body: {
          en: "Browse items — barcodes and units match what you scan at the counter.",
          tl: "Tingnan ang items — barcode at unit pareho sa counter.",
        },
        cta: { en: "Open items", tl: "Buksan ang items" },
      },
      {
        id: "cs-next-stock",
        kind: "next",
        href: "/app/inventory/stock-adjustments",
        title: { en: "Count stock", tl: "Mag-stock count" },
        body: {
          en: "Stock adjustments are where you post a physical count vs system qty.",
          tl: "Sa stock adjustments mo ipo-post ang physical count vs system qty.",
        },
        cta: { en: "Stock adjustments", tl: "Stock adjustments" },
      },
    ],
  },
  {
    id: "bookkeeper",
    label: { en: "Bookkeeper", tl: "Bookkeeper" },
    tagline: {
      en: "Keep the money records straight: bills, payments and payroll.",
      tl: "Ayusin ang records ng pera: bills, bayad, at payroll.",
    },
    tryLine: {
      en: "You will try: a supplier bill, a customer payment, payslips",
      tl: "Susubukan mo: supplier bill, customer payment, payslips",
    },
    menuHrefPrefixes: [
      dash,
      "/app/purchases",
      "/app/finance",
      "/app/hr",
      sharedDoc,
    ],
    floorNav: [
      { id: "home", label: "Home", href: dash },
      { id: "bills", label: "Bills", href: DEMO_CANONICAL_ROUTES.supplierBills },
      { id: "ar", label: "AR", href: DEMO_CANONICAL_ROUTES.receivables },
      { id: "help", label: "Help", href: sharedDoc },
    ],
    tourSteps: [
      {
        id: "bk-look-bill",
        kind: "look",
        href: DEMO_CANONICAL_ROUTES.supplierBills,
        title: { en: "Open a supplier bill", tl: "Buksan ang supplier bill" },
        body: {
          en: "Supplier bills (purchase receive) show what you owe vendors in sample data.",
          tl: "Sa supplier bills (purchase receive) makikita ang utang sa vendor sa sample data.",
        },
        cta: { en: "Supplier bills", tl: "Supplier bills" },
      },
      {
        id: "bk-do-payment",
        kind: "do",
        href: DEMO_CANONICAL_ROUTES.receivables,
        title: { en: "Record a customer payment", tl: "Mag-record ng customer payment" },
        body: {
          en: "Receivables is where customer collections knock down open invoices.",
          tl: "Sa receivables mo ire-record ang collections ng customer.",
        },
        cta: { en: "Receivables", tl: "Receivables" },
      },
      {
        id: "bk-see-aging",
        kind: "see",
        href: DEMO_CANONICAL_ROUTES.arAging,
        title: { en: "Review AR aging", tl: "Tingnan ang AR aging" },
        body: {
          en: "Aging shows who is late — sample rows include overdue balances.",
          tl: "Sa aging makikita kung sino ang late — may overdue sa sample data.",
        },
        cta: { en: "AR aging", tl: "AR aging" },
      },
      {
        id: "bk-next-payroll",
        kind: "next",
        href: DEMO_CANONICAL_ROUTES.payroll,
        title: { en: "Preview payroll", tl: "Tingnan ang payroll" },
        body: {
          en: "Open payroll runs to see payslip totals on seeded employees.",
          tl: "Buksan ang payroll runs para makita ang payslip sa sample employees.",
        },
        cta: { en: "Payroll runs", tl: "Payroll runs" },
      },
    ],
  },
];

export function getDemoPersona(id: DemoPersonaId): DemoPersona {
  const found = DEMO_PERSONAS.find((p) => p.id === id);
  if (!found) throw new Error(`Unknown demo persona: ${id}`);
  return found;
}

export const DEMO_PERSONA_LIST = DEMO_PERSONAS;