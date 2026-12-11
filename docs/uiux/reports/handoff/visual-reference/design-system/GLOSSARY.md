# Plain-language glossary (Simple mode labels)

<!-- nav-keep-as-is -->
> **Navigation is kept as-is (owner decision, 10 Dec 2026).** The app's existing sidebar, header (top bar) and header sub-navigation stay exactly as they are. Never modify nav/shell components (`web/src/shell/**`, `App.tsx`, `routes/**`, `branding-shell.css`, `theme.css`, `shared/branding/**`, `ModuleAccessGate.tsx`). Redesign **only the content area** inside `<main>`. Where a mockup shows a new nav (sidebar, top bar, bottom tabs, Simple|Full pill, module switcher), the code keeps the existing one. Spec: `design-system/EXISTING-NAV-KEEP-AS-IS.md`.

<!-- master-switch-default-off -->
> **Master switch for Simple view (owner decision, 10 Dec 2026: "We should have a master switch to enable simple view, do not set simple view by default").** ONE app-wide switch "Enable Simple view", **default OFF** for every user (existing, new and the demo persona). OFF = Full view = today's screens, exactly as today. No per-page Simple/Full toggles (removed). The switch lives in the content-area **Customize Home** panel (`web/src/modules/dashboard/HomeCustomizePanel.tsx`, `/app/dashboard`), saved per user **on the server** (`public.users.simple_view_enabled boolean not null default false`, self-only `GET/PATCH /api/v1/users/me/ui-preferences`, owner [pt555u] 10 Dec 2026: follows the user across devices); localStorage `bluearm.uiMode.simpleViewEnabled:${tenantId}:${userId}` is only a cache/offline fallback; server wins on load. Simple-only layouts, labels and "runs on open" behaviour apply **only** when the switch is ON. Spec: `master-switch/MASTER-SWITCH.md`.

Rule: the Simple label is what the user sees. The current term stays available as a hint ("?" or small grey text) and in Full mode, so accountants and BIR documents keep their exact words. Taglish lines are optional helper text; reviewers are John and the product owner (optional for trivial lines).
Source of "current term": labels in `web/src/shell/modules.ts`, `navGroups.ts` and page headings, 9 Dec 2026.

