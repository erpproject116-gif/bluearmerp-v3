# Audit checklist

Mark each item **pass**, **fail**, **n.a.** or **not checked**, and record evidence (URL, screenshot, scanner output line, file path). Severity is the default if the item fails; raise it if the impact is worse.

Tools (all free):
- Scanner: `python3 scripts/legal_trust_scan.py <urls> --out legal-scan --follow-policies` (cookies before consent, third-party domains, forms, labels, alt text, policy links, headers, axe-core).
- axe-core: bundled as `scripts/axe.min.js` if present, or download from https://github.com/dequelabs/axe-core (MPL-2.0), or use the axe browser extension.
- Lighthouse accessibility audit in Chrome DevTools.
- Contrast: axe contrast rule, or WebAIM Contrast Checker https://webaim.org/resources/contrastchecker/.
- Keyboard: unplug the mouse and use Tab, Shift+Tab, Enter, Space, Esc, arrow keys.
- Screen reader spot check: NVDA (Windows), VoiceOver (macOS/iOS), TalkBack (Android).
- Browser DevTools > Application tab for cookies and storage; Network tab for third-party requests.

## A. Policies and business details

| # | Item | How to test | Default severity |
|---|---|---|---|
| A1 | Privacy notice exists, linked in footer of every page, loads | Scanner policy links + `--follow-policies`; open it | Blocker if personal data is collected |
| A2 | Privacy notice covers DPA items: data, purposes, scope and method, recipients, automated access, controller identity and contact, retention, rights incl. NPC complaint | Read and compare with `policy-templates.md` and the data map | High |
| A3 | Privacy notice matches reality (tools, vendors, cookies actually used) | Compare with scanner third-party list and vendor list | High |
| A4 | Terms and conditions exist where accounts, purchases, bookings or user content exist | Scanner + read | High |
| A5 | Cookie policy exists if non-essential cookies/trackers are used; lists cookies with purpose and expiry | Scanner cookie list vs policy table | Medium |
| A6 | Refund/returns/cancellation policy exists if anything is sold, booked, registered for a fee or subscribed | Scanner + read; check it is shown before payment | Medium (High if sales happen) |
| A7 | Business details shown: registered/business name, physical address, phone or mobile number, email; on homepage for PH e-retailers | Look at homepage and footer/contact page | High |
| A8 | Business details are real and supplied by the owner, not invented | Ask owner / check documents | Blocker if invented |
| A9 | Contact and complaint channel works | Submit a test message in staging, or check the form target | Medium |
| A10 | NPC Seal of Registration displayed if registered | Check footer/privacy page | Low |
| A11 | BIR proof of registration: check current BIR rule (badge display suspended since 26 Oct 2026) | Check BIR announcements | Low |
| A12 | Accessibility statement (recommended) is honest | Read | Low |
| A13 | Policies have effective dates | Read | Low |

## B. Data collection and consent

| # | Item | How to test | Default severity |
|---|---|---|---|
| B1 | Only necessary data collected | Compare each form field with its purpose in the data map | Medium |
| B2 | Every form collecting personal data shows a privacy note and link | Scanner forms section | High |
| B3 | Marketing consent separate and unticked | Scanner checkbox report; inspect | High |
| B4 | Consent not bundled into terms for unrelated purposes | Read form text | High |
| B5 | Withdrawing consent or unsubscribing is easy | Try unsubscribe link and account settings | High |
| B6 | Consent records kept (what, when, version) | Check database/logs in staging | Medium |
| B7 | Email/SMS marketing: opt-in recorded, unsubscribe works, sender identified | Inspect sign-up and a sample message | High |
| B8 | Minors: if children may use the service, age-appropriate notice and safeguards | Review flows | High |

## C. Cookies, analytics and third parties

| # | Item | How to test | Default severity |
|---|---|---|---|
| C1 | No analytics/advertising cookies before consent where consent is required | Scanner "cookies set before consent"; DevTools Application tab in a fresh private window | High |
| C2 | No analytics/pixel requests before consent where consent is required | Scanner third-party domains | High |
| C3 | Cookie banner has Accept and Reject at the same level, plus settings | Scanner banner section; screenshot | High |
| C4 | Rejecting really stops trackers | Click reject, reload, check cookies and network | High |
| C5 | Cookie settings link available later | Check footer | Medium |
| C6 | Third-party embeds (video, maps, chat, social) disclosed; load after consent or click where needed | Scanner embeds; inspect | Medium |
| C7 | Analytics configured to minimize data (e.g. IP handling, no sensitive data in URLs) | Check vendor settings | Low |
| C8 | Tag manager contents reviewed | Open tag manager workspace | Medium |

## D. Accessibility (WCAG 2.2 AA)

