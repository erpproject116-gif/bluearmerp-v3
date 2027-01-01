# Free SEO evidence sources

- Page HTML: fetch with curl or the helper script; view source for rendered-only content caveats.
- robots.txt: `https://<domain>/robots.txt`
- Sitemaps: listed in robots.txt or at `/sitemap.xml`.
- Status and redirects: `curl -sIL <url>`.
- Search results: web search for target queries; note result types and dates.
- Search Console: if the user exports queries and pages, use clicks, impressions, CTR, and position.
- PageSpeed Insights: free web tool for Core Web Vitals; report only measured values.

## Notes
- Search snippets and rankings vary by location, device, and time. Record when and where checked.
- JavaScript-rendered sites may hide content in raw HTML. Say so if content seems missing.