| Current term (today) | Simple-mode label | Short help (English) | Optional Taglish helper |
|---|---|---|---|
| Accounts receivable / AR / Receivable Status | Customers owe you | Money customers still have to pay you | Mga utang ng customer sa'yo |
| Accounts payable / AP / Payable Status | You owe suppliers | Bills you still have to pay | Mga babayaran mo sa supplier |
| AR aging / AP aging | How late are payments | Unpaid bills grouped by how many days late | Gaano na katagal hindi bayad |
| Sales (document) / Sales Invoice / SI | Sales invoice | The bill you give a customer | Resibo/billing sa customer |
| New Receivable Payment / Official Receipt / OR | Record a payment from a customer | Log money you received and print the OR | I-record ang bayad ng customer |
| Payment Voucher / PV | Pay a supplier | Log money you paid out | Bayad sa supplier |
| Supplier Invoice / Purchases / Purchase Receive | Supplier bill | The bill a supplier gave you | Billing galing supplier |
| Pre-Invoicing | Delivered but not billed yet | Items delivered that still need an invoice | Na-deliver pero wala pang invoice |
| Quotation | Price quote | Prices you offer before the customer orders | Presyo bago mag-order |
| Sales Order / SO | Customer order | What the customer confirmed they will buy | Order ng customer |
| Delivery Receipt / DR | Delivery | Proof the goods reached the customer | Patunay na na-deliver |
| Purchase Request / PR | Request to buy | Staff asks permission to buy something | Hiling na bumili |
| Purchase Order / PO | Order to supplier | What you asked the supplier to deliver | Order sa supplier |
| Goods Receipt / GR / To receive | Receive delivery | Count what arrived from the supplier | Bilangin ang dumating |
| RFQ / Supplier Quotation | Ask suppliers for prices | Compare supplier prices before ordering | Magtanong ng presyo |
| Vendor Credit / Credit Note / CN | Return credit | Money taken off a bill because of a return or discount | Bawas sa bill dahil sa return |
| Retainer Invoice | Advance payment bill | Bill for money paid before work or delivery | Paunang bayad |
| Collective invoicing | One bill for many deliveries | Combine several deliveries into one invoice | Isang bill para sa maraming delivery |
| Stock Entry / Stocks Transfer | Move stock between branches | Send items from one branch or warehouse to another | Ilipat ang stock |
| Stock Adjustment | Fix stock count | Correct the system count to match the shelf | Itama ang bilang |
| Stock Reconciliation | Stock count | Count everything and compare to the system | Bilangan ng stock |
| Inv. Balance by Location / On Hand / Stock Balance | Stock on hand | How many you have, per branch | Ilan ang natitira |
| Item Inv. Book / Stock Ledger | Item history | Every in and out for one item | Lahat ng pasok at labas |
| Stock Ageing | Slow-moving stock | Items that have not sold for a long time | Matagal nang hindi nabebenta |
| UoM / Units | Units (pc, sack, box) | How you count the item | Sukat o bilang |
| Lot / Serial | Batch / Serial number | Track expiry batches or individual units | Batch o serial |
| Price List | Price lists (retail, wholesale, VIP) | Different prices for different customers | Ibang presyo para sa iba't ibang customer |
| Partner / Customers & vendors | Customers and suppliers | People and stores you sell to or buy from | |
| CEO (partner column) | Owner / contact person | Who you talk to | |
| TIN | TIN (tax ID) | BIR tax number | |
| Tax type / VAT inc / VAT exc / non-VAT | Price includes VAT / VAT added on top / No VAT | How VAT is shown on the bill | |
| EWT / Withholding tax / 2307 | Tax the customer keeps (2307) | Customer pays this to BIR for you and gives you Form 2307 | Kinaltas na tax (may 2307) |
| Journal Entry / JE | Manual accounting entry | Accountant-only adjustment to the books | Para sa accountant |
| Chart of Accounts / COA | List of accounts | Categories your money is sorted into | |
| GL / General ledger | Full books | Every entry in every account | |
| Trial balance | Balance check | Confirms the books add up | |
| P&L / Income statement | Profit and loss | Did you earn more than you spent | Kumita ba o nalugi |
| Balance sheet | What you own and owe | | |
| Cash flow statement | Where cash came from and went | | |
| Bank reconciliation | Match bank statement | Tick off each bank line against your records | |
| Fiscal year / period | Accounting year / month | | |
| Posting / Post | Record in the books | Makes it final in the accounts | |
| Void | Cancel (keep in history) | | |
| Draft | Not final yet | | |
| Progress status / Load slip | Next step | Shown by the Document trail | |
| DTR | Time records (DTR) | Clock-in and clock-out per employee | |
| Pay items | Pay add-ons and deductions | Allowances, overtime, loans | |
| Payroll run | Pay employees | Compute pay for a cutoff | Sahod |
| 13th / Final pay | 13th month and final pay | | |
| Remittances | Government contributions (SSS, PhilHealth, Pag-IBIG, BIR) | | |
| Government reports / BIR Statutory | Government forms | | |
| ESS / My HR | My payslips and leave | Employee self-service | |
| Manpower requests / Clients & sites / Roster | Staffing (agency) | Only shown when the agency module is on | |
| CRM / Leads / Opportunities / Pipeline | Customers & leads / New leads / Deals | | |
| Follow-up Tasks | To-do follow-ups | | |
| NCR / CAPA | Quality problems / Fix plan | | |
| SOP | How-to guides for staff | | |
| OKRs | Goals | | |
| Fixed Assets / Asset Register | Equipment and property | Things you own that last years | |
| Depreciation | Value used up | | |
| Data Center / Ingestion rules | Import from files | | |
| Activity Logs / Change logs | Who did what | | |
| Saved Views | Saved reports | | |
| Operations intel | Things to check today | | |
| POS Terminal | Counter (POS) | | Kaha |
| Close shift / Cash drawer | Close the counter / Cash in drawer | Count cash and end your shift | |
| F2 to create (empty grid text) | Add your first … | | |
