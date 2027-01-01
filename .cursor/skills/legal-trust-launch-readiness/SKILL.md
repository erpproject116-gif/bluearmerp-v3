---
name: legal-trust-launch-readiness
description: Use when planning, building, launching or retrofitting a website, web app or mobile app that must be legally safer, accessible and trustworthy: policies, consent, cookies, claims, accessibility.
---

# Legal, trust and launch readiness

Make a website, web app or mobile app legally safer, accessible and trustworthy across its whole life: project planning, architecture and data planning, build, and a pre-launch audit. A retrofit mode covers sites that are already live.

This skill gives compliance guidance, not legal advice. Laws change and depend on facts. Every policy it drafts must be reviewed by a qualified lawyer in the relevant country before publishing.

## Hard rules

1. **Never invent facts.** No made-up business names, registration numbers, addresses, phone numbers, DPO names, reviews, testimonials, client logos, user counts, awards, certifications, security claims ("bank-grade", "ISO certified") or legal statements. Use bracketed placeholders such as `[BUSINESS REGISTRATION NO.]`, `[DPO EMAIL]`, `[RETENTION PERIOD]` and list every placeholder that still needs filling.
2. **Never say a site is "fully compliant", "legally safe" or "lawsuit-proof".** Say what was checked, what passed, what failed and what was not checked.
3. **Always add a lawyer-review note** to every drafted policy and to every audit report.
4. **No dark patterns in consent.** No pre-ticked boxes, no "accept" without an equally easy "reject", no consent bundled into unrelated terms, no nagging, no hiding the privacy-friendly choice. The Philippine privacy regulator lists these as deceptive design patterns that can make consent invalid.
5. **Collect only what is needed** for a stated purpose. If a field is not needed, remove it or make it optional and say why it is asked.
6. **Do not delete or rewrite existing legal text silently.** In retrofit mode, propose changes as a diff or list and keep the old version.
7. **Cite sources** for legal points from `references/jurisdiction-triggers.md`, and mark anything unverified as "confirm with lawyer".

## Pick the mode

| Situation | Start at |
|---|---|
| New project, idea or spec stage | Phase 1 |
| Architecture, data model or vendor choices being made | Phase 2 |
| Pages, forms and features being built | Phase 3 |
| Ready to launch or publish | Phase 4 |
| Existing live site or app | Phase 5 (retrofit), then Phase 4 |

Carry forward the outputs of earlier phases (data map, trigger table, risk register). If they do not exist, rebuild a short version first.

## Phase 1 - Plan: data map, jurisdiction triggers, risk register

1. **Describe the product in 5 lines:** who runs it, what it does, who uses it (consumers, businesses, job applicants, employees, children), where users are, and whether it sells, books, subscribes or takes payment.
2. **Build a data map.** One row per collection point (form, sign-up, upload, cookie, SDK, log, integration):

   | Collection point | Data fields | Whose data | Purpose | Lawful basis | Where stored | Shared with / vendor | Retention | Sensitive? | Minors? |
   |---|---|---|---|---|---|---|---|---|---|

   Include hidden collection: analytics, pixels, error logging, chat widgets, embedded videos and maps, server logs with IP addresses.
3. **Mark sensitive data.** In the Philippines this includes health, government ID numbers, and information about age, marital status, education and similar. Also flag resumes, ID uploads, photos of people, precise location, payment data and children's data.
4. **Run the jurisdiction triggers** in `references/jurisdiction-triggers.md`. Philippines rules apply first for a Philippine business. Add other regimes only when their trigger is met (for example EU users, selling to California, children in the US, EU consumers for accessibility).
5. **Start the risk register:**

   | ID | Risk | Area | Severity | Evidence / reason | Fix | Owner | Status |
   |---|---|---|---|---|---|---|---|

6. **Plan the trust basics early:** which policy pages are needed, who is the privacy contact or DPO, whether registration with the privacy regulator is required, and what business details must be shown.

Output: data map, trigger table result, risk register, list of required pages.

## Phase 2 - Architecture: privacy and trust by design

Decide and record each item. Default to the privacy-friendliest option that still meets the purpose.