| # | Item | WCAG | How to test | Default severity |
|---|---|---|---|---|
| D1 | Images have alt text; decorative images have `alt=""` | 1.1.1 | Scanner + axe | Medium |
| D2 | Text contrast at least 4.5:1 (3:1 for large text) | 1.4.3 | axe / Lighthouse / contrast checker | High |
| D3 | UI components and focus indicators contrast at least 3:1 | 1.4.11 | Inspect | Medium |
| D4 | Page works at 200% zoom and 320px width without loss | 1.4.4, 1.4.10 | Zoom browser; phone width | Medium |
| D5 | All functions usable by keyboard; no keyboard trap | 2.1.1, 2.1.2 | Keyboard test | High |
| D6 | Visible focus indicator | 2.4.7 | Keyboard test | Medium |
| D7 | Focus not hidden behind sticky headers, banners or cookie popups | 2.4.11 | Tab through with banner open | Medium |
| D8 | Skip link or landmarks to bypass repeated content | 2.4.1 | Keyboard test; axe | Low |
| D9 | Page titles descriptive; language set | 2.4.2, 3.1.1 | Scanner / axe | Low |
| D10 | Link and button labels clear and descriptive | 2.4.4, 2.4.6 | Scanner vague links and unnamed controls | Medium |
| D11 | Form fields have visible labels; required fields marked | 3.3.2, 1.3.1 | Scanner forms | Medium |
| D12 | Errors described in text and linked to the field | 3.3.1, 3.3.3 | Submit empty/invalid form | Medium |
| D13 | No repeated entry of the same information in one process | 3.3.7 | Walk through checkout/sign-up | Low |
| D14 | Login does not require solving puzzles; paste allowed | 3.3.8 | Try login | Medium |
| D15 | Target size at least 24x24 CSS px | 2.5.8 | axe target-size | Low |
| D16 | Drag actions have a simple alternative | 2.5.7 | Try | Low |
| D17 | Video has captions; audio has transcript | 1.2.2, 1.2.1 | Check media | Medium |
| D18 | No content flashes more than 3 times per second | 2.3.1 | Watch animations | High |
| D19 | Motion can be reduced; auto-moving content can be paused | 2.2.2, 2.3.3 | Check carousels | Medium |
| D20 | Consistent help and navigation | 3.2.6, 3.2.3 | Compare pages | Low |

## E. Content honesty and rights

| # | Item | How to test | Default severity |
|---|---|---|---|
| E1 | No fake reviews, testimonials or ratings | See `claims-and-reviews.md` | Blocker |
| E2 | Claims are supported (numbers, "best", "certified", "secure", client logos) | See `claims-and-reviews.md` | High |
| E3 | Prices clear, including fees; discounts genuine | Check pricing and checkout | High |
| E4 | Endorsements and influencer content disclose paid relationships | Check posts | Medium |
| E5 | AI-generated content or AI features disclosed where users could be misled | Check content and AI features | Medium |
| E6 | Image, font, icon, music and video rights recorded | See `image-asset-rights.md` | High |
| E7 | Brand name and logo do not conflict with existing trademarks | Search IPOPHL trademark database and web | Medium |
| E8 | Promotions, raffles or contests have required permits | Ask owner | Medium |

## F. Security and operations

| # | Item | How to test | Default severity |
|---|---|---|---|
| F1 | HTTPS on all pages, HTTP redirects to HTTPS | Scanner final URL; try http:// | High |
| F2 | Security headers present | Scanner headers | Low |
| F3 | No personal data exposed in URLs, public files, source maps or APIs | Check network responses | Blocker if exposed |
| F4 | Access control and tenant isolation | Try accessing another user's/tenant's record in staging | Blocker if broken |
| F5 | Payment card data handled by provider | Check checkout integration | High |
| F6 | Breach response plan exists with 72-hour notification step | Ask owner / read docs | High |
| F7 | Rights request process exists and is monitored | Ask owner | Medium |
| F8 | Retention and deletion rules implemented | Check jobs/settings | Medium |
| F9 | Vendor list with data processing terms | Ask owner | Medium |
| F10 | Backups protected and included in deletion plans | Ask owner | Medium |

## G. Mobile apps (if applicable)

| # | Item | How to test | Default severity |
|---|---|---|---|
| G1 | Privacy notice linked in app and store listing | Check | High |
| G2 | Apple privacy label / Google Play Data safety form match the data map and SDKs | Compare | High |
| G3 | Account deletion available in app if accounts can be created | Check settings | High |
| G4 | Permissions requested only when needed, with explanation | Walk through | Medium |
| G5 | Third-party SDKs listed and disclosed | Check dependency list | Medium |
| G6 | App accessibility: labels, contrast, text scaling, touch targets | Screen reader and large text | Medium |

## H. Other legal risks to flag

- User-generated content: moderation and takedown process.
- Cross-border data transfers and vendor locations.
- Sector rules (health, finance, recruitment/placement licensing, education).
- Employment and applicant data handled for clients (who is controller).
- Automated decisions about people (screening, scoring).
- Dark patterns in pricing, subscriptions or cancellation.
