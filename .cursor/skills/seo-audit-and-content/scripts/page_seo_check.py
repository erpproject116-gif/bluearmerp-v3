#!/usr/bin/env python3
"""Extract basic on-page SEO elements from a URL or a saved HTML file.

Uses only the Python standard library. Read-only: fetches the page once.

Usage:
  python3 page_seo_check.py https://example.com/
  python3 page_seo_check.py saved_page.html
"""
import json
import sys
import urllib.request
from html.parser import HTMLParser


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title = ""
        self.in_title = False
        self.meta = {}
        self.canonical = None
        self.hreflang = []
        self.headings = {"h1": [], "h2": [], "h3": []}
        self.current_heading = None
        self.heading_text = []
        self.images = 0
        self.images_missing_alt = 0
        self.links = []
        self.jsonld = 0
        self.in_jsonld = False
        self.lang = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang")
        elif tag == "title":
            self.in_title = True
        elif tag == "meta":
            name = (a.get("name") or a.get("property") or "").lower()
            if name:
                self.meta[name] = a.get("content", "")
        elif tag == "link":
            rel = (a.get("rel") or "").lower()
            if "canonical" in rel:
                self.canonical = a.get("href")
            if "alternate" in rel and a.get("hreflang"):
                self.hreflang.append({"hreflang": a.get("hreflang"), "href": a.get("href")})
        elif tag in self.headings:
            self.current_heading = tag
            self.heading_text = []
        elif tag == "img":
            self.images += 1
            if not (a.get("alt") or "").strip():
                self.images_missing_alt += 1
        elif tag == "a" and a.get("href"):
            self.links.append(a.get("href"))
        elif tag == "script" and (a.get("type") or "").lower() == "application/ld+json":
            self.jsonld += 1

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        elif tag == self.current_heading:
            text = " ".join("".join(self.heading_text).split())
            self.headings[tag].append(text)
            self.current_heading = None

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        if self.current_heading:
            self.heading_text.append(data)


def load(source):
    if source.startswith("http://") or source.startswith("https://"):
        req = urllib.request.Request(source, headers={"User-Agent": "Mozilla/5.0 (seo-check)"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            return resp.read().decode(resp.headers.get_content_charset() or "utf-8", "replace"), resp.status, resp.geturl()
    with open(source, "r", encoding="utf-8", errors="replace") as f:
        return f.read(), None, None


def main():
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    html, status, final_url = load(sys.argv[1])
    p = PageParser()
    p.feed(html)
    title = " ".join(p.title.split())
    desc = p.meta.get("description", "")
    report = {
        "source": sys.argv[1],
        "status": status,
        "final_url": final_url,
        "lang": p.lang,
        "title": title,
        "title_length": len(title),
        "meta_description": desc,
        "meta_description_length": len(desc),
        "meta_robots": p.meta.get("robots"),
        "canonical": p.canonical,
        "hreflang": p.hreflang,
        "h1": p.headings["h1"],
        "h2_count": len(p.headings["h2"]),
        "h3_count": len(p.headings["h3"]),
        "images": p.images,
        "images_missing_alt": p.images_missing_alt,
        "links": len(p.links),
        "jsonld_blocks": p.jsonld,
        "open_graph_title": p.meta.get("og:title"),
        "viewport": p.meta.get("viewport"),
    }
    flags = []
    if not title:
        flags.append("missing title")
    elif len(title) > 65:
        flags.append("title longer than ~60 characters")
    if not desc:
        flags.append("missing meta description")
    if len(p.headings["h1"]) == 0:
        flags.append("no H1")
    elif len(p.headings["h1"]) > 1:
        flags.append("multiple H1")
    if p.meta.get("robots") and "noindex" in p.meta["robots"].lower():
        flags.append("noindex present")
    if p.images_missing_alt:
        flags.append(f"{p.images_missing_alt} image(s) missing alt text")
    if not p.meta.get("viewport"):
        flags.append("no viewport meta (mobile)")
    report["flags"] = flags
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