- **Lawful basis per purpose.** Consent is only one basis. Contract, legal obligation and legitimate interest may fit better; do not ask for consent where it is not the basis, because consent can be withdrawn.
- **Data minimization.** Drop unneeded fields, make optional fields optional, avoid collecting ID documents unless required, and avoid free-text fields that invite sensitive data.
- **Consent management.** If non-essential cookies, analytics, pixels or marketing tags are used, load them only after consent where consent is required, store the choice with a timestamp and version, and offer a "Cookie settings" link to change it. Reject must be as easy as accept.
- **Retention and deletion.** Set a retention period per data type, automate deletion or anonymization, and cover backups and logs.
- **Data subject rights.** Provide a request channel (email or form), identity verification that does not collect extra data, and a way to export, correct and delete. Keep a request log.
- **Vendor and processor list.** Hosting, email, analytics, payments, CRM, AI APIs, storage. Record what data each receives, where it is hosted, and whether a data processing agreement exists. The business stays accountable for data it hands to vendors.
- **Security.** HTTPS everywhere, security headers, hashed passwords, access control by role, tenant isolation for multi-tenant apps, encryption at rest where feasible, dependency updates, no secrets in the client.
- **Logging.** Log security events without storing passwords, tokens or full payment data. Limit log retention.
- **Breach readiness.** A written incident plan: who decides, how to contain, how to assess harm, and the notification clock (in the Philippines, notify the regulator and affected people within 72 hours of knowledge when the breach meets the notification conditions).
- **Payments.** Prefer a hosted checkout or payment provider fields so card data never touches your servers. Record the PCI DSS scope that remains.
- **Minors.** If children may use the product, plan age-appropriate notices, high privacy defaults and parent or guardian involvement where risk is higher.
- **AI features.** If personal data goes to AI services or AI makes decisions about people, record it, disclose it, minimize inputs, and allow human review of significant automated decisions.
- **Mobile apps.** Plan permission prompts only when needed, in-app account deletion if accounts can be created, and the store privacy labels / data safety form based on the data map.

Output: architecture decision notes added to the project docs, updated data map and risk register.

## Phase 3 - Build: pages, consent, accessibility

**Required pages and components** (templates in `references/policy-templates.md`):

- Privacy notice, linked in the footer of every page and beside every form that collects personal data.
- Terms and conditions, if users create accounts, buy, book, post content or use a service.
- Cookie policy, if any non-essential cookies, storage or trackers are used.
- Refund, returns or cancellation policy, if anything is sold, booked, registered for a fee or subscribed.
- Business details: registered or business name, physical address, phone number and email. For Philippine e-retailers selling through their own site, the Internet Transactions Act requires the name, physical address and contact details (mobile or landline number and email) on the homepage.
- Contact and complaint channel; a way to exercise privacy rights.
- Accessibility statement (recommended).
- Footer links to all of the above.

**Forms:**
- Show a short privacy note near the submit button: what is collected, why, and a link to the privacy notice.
- Ask for marketing consent separately with an unticked checkbox. Never make it a condition of the service.
- Label every field visibly; mark required fields; show errors in text next to the field.
- Use the right input types and `autocomplete` attributes.

**Cookie banner logic:**
1. Before any choice, load only strictly necessary cookies and storage.
2. If only necessary cookies are used, no banner is needed; still disclose them in the privacy or cookie notice.
3. If non-essential cookies or trackers are used, show a banner with "Accept", "Reject" and "Settings" at the same level, with equal visual weight.
4. Store the choice; do not re-ask on every page; allow changes later.
5. Embeds that set cookies or track (videos, maps, social feeds, chat widgets) load only after consent or after the user clicks a placeholder.

**Accessibility (target WCAG 2.2 AA):**
- Text alternatives for meaningful images; empty `alt=""` for decorative ones.
- Contrast at least 4.5:1 for normal text and 3:1 for large text and UI parts.
- Full keyboard access with a visible focus indicator that is not hidden by sticky headers or banners.
- Clear, descriptive button and link labels ("Send application", not "Submit" or "Click here").
- Page language set, one main heading, landmarks, skip link.
- Forms usable by keyboard and screen reader; errors identified in text.
- Target size at least 24 by 24 CSS pixels; no drag-only actions; no cognitive tests for login.
- Respect reduced motion; captions for video.

**Content honesty:** review all claims, reviews, badges and logos with `references/claims-and-reviews.md`. Check every image and asset with `references/image-asset-rights.md`.

## Phase 4 - Pre-launch audit

