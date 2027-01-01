# Source notes for recent signal research

Free, no-key ways to reach common sources. Availability changes; if one fails, record a coverage gap.

## Reddit
- Thread JSON: add `.json` to the end of a thread URL.
- Subreddit search: `https://www.reddit.com/r/<subreddit>/search.json?q=<query>&restrict_sr=1&sort=new&t=month`
- Site search: `https://www.reddit.com/search.json?q=<query>&sort=new&t=month`
- Reddit may rate-limit or block automated requests. If so, use web search with `site:reddit.com`.

## Hacker News
- `https://hn.algolia.com/api/v1/search_by_date?query=<query>`
- Filter by time with `numericFilters=created_at_i>UNIX_TIMESTAMP`.

## News and web
- Add the month and year to queries.
- Prefer primary sources for facts (official blogs, filings, status pages) and community sources for sentiment.

## X / Twitter
- Use a connected X connector if available.
- Otherwise search `site:x.com <query>`; coverage is partial. Say so.

## YouTube
- Search results show titles, channels, and dates. Use descriptions and comments only when visible.

## Date checks
- Look for a visible publish date on the page.
- If only "updated" dates exist, note that.
- If no date is visible, mark "date unknown" and do not count it as inside the window without other evidence.

## Engagement signals
- Upvotes, likes, comments, and views show attention, not truth.
- Sudden spikes from new or low-history accounts can indicate promotion.
