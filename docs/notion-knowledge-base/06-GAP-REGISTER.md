# Gap register — honest unknowns and conflicts

> Integrity layer. Closed items have evidence in playbooks / addenda / code.

**Last reviewed:** 2026-12-15 (platform L+H lite triggers)

---

## Open (remaining)

| ID | Topic | Notes |
|----|-------|-------|
| — | Ops pack board column keys | Varies by industry pack; not a single global enum |
| — | CAPA update/close API | Still create-only on this branch (documented, product backlog) |
| — | `field_map` consumption in docgen | Stored; generate uses pair helpers |
| — | Overdue-invoice lite trigger | Needs scheduler/job; not in L+H |
| — | Activepieces production cutover | Smoke Step 2 still Blocked |
| — | Public API keys | Not shipped; outbound webhooks + JWT inbound actions only |
| — | Native mobile app | PWA install + push is the product; native deferred |
| — | Low-code app builder | Custom fields exist; builder is not a goal |
| — | E-signature | Attachment vault + SOP live; e-sign glue deferred |

---

## Closed (Passes 1–4)

| ID | Pass | Resolution |
|----|------|------------|
| G-01–G-04 | 1 | Advisory approvals / DR gate / GR on draft |
| G-10–G-11, G-13–G-14, G-18, G-20 | 2 | OR, SI approve, permissions, collective, POS, Mapping |
| G-15–G-17, G-19, G-21–G-24, G-31 | 3 | NCR/CAPA, ops, HR, Data Center, activity, repair, WO, booking group |
| **G-12** | **4** | Shipping + trip status enums (migration `266` + API) |
| **G-30** | **4** | Thin READMEs under `docs/modules/{pos,hr,quality,...}/` |
| **G-32** | **4** | SOP + OKR help sections + group links |
| Lite doc triggers | 2026-12 | `crm.lead.created`, `quotation.created`, `finance.official_receipt.created` |

---

## P3 roadmap (do not sell as live)

Full Groupware · Offline POS · Multi-book depreciation · Vendor portal write · Category item master on forms · In-process mfg QC · Multi-level BOM · WMS pick waves · Dashboard chart/alert depth · CAPA edit/close API · Native app · App builder · E-sign · Public API keys · Activepieces production (until smoke Pass)

---

## Coverage statement

Tracked knowledge gaps G-01–G-32 from this initiative are **closed or documented as intentional product backlog**. Re-open only when product behavior changes.
