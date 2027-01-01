---
name: seo-audit-and-content
description: Use when the user wants an SEO audit, keyword or topic research, a content brief, schema markup, local SEO checks, or AI search visibility advice, without paid SEO tools.
---

# SEO audit and content

Find what stops a site from being found, rank the fixes by impact and effort, and turn opportunities into content briefs. Works with free tools: fetching pages, reading HTML, robots.txt, sitemaps, public search results, and the user's own Search Console exports if they have them.

Inspired by AgriciDaniel/claude-seo (MIT), every-app/open-seo (MIT; its skills lean on the OpenSEO MCP and paid DataForSEO credits), and the SEO skills in coreyhaines31/marketingskills (MIT). Written from scratch.

## Step 1: Scope

- Site or page URL.
- Business type: local service, e-commerce, SaaS, content/blog, portfolio.
- Target audience, location, and language.
- Goal: leads, sales, signups, reads.
- Available data: Search Console export, analytics, keyword lists.

Ask at most one question if business type or goal is unclear.

## Step 2: Collect evidence

For a single page, check that page. For a site, check the homepage plus 5 to 15 representative pages (key services, products, top articles, contact).

Gather:
- `robots.txt` and sitemap(s).
- HTTP status codes and redirects (http to https, www variants).
- HTML of each page: title, meta description, headings, canonical, hreflang, meta robots, structured data, image alt text, internal links.
- Page speed signals if a free tool is available (for example PageSpeed Insights in a browser); otherwise note as not measured.
- Search results for the main queries: who ranks, what page types, which features (maps, snippets, AI answers, videos).

The helper `scripts/page_seo_check.py` extracts on-page elements from a URL or saved HTML using only the Python standard library.

## Step 3: Audit checklist

**Crawl and index**
- robots.txt does not block important pages or assets.
- Sitemap exists, lists canonical URLs, and is referenced in robots.txt.
- Important pages return 200; no accidental noindex.
- Canonical tags point to the right URL.
- One version of the site (https, www or non-www) via redirects.

**On-page**
- Unique, descriptive title (about 50-60 characters) with the main topic.
- Meta description that invites clicks (about 140-160 characters).
- One clear H1; logical H2/H3 structure.
- Content matches the search intent of its target query.
- Descriptive image alt text; compressed images.
- Internal links to related pages with descriptive anchor text.

**Content quality**
- Helpful, original, specific; shows real experience.
- Clear author or business identity, contact details, and trust signals.
- No thin, duplicate, or near-identical pages competing for the same query.
- Updated dates where freshness matters.

**Structured data**
- Relevant schema (Organization, LocalBusiness, Product, Article, FAQ where eligible, Breadcrumb).
- Markup matches visible content.

**Performance and mobile**
- Mobile-friendly layout.
- Core Web Vitals: LCP, INP, CLS, if measured.

**Local (if applicable)**
- Consistent name, address, phone across site and listings.
- Google Business Profile complete: categories, hours, photos, reviews.
- Location pages with unique local content.

**AI search visibility**
- Pages answer key questions clearly near the top.
- Content is crawlable by search engines; check robots rules for AI crawlers if the user cares.
- Clear entity information: who, what, where.
- Facts, lists, and tables that are easy to cite.

## Step 4: Keyword and topic research (free methods)

- Start from customer language: questions, problems, product names.
- Use search suggestions, "People also ask", related searches, competitor pages, forums, and Search Console queries if available.
- Group keywords by intent: informational, commercial, transactional, navigational, local.
- Cluster keywords that should be served by the same page.
- Map each cluster to an existing page or mark it as a content gap.
- Do not invent search volumes. If no volume data exists, rank by relevance and business value, and say so.

## Step 5: Prioritize

Score each issue:
- **Impact:** high / medium / low on visibility or conversions.
- **Effort:** high / medium / low to fix.
- **Confidence:** how sure the evidence is.

Order: high impact and low effort first, then high impact and higher effort. Separate quick fixes from projects.

## Step 6: Report

```
# SEO audit: <site> (<date>)

Summary: <3-4 sentences: overall state and top 3 moves>

## Top priorities
1. <fix> - Impact H/M/L, Effort H/M/L. Evidence: <what was seen>. How to verify: <check>.
2. ...

## Findings by area
### Crawl and index
### On-page
### Content
### Structured data
### Performance and mobile
### Local (if applicable)
### AI search visibility

## Keyword and content opportunities
| Cluster | Intent | Current page | Gap | Suggested action |

## Not checked
- <item and why>
```

## Step 7: Content brief (when asked)

```
Target query and cluster:
Intent:
Reader and their question:
Suggested title and meta description:
Outline (H2/H3) with the questions each section answers:
Must-cover points and facts to verify:
Internal links to add:
Schema suggestion:
Success measure:
```

## Hard rules

- Never invent rankings, traffic, volumes, or backlink counts. Report only what was observed, with the date.
- Do not promise rankings.
- No spam tactics: hidden text, link schemes, doorway pages, fake reviews, keyword stuffing.
- Do not change a live site without the user's approval; provide fixes to review.
- Respect robots.txt and rate limits when fetching.

## Anti-patterns

- A long list of minor issues with no priorities.
- Recommending paid tools as the only path.
- Auditing only the homepage and generalizing to the whole site.
- Treating every missing tag as critical.
- Writing content for keywords without matching intent.

## Done means

Evidence was collected from representative pages, findings are grouped and prioritized with evidence and verification steps, opportunities are mapped to pages, and unchecked items are listed.

## Example

> Summary: The site can be crawled, but 4 of 8 service pages share the same title and meta description, and the contact page is missing from the sitemap. Top moves: unique titles per service page, add service pages to the sitemap, add LocalBusiness schema.
>
> 1. Unique titles and descriptions for service pages - Impact H, Effort L. Evidence: "Services | Acme" on 4 pages. Verify: view page source after edits.