1. Run the scanner on the homepage and each key page (forms, checkout, sign-up, pricing):

   ```bash
   python3 scripts/legal_trust_scan.py https://example.com https://example.com/contact --out legal-scan --follow-policies
   ```

   It writes `legal-scan/scan.json` and `legal-scan/scan.md`: cookies before consent, consent banner buttons, third-party domains, forms and labels, missing alt text, unnamed buttons, policy links and whether they load, security headers, and axe-core results when axe is available.
2. Do the manual checks in `references/audit-checklist.md`. The scanner cannot judge whether policy text is true, whether claims are supported, whether image rights exist, or whether business details are real.
3. Check every page in the checklist, on desktop and phone widths.
4. Update the risk register and write the report in the format below.

### Severity scheme

| Severity | Meaning | Examples |
|---|---|---|
| **Blocker** | Must be fixed before launch; legal exposure or serious harm to users | No privacy notice while collecting personal data; fake reviews; invented business details; exposed personal data; checkout over HTTP |
| **High** | Fix before launch or within days; clear legal or trust risk | Trackers before consent; accept-only cookie banner; pre-ticked marketing box; unsupported claims; images without rights; missing terms for paid service; serious accessibility failures in forms |
| **Medium** | Fix soon after launch; moderate risk | Missing cookie policy; missing alt text; unlabeled fields; missing refund policy where sales happen; third-party embeds not disclosed |
| **Low** | Improvement | Missing security headers; vague link text; missing accessibility statement; minor landmark issues |

### Audit report format

```markdown
# Legal, trust and accessibility audit - [SITE / APP] - [DATE]

Scope: [pages/app screens checked]   Mode: [pre-launch / retrofit]
Jurisdictions considered: [Philippines, ...]

## Summary
- Blockers: N | High: N | Medium: N | Low: N
- Launch recommendation: [do not launch until blockers fixed / can launch with fixes scheduled]

## Findings
| ID | Severity | Area | Finding | Evidence | Fix | Owner |
|---|---|---|---|---|---|---|

## Checklist results
| Item | Result (pass/fail/n.a./not checked) | Evidence |
|---|---|---|

## Placeholders still to fill
- [BUSINESS REGISTRATION NO.] ...

## Not checked
- ...

## Lawyer review
This audit is compliance guidance, not legal advice. Have a qualified lawyer review the policies and findings before launch.
```

## Phase 5 - Retrofit mode (existing live sites)

1. **Inventory first.** Crawl or list all pages, forms, scripts, embeds, policies and third-party tools. Run the scanner on the homepage and key pages.
2. **Do not break what works.** Keep URLs of existing policy pages; if a policy changes, keep the old version and show the effective date.
3. **Prioritize:** blockers first (missing privacy notice, fake reviews, exposed data, invented details), then consent and tracking, then accessibility, then polish.
4. **Propose, then change.** Present a change list with severity and evidence. Remove fake reviews or unsupported claims only with the owner's agreement, and record what was removed.
5. **Check tracking tags in tag managers** and plugins, not only in the code.
6. **Re-run Phase 4** after fixes and compare before and after.

## Done definition

The work is done only when all of these are true:

- A data map exists and every collection point has a purpose, basis, retention and vendor.
- Jurisdiction triggers were checked and recorded.
- Required pages exist, are linked in the footer, load correctly, and contain no unfilled placeholders other than those listed for the owner.
- No invented business details, reviews, certifications or claims remain.
- Forms collect only necessary data, show a privacy note, and have no pre-ticked marketing consent.
- Non-essential cookies and trackers do not load before consent where consent is required; reject is as easy as accept.
- WCAG 2.2 AA checks were run (automated plus keyboard and screen-reader spot checks) and failures are fixed or logged with a reason.
- Image and asset rights are recorded.
- Breach plan, rights-request process, retention and vendor list exist.
- The audit report is written in the format above, lists what was not checked, and includes the lawyer-review note.
- No blocker remains open; every high item is fixed or has an owner and date.

## References

- `references/policy-templates.md` - privacy notice, terms, cookie policy, refund policy, accessibility statement, form consent microcopy.
- `references/jurisdiction-triggers.md` - when each law applies, with sources.
- `references/audit-checklist.md` - detailed checklist and how to test each item.
- `references/claims-and-reviews.md` - unsupported claims, reviews, endorsements.
- `references/image-asset-rights.md` - image, font, icon, music and code rights.
- `scripts/legal_trust_scan.py` - free Playwright scanner (JSON + Markdown output).
