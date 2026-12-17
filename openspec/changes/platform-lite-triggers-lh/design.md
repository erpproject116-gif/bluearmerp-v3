# Design — platform-lite-triggers-lh

## Events

| Event | Emit site | Notes |
|-------|-----------|--------|
| `crm.lead.created` | `crm/leads.go` `createLead` after insert | Payload: lead_id, source, status |
| `quotation.created` | `quotation/quotations.go` after `tx.Commit` | Document quote — not `work_item.quotation_created` |
| `finance.official_receipt.created` | `finance/official_receipts.go` after commit | Maps to AR “payment received” |

## Overdue invoice

Deferred: no scheduled emitter exists. Honesty docs only.

## Emit timing

Always after successful persist/commit so failed transactions do not fire outbound webhooks.
