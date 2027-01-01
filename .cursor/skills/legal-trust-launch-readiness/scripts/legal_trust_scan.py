#!/usr/bin/env python3
"""
legal_trust_scan.py - free, read-only pre-launch scan for legal, privacy and accessibility basics.

For each URL it:
  * loads the page in a fresh browser context WITHOUT clicking any consent banner,
    and records cookies, localStorage keys and every network request;
  * lists third-party domains and sorts them (analytics, ads/pixels, embeds, fonts/CDN, other);
  * finds cookie/consent banners and their buttons;
  * lists forms and their fields, and which fields have no accessible label;
  * lists images with no alt attribute (alt="" counts as intentionally decorative);
  * lists buttons and links with no accessible name, and vague link text;
  * looks for links to privacy, terms, cookie, refund, accessibility and contact pages;
  * checks response security headers;
  * runs axe-core (WCAG 2.x A/AA rules) when an axe script is available.

It never submits forms, never logs in and never clicks "accept".
Output: <out>/scan.json and <out>/scan.md. Technical check only, not legal advice.

Usage:
  python3 legal_trust_scan.py https://example.com [more URLs] [--out DIR] [--axe auto|on|off]
         [--axe-path FILE] [--wait MS] [--timeout MS] [--chrome PATH] [--mobile] [--follow-policies]

Needs: Python 3.8+, the playwright package, and a Chromium/Chrome browser.
"""
import argparse
import datetime as _dt
import json
import os
import re
import shutil
import sys
from urllib.parse import urlparse

VERSION = "1.0.0"

CATEGORIES = [
    ("analytics", [
        "google-analytics.com", "analytics.google.com", "googletagmanager.com", "hotjar.com",
        "hotjar.io", "clarity.ms", "mixpanel.com", "segment.com", "segment.io", "amplitude.com",
        "plausible.io", "matomo.cloud", "heap.io", "heapanalytics.com", "fullstory.com",
        "mouseflow.com", "crazyegg.com", "statcounter.com", "mc.yandex.ru", "newrelic.com",
        "nr-data.net", "cloudflareinsights.com", "posthog.com", "umami.is", "quantserve.com",
        "scorecardresearch.com", "chartbeat.com", "parsely.com", "luckyorange.com", "smartlook.com",
        "inspectlet.com",
    ]),
    ("ads_or_pixel", [
        "doubleclick.net", "googlesyndication.com", "googleadservices.com", "adservice.google",
        "facebook.net", "facebook.com", "tiktok.com", "linkedin.com", "licdn.com",
        "ads-twitter.com", "twitter.com", "t.co", "x.com", "bat.bing.com", "criteo.com",
        "criteo.net", "taboola.com", "outbrain.com", "adnxs.com", "rubiconproject.com",
        "pubmatic.com", "pinterest.com", "pinimg.com", "snapchat.com", "sc-static.net",
        "reddit.com", "redditstatic.com", "amazon-adsystem.com", "hs-scripts.com",
        "hs-analytics.net", "hsadspixel.net", "marketo.net", "klaviyo.com", "adroll.com",
    ]),
    ("embed", [
        "youtube.com", "youtube-nocookie.com", "ytimg.com", "youtu.be", "vimeo.com", "vimeocdn.com",
        "maps.google.com", "maps.googleapis.com", "instagram.com", "cdninstagram.com",
        "platform.twitter.com", "calendly.com", "typeform.com", "jotform.com", "intercom.io",
        "intercomcdn.com", "tawk.to", "zendesk.com", "zdassets.com", "crisp.chat",
        "livechatinc.com", "disqus.com", "spotify.com", "soundcloud.com", "slideshare.net",
        "issuu.com", "recaptcha.net", "hcaptcha.com", "challenges.cloudflare.com", "stripe.com",
        "js.stripe.com", "paypal.com", "paypalobjects.com",
    ]),
    ("fonts_cdn_or_infra", [
        "fonts.googleapis.com", "fonts.gstatic.com", "use.typekit.net", "fonts.adobe.com",
        "cdnjs.cloudflare.com", "cdn.jsdelivr.net", "unpkg.com", "ajax.googleapis.com",
        "code.jquery.com", "stackpath.bootstrapcdn.com", "maxcdn.bootstrapcdn.com", "gstatic.com",
        "cloudfront.net", "akamaihd.net", "wp.com", "gravatar.com",
    ]),
]

# Cookies commonly strictly necessary or set by consent tools. Heuristic only.
NECESSARY_COOKIE_PATTERNS = [
    r"^phpsessid$", r"^jsessionid$", r"^asp\.net_sessionid$", r"^csrftoken$", r"^xsrf-token$",
    r"^laravel_session$", r"^_csrf", r"^__cf_bm$", r"^cf_clearance$", r"^__cflb$", r"^__cfwaitingroom",
    r"^awsalb", r"^incap_ses_", r"^visid_incap_", r"^wordpress_test_cookie$", r"^wp-settings",
    r"^cookie_notice", r"^cookielawinfo", r"^cookieyes", r"^cookieconsent", r"^cookie_consent",
    r"^optanonconsent$", r"^optanonalertboxclosed$", r"^cmplz_", r"^complianz", r"^borlabs-cookie$",
    r"^moove_gdpr", r"^cookiebot", r"^consent", r"^gdpr", r"^pll_language$", r"^_grecaptcha$",
    r"^__stripe_mid$", r"^__stripe_sid$", r"^woocommerce_", r"^serverid$", r"^arraffinity",
    r"^bigipserver", r"^wp_woocommerce_session", r"^__Secure-".lower(),
]

TRACKING_COOKIE_RE = re.compile(
    r"^(_ga|_gid|_gat|_gcl|_fbp|_fbc|_hj|_clck|_clsk|_uetsid|_uetvid|_ttp|_pin_unauth|ide$|test_cookie$|"
    r"_mkto_trk|hubspotutk|__hstc|__hssc|__hssrc|_pk_|_ym_|mp_|ajs_|amplitude|_scid|li_|bcookie$|lidc$|"
    r"muc_ads$|personalization_id$|guest_id|__qca|__utm|fr$|datr$|nid$)"
)

POLICY_PATTERNS = {
    "privacy": [r"privacy", r"data[ -]?protection", r"data[ -]?privacy", r"pagkapribado"],
    "terms": [r"\bterms\b", r"terms of (use|service)", r"\bt&c\b", r"\btos\b", r"user agreement", r"terms and conditions"],
    "cookies": [r"cookie"],
    "refund": [r"refund", r"returns? polic", r"return (&|and) refund", r"cancellation polic", r"returns?\b.*polic"],
    "accessibility": [r"accessibility"],
    "contact": [r"\bcontact\b", r"impressum", r"about us", r"company details"],
}

VAGUE_LINK_TEXT = ["click here", "here", "read more", "more", "learn more", "link", "details", "go", "see more"]

SECURITY_HEADERS = [
    "strict-transport-security", "content-security-policy", "x-content-type-options",
    "referrer-policy", "permissions-policy", "x-frame-options",
]

PAGE_JS = r"""
() => {
  const VAGUE = new Set(__VAGUE__);
  const vis = (el) => {
    if (!el) return false;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const txt = (el) => (el ? (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim() : '');
  const cssPath = (el) => {
    if (!el || el.nodeType !== 1) return '';
    if (el.id) return el.tagName.toLowerCase() + '#' + el.id;
    let s = el.tagName.toLowerCase();
    if (el.className && typeof el.className === 'string') {
      const c = el.className.trim().split(/\s+/).slice(0, 2).join('.');
      if (c) s += '.' + c;
    }
    return s;
  };
  const accName = (el) => {
    const aria = el.getAttribute('aria-label');
    if (aria && aria.trim()) return aria.trim();
    const lb = el.getAttribute('aria-labelledby');
    if (lb) {
      const t = lb.split(/\s+/).map(id => txt(document.getElementById(id))).join(' ').trim();
      if (t) return t;
    }
    const t = txt(el);
    if (t) return t;
    const img = el.querySelector && el.querySelector('img[alt], svg title');
    if (img) { const a = img.getAttribute('alt') || txt(img); if (a && a.trim()) return a.trim(); }
    const title = el.getAttribute('title');
    if (title && title.trim()) return title.trim();
    if (el.tagName === 'INPUT' && ['submit', 'button', 'reset'].includes((el.type || '').toLowerCase()) && el.value) return el.value.trim();
    return '';
  };
  const fieldLabel = (el) => {
    const aria = el.getAttribute('aria-label');
    if (aria && aria.trim()) return {label: aria.trim(), how: 'aria-label'};
    const lb = el.getAttribute('aria-labelledby');
    if (lb) {
      const t = lb.split(/\s+/).map(id => txt(document.getElementById(id))).join(' ').trim();
      if (t) return {label: t, how: 'aria-labelledby'};
    }
    if (el.id) {
      try {
        const l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
        if (l && txt(l)) return {label: txt(l), how: 'label[for]'};
      } catch (e) {}
    }
    const wrap = el.closest && el.closest('label');
    if (wrap && txt(wrap)) return {label: txt(wrap), how: 'wrapping label'};
    const title = el.getAttribute('title');
    if (title && title.trim()) return {label: title.trim(), how: 'title (weak)'};
    const ph = el.getAttribute('placeholder');
    if (ph && ph.trim()) return {label: '', how: 'placeholder only', placeholder: ph.trim()};
    return {label: '', how: 'none'};
  };

  const imgs = Array.from(document.images);
  const missingAlt = [];
  let emptyAlt = 0;
  for (const im of imgs) {
    const src = (im.currentSrc || im.src || '').slice(0, 160);
    if (!im.hasAttribute('alt')) missingAlt.push({src, selector: cssPath(im), visible: vis(im)});
    else if (im.getAttribute('alt').trim() === '') emptyAlt++;
  }

  const fieldInfo = (el) => {
    const fl = fieldLabel(el);
    const tag = el.tagName.toLowerCase();
    return {
      tag, type: (el.getAttribute('type') || (tag === 'select' ? 'select' : tag === 'textarea' ? 'textarea' : 'text')).toLowerCase(),
      name: el.getAttribute('name') || el.id || '', required: el.required || el.getAttribute('aria-required') === 'true',
      label: fl.label, label_source: fl.how, placeholder: fl.placeholder || el.getAttribute('placeholder') || '',
      autocomplete: el.getAttribute('autocomplete') || '',
      checked: (el.type === 'checkbox' || el.type === 'radio') ? el.checked : undefined,
      visible: vis(el),
    };
  };
  const skipTypes = ['hidden', 'submit', 'button', 'reset', 'image'];
  const consentRe = /agree|consent|accept|privacy|terms|subscribe|newsletter|marketing|updates|promos?|opt.?in/i;
  const forms = Array.from(document.forms).map((f, i) => {
    const fields = Array.from(f.querySelectorAll('input, select, textarea'))
      .filter(el => !skipTypes.includes((el.type || '').toLowerCase())).map(fieldInfo);
    const boxes = Array.from(f.querySelectorAll('input[type=checkbox]')).map(cb => ({
      name: cb.name || cb.id || '', checked: cb.checked, required: cb.required, label: fieldLabel(cb).label.slice(0, 200),
      consent_like: consentRe.test(fieldLabel(cb).label + ' ' + (cb.name || '')),
    }));
    const links = Array.from(f.querySelectorAll('a[href]')).map(a => ({text: txt(a).slice(0, 80), href: a.href}));
    const submits = Array.from(f.querySelectorAll('button, input[type=submit]')).map(b => accName(b));
    return {
      index: i, id: f.id || '', action: f.getAttribute('action') || '', method: (f.getAttribute('method') || 'get').toLowerCase(),
      visible: vis(f), fields, checkboxes: boxes, links_in_form: links, submit_labels: submits,
      mentions_privacy: /privacy|data protection/i.test(txt(f) + ' ' + links.map(l => l.href + ' ' + l.text).join(' ')),
    };
  });
  const looseFields = Array.from(document.querySelectorAll('input, select, textarea'))
    .filter(el => !el.form && !skipTypes.includes((el.type || '').toLowerCase())).map(fieldInfo);

  const clickables = Array.from(document.querySelectorAll('button, [role=button], input[type=submit], input[type=button], a[href]'));
  const noName = [], vague = [], positiveTabindex = [];
  for (const el of clickables) {
    if (!vis(el)) continue;
    const n = accName(el);
    const isLink = el.tagName === 'A';
    if (!n) noName.push({tag: el.tagName.toLowerCase(), selector: cssPath(el), href: isLink ? el.href.slice(0, 160) : undefined});
    else if (isLink && VAGUE.has(n.toLowerCase())) vague.push({text: n, href: el.href.slice(0, 160)});
    const ti = parseInt(el.getAttribute('tabindex') || '0', 10);
    if (ti > 0) positiveTabindex.push(cssPath(el));
  }

  const links = Array.from(document.querySelectorAll('a[href]')).map(a => ({text: txt(a).slice(0, 100), href: a.href, footer: !!a.closest('footer, [role=contentinfo]')})).filter(l => /^https?:/.test(l.href));

  const bannerSel = [
    '#onetrust-banner-sdk', '#CybotCookiebotDialog', '#cookie-law-info-bar', '.cky-consent-container', '#cmplz-cookiebanner-container',
    '.cmplz-cookiebanner', '#cookie-notice', '.cookie-notice', '#cookie-banner', '.cookie-banner', '#cookiebanner', '.cookiebanner',
    '[id*="cookie" i]', '[class*="cookie" i]', '[id*="consent" i]', '[class*="consent" i]', '[aria-label*="cookie" i]',
    '.cc-window', '#usercentrics-root', '#didomi-host', '.osano-cm-window', '#hs-eu-cookie-confirmation', '.qc-cmp2-container',
    '[id^="sp_message_container"]', '.fc-consent-root', '.termly-styles-root'
  ];
  const banners = [];
  const seen = [];
  for (const sel of bannerSel) {
    let els = [];
    try { els = Array.from(document.querySelectorAll(sel)); } catch (e) { continue; }
    for (const el of els) {
      if (seen.includes(el) || !vis(el)) continue;
      if (seen.some(s => s.contains(el))) continue;
      const t = txt(el);
      if (!/cookie|consent|tracking|privacy/i.test(t)) continue;
      if (t.length > 3000 || t.length < 15) continue;
      // ignore plain footer links that merely mention cookies
      const buttons = Array.from(el.querySelectorAll('button, a, [role=button], input[type=button], input[type=submit]')).filter(vis).map(b => accName(b)).filter(Boolean);
      const btnEls = el.querySelectorAll('button, [role=button], input[type=button], input[type=submit]');
      if (btnEls.length === 0) continue;
      seen.push(el);
      banners.push({
        selector: cssPath(el), text: t.slice(0, 400), buttons: buttons.slice(0, 12),
        has_reject: buttons.some(b => /reject|decline|deny|refuse|only necessary|necessary only|disagree|opt.out|continue without|no,? thank/i.test(b)),
        has_accept: buttons.some(b => /accept|allow|agree|got it|\bok\b|okay|i understand/i.test(b)),
        has_settings: buttons.some(b => /setting|manage|customi|preferen|option|choices/i.test(b)),
      });
    }
  }

  let ls = [], ss = [];
  try { ls = Object.keys(localStorage); } catch (e) {}
  try { ss = Object.keys(sessionStorage); } catch (e) {}
  const iframes = Array.from(document.querySelectorAll('iframe[src]')).map(f => ({src: f.src.slice(0, 200), title: f.getAttribute('title') || ''}));

  return {
    title: document.title, lang: document.documentElement.getAttribute('lang') || '',
    images_total: imgs.length, images_missing_alt: missingAlt, images_empty_alt_decorative: emptyAlt,
    forms, fields_outside_forms: looseFields,
    controls_without_name: noName, vague_links: vague, positive_tabindex: positiveTabindex,
    links, consent_banners: banners, local_storage_keys: ls, session_storage_keys: ss, iframes,
    has_skip_link: Array.from(document.querySelectorAll('a[href^="#"]')).some(a => /skip/i.test(txt(a))),
  };
}
""".replace("__VAGUE__", json.dumps(VAGUE_LINK_TEXT))


FRAME_BANNER_JS = r"""
() => {
  const txt = (el) => (el ? (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim() : '');
  const vis = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 50 && r.height > 30; };
  const body = document.body;
  if (!body) return null;
  const t = txt(body);
  if (!/cookie|consent|partners|privacy/i.test(t)) return null;
  const btns = Array.from(document.querySelectorAll('button, a, [role=button], input[type=button], input[type=submit]')).filter(vis)
    .map(b => (txt(b) || b.getAttribute('aria-label') || b.value || '').trim()).filter(Boolean);
  if (!btns.some(b => /accept|agree|allow|reject|decline|manage|setting|consent|ok\b/i.test(b))) return null;
  return {text: t.slice(0, 400), buttons: btns.slice(0, 14)};
}
"""


def banner_flags(buttons):
    return {
        "has_reject": any(re.search(r"reject|decline|deny|refuse|only necessary|necessary only|disagree|opt.out|continue without|no,? thank|do not accept", b, re.I) for b in buttons),
        "has_accept": any(re.search(r"accept|allow|agree|got it|\bok\b|okay|i understand|yes,? i", b, re.I) for b in buttons),
        "has_settings": any(re.search(r"setting|manage|customi|preferen|option|choices|more info", b, re.I) for b in buttons),
    }


SHADOW_BANNER_JS = r"""
() => {
  const txt = (el) => (el ? (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim() : '');
  const out = [];
  const hosts = Array.from(document.querySelectorAll('*')).filter(e => e.shadowRoot);
  for (const h of hosts) {
    const root = h.shadowRoot;
    const t = txt(root);
    if (!/cookie|consent/i.test(t) || t.length < 20) continue;
    const r = h.getBoundingClientRect();
    const cs = getComputedStyle(h);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const btns = Array.from(root.querySelectorAll('button, a, [role=button]')).map(b => (txt(b) || b.getAttribute('aria-label') || '').trim()).filter(Boolean);
    if (!btns.length) continue;
    out.push({host: h.tagName.toLowerCase() + (h.id ? '#' + h.id : ''), text: t.slice(0, 400), buttons: btns.slice(0, 14)});
  }
  return out;
}
"""


def registrable(host):
    """Rough eTLD+1 (handles common two-part suffixes such as com.ph, co.uk)."""
    host = (host or "").lower().strip(".")
    parts = host.split(".")
    if len(parts) <= 2:
        return host
    two = {"com", "co", "org", "net", "gov", "edu", "ac", "gob", "or", "ne"}
    if len(parts[-1]) == 2 and parts[-2] in two:
        return ".".join(parts[-3:])
    return ".".join(parts[-2:])


def categorize(url):
    u = url.lower()
    host = urlparse(u).hostname or ""
    if "recaptcha" in u and ("google.com" in host or "gstatic.com" in host):
        return "embed"
    if "/maps" in u and host.endswith("google.com"):
        return "embed"
    for cat, needles in CATEGORIES:
        for n in needles:
            if host == n or host.endswith("." + n):
                return cat
    return "other_third_party"


def cookie_hint(name):
    n = name.lower()
    for p in NECESSARY_COOKIE_PATTERNS:
        if re.search(p, n, re.I):
            return "likely necessary or consent-tool"
    if TRACKING_COOKIE_RE.match(n):
        return "likely analytics or advertising"
    return "unknown - check purpose"


def find_policy_links(links):
    found = {k: [] for k in POLICY_PATTERNS}
    for l in links:
        if re.search(r"\.(png|jpe?g|gif|webp|svg|pdf|zip|mp4)(\?|$)", urlparse(l["href"]).path, re.I):
            continue
        hay_text = (l.get("text") or "").lower()
        path = urlparse(l["href"]).path.lower().replace("_", "-").replace("/", " ")
        for key, pats in POLICY_PATTERNS.items():
            for p in pats:
                if re.search(p, hay_text) or re.search(p, path):
                    entry = {"text": l.get("text"), "href": l["href"], "in_footer": l.get("footer", False)}
                    if entry not in found[key]:
                        found[key].append(entry)
                    break
    return found


def find_chrome(explicit=None):
    if explicit:
        return explicit if os.path.isfile(explicit) else None
    cands = [os.environ.get("CHROME_PATH"), "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable",
              "/usr/bin/chromium", "/usr/bin/chromium-browser", "/snap/bin/chromium",
              "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
    for c in cands:
        if c and os.path.exists(c):
            return c
    for name in ["google-chrome", "chromium", "chromium-browser"]:
        p = shutil.which(name)
        if p:
            return p
    return None


def find_axe(explicit=None):
    here = os.path.dirname(os.path.abspath(__file__))
    if explicit:
        return explicit if os.path.isfile(explicit) else None
    cands = [os.environ.get("AXE_PATH"), os.path.join(here, "axe.min.js"),
              os.path.join(here, "node_modules", "axe-core", "axe.min.js"),
              os.path.join(os.getcwd(), "node_modules", "axe-core", "axe.min.js")]
    for c in cands:
        if c and os.path.isfile(c):
            return c
    return None


def scan_url(browser, url, args, axe_path):
    result = {"url": url, "ok": False, "errors": []}
    if args.mobile:
        device = {"viewport": {"width": 390, "height": 844}, "is_mobile": True, "has_touch": True,
                  "user_agent": "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36"}
    else:
        device = {"viewport": {"width": 1366, "height": 900}}
    ctx = browser.new_context(locale="en-US", **device)
    page = ctx.new_page()
    requests = []

    def on_request(req):
        requests.append({"url": req.url, "type": req.resource_type})

    console_errors = []
    page.on("request", on_request)
    page.on("console", lambda m: console_errors.append(m.text[:200]) if m.type == "error" else None)

    try:
        resp = page.goto(url, wait_until="domcontentloaded", timeout=args.timeout)
    except Exception as e:
        result["errors"].append("navigation failed: %s" % str(e).splitlines()[0][:300])
        ctx.close()
        return result
    try:
        page.wait_for_load_state("networkidle", timeout=min(args.timeout, 15000))
    except Exception:
        pass
    page.wait_for_timeout(args.wait)
    try:
        page.evaluate("async () => { for (let y = 0; y < document.body.scrollHeight; y += 800) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } window.scrollTo(0, 0); }")
        page.wait_for_timeout(800)
    except Exception:
        pass

    final_url = page.url
    result["final_url"] = final_url
    result["status"] = resp.status if resp else None
    headers = {}
    try:
        headers = {k.lower(): v for k, v in (resp.all_headers() if resp else {}).items()}
    except Exception:
        pass
    result["security_headers"] = {h: headers.get(h) for h in SECURITY_HEADERS}

    try:
        data = page.evaluate(PAGE_JS)
    except Exception as e:
        result["errors"].append("page inspection failed: %s" % str(e)[:300])
        data = {}
    result.update(data)

    page_host = urlparse(final_url).hostname or ""
    site = registrable(page_host)
    ck = []
    for c in ctx.cookies():
        dom = c.get("domain", "").lstrip(".")
        exp = c.get("expires", -1)
        ck.append({
            "name": c.get("name"), "domain": c.get("domain"), "path": c.get("path"),
            "third_party": registrable(dom) != site,
            "expires": "session" if exp in (-1, None) else _dt.datetime.fromtimestamp(exp, _dt.timezone.utc).strftime("%Y-%m-%d"),
            "secure": c.get("secure"), "httpOnly": c.get("httpOnly"), "sameSite": c.get("sameSite"),
            "hint": cookie_hint(c.get("name", "")),
        })
    result["cookies_before_consent"] = ck

    third = {}
    first_party_hosts = set()
    for r in requests:
        h = urlparse(r["url"]).hostname or ""
        if not h:
            continue
        if registrable(h) == site:
            first_party_hosts.add(h)
            continue
        d = third.setdefault(h, {"host": h, "category": categorize(r["url"]), "requests": 0, "types": set(), "sample": r["url"][:160]})
        d["requests"] += 1
        d["types"].add(r["type"])
    for f in data.get("iframes", []):
        h = urlparse(f["src"]).hostname or ""
        if h and registrable(h) != site and h not in third:
            third[h] = {"host": h, "category": categorize(f["src"]), "requests": 0, "types": {"iframe"}, "sample": f["src"][:160]}
    tlist = []
    for d in third.values():
        d["types"] = sorted(d["types"])
        tlist.append(d)
    tlist.sort(key=lambda d: (d["category"], -d["requests"], d["host"]))
    result["total_requests"] = len(requests)
    result["first_party_hosts"] = sorted(first_party_hosts)
    result["third_party_domains"] = tlist
    result["console_errors"] = console_errors[:20]
    result["policy_links"] = find_policy_links(data.get("links", []))

    # consent banners rendered inside iframes (e.g. consent management platforms) or shadow roots
    banners = result.get("consent_banners", []) or []
    for fr in page.frames:
        if fr == page.main_frame:
            continue
        try:
            fb = fr.evaluate(FRAME_BANNER_JS)
        except Exception:
            fb = None
        if fb:
            furl = fr.url or ""
            if not re.search(r"consent|cmp|sp_message|sourcepoint|privacy|cookie|didomi|onetrust|quantcast|fundingchoices|usercentrics|trustarc", furl + " " + fb["text"], re.I):
                continue
            entry = {"selector": "iframe: " + furl[:120], "text": fb["text"], "buttons": fb["buttons"]}
            entry.update(banner_flags(fb["buttons"]))
            banners.append(entry)
    try:
        shadow = page.evaluate(SHADOW_BANNER_JS)
    except Exception:
        shadow = []
    for sb in shadow or []:
        entry = {"selector": "shadow: " + sb["host"], "text": sb["text"], "buttons": sb["buttons"]}
        entry.update(banner_flags(sb["buttons"]))
        banners.append(entry)
    result["consent_banners"] = banners

    if axe_path:
        try:
            page.add_script_tag(path=axe_path)
            result["axe"] = page.evaluate("""async () => {
                const r = await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}});
                return {version: axe.version, violations: r.violations.map(v => ({id: v.id, impact: v.impact, help: v.help, tags: v.tags, helpUrl: v.helpUrl,
                    nodes: v.nodes.slice(0, 8).map(n => ({target: n.target.join(' '), html: (n.html || '').slice(0, 160), summary: (n.failureSummary || '').slice(0, 300)})), count: v.nodes.length}))};
            }""")
        except Exception as e:
            result["errors"].append("axe failed: %s" % str(e)[:200])
            result["axe"] = None
    else:
        result["axe"] = None

    if args.follow_policies:
        checks = {}
        for key, found in result["policy_links"].items():
            if not found:
                continue
            target = found[0]["href"]
            try:
                r2 = ctx.request.get(target, timeout=args.timeout)
                checks[key] = {"url": target, "status": r2.status}
            except Exception as e:
                checks[key] = {"url": target, "status": "error: %s" % str(e)[:100]}
        result["policy_page_status"] = checks

    result.pop("links", None)
    result["ok"] = True
    ctx.close()
    return result


def short_target(t):
    t = t or ""
    last = t.split(" > ")[-1]
    last = re.sub(r"\[[^\]]*\]", "", last)
    return last[:80]


def group_hosts(domains, limit=15):
    groups = {}
    for d in domains:
        g = registrable(d["host"])
        groups[g] = groups.get(g, 0) + d.get("requests", 0)
    items = sorted(groups.items(), key=lambda kv: -kv[1])
    out = ", ".join("%s (%d)" % kv for kv in items[:limit])
    if len(items) > limit:
        out += ", and %d more (see table)" % (len(items) - limit)
    return out


def findings_for(r):
    f = []
    add = lambda sev, area, issue, ev: f.append({"severity": sev, "area": area, "issue": issue, "evidence": ev})
    if not r.get("ok"):
        return [{"severity": "blocker", "area": "scan", "issue": "Page could not be loaded", "evidence": "; ".join(r.get("errors", []))}]
    banners = r.get("consent_banners", [])
    cookies = r.get("cookies_before_consent", [])
    tracking_cookies = [c for c in cookies if c["hint"] == "likely analytics or advertising"]
    unknown_cookies = [c for c in cookies if c["hint"].startswith("unknown")]
    trackers = [d for d in r.get("third_party_domains", []) if d["category"] in ("analytics", "ads_or_pixel")]
    embeds = [d for d in r.get("third_party_domains", []) if d["category"] == "embed"]
    if tracking_cookies:
        add("high", "cookies", "Analytics/advertising cookies set before any consent", ", ".join(sorted({c["name"] for c in tracking_cookies})))
    if trackers and not banners:
        add("high", "cookies", "Analytics or ad/pixel requests on first load and no consent banner detected", group_hosts(trackers))
    elif trackers and banners:
        add("medium", "cookies", "Analytics or ad/pixel requests on first load although a consent banner is shown - confirm they are blocked until consent", group_hosts(trackers))
    if unknown_cookies:
        add("low", "cookies", "Other cookies set before consent - identify each one's purpose", ", ".join(sorted({c["name"] for c in unknown_cookies}))[:400])
    for b in banners:
        if b["has_accept"] and not b["has_reject"]:
            add("high", "consent", "Consent banner offers accept but no reject option at the same level", "buttons: " + ", ".join(b["buttons"]))
    if embeds:
        add("medium", "embeds", "Third-party embeds load on first view - list them in the privacy/cookie notice and decide whether they need consent or click-to-load", group_hosts(embeds))
    pl = r.get("policy_links", {})
    notes = {"privacy": ("blocker", "No privacy notice link found"),
             "terms": ("high", "No terms link found"),
             "cookies": ("medium", "No cookie policy link found (needed if non-essential cookies or trackers are used)"),
             "refund": ("medium", "No refund/returns/cancellation link found (needed if anything is sold, booked or subscribed)")}
    for key, (sev, note) in notes.items():
        if not pl.get(key):
            add(sev, "policies", note, "searched link text and URLs on " + (r.get("final_url") or r["url"]))
    for key, st in (r.get("policy_page_status") or {}).items():
        if not isinstance(st.get("status"), int) or st["status"] >= 400:
            add("high", "policies", "%s link does not load" % key, "%s -> %s" % (st["url"], st["status"]))
    axe_ids = {v["id"] for v in ((r.get("axe") or {}).get("violations") or [])}
    miss = [i for i in r.get("images_missing_alt", []) if i.get("visible", True)]
    if miss and "image-alt" not in axe_ids:
        add("medium", "accessibility", "%d visible image(s) have no alt attribute" % len(miss), "; ".join(i["src"] for i in miss[:5]))
    unlabeled = []
    for fm in r.get("forms", []):
        for fd in fm["fields"]:
            if not fd["label"] and fd.get("visible", True):
                unlabeled.append("%s[%s] (%s)" % (fd["name"] or fd["type"], fd["type"], fd["label_source"]))
    for fd in r.get("fields_outside_forms", []):
        if not fd["label"] and fd.get("visible", True):
            unlabeled.append("%s[%s] (%s)" % (fd["name"] or fd["type"], fd["type"], fd["label_source"]))
    if unlabeled and not ({ "label", "select-name"} & axe_ids):
        add("medium", "accessibility", "%d form field(s) have no proper label" % len(unlabeled), "; ".join(unlabeled[:8]))
    for fm in r.get("forms", []):
        personal = any(fd["type"] in ("email", "tel", "text", "password", "file") or fd["tag"] in ("textarea", "select") for fd in fm["fields"])
        if personal and fm.get("visible", True) and not fm.get("mentions_privacy"):
            add("high", "forms", "Form %d collects personal data but shows no privacy notice or link" % fm["index"], "fields: " + ", ".join((fd["name"] or fd["type"]) for fd in fm["fields"][:8]))
        for cb in fm.get("checkboxes", []):
            if cb.get("consent_like") and cb.get("checked"):
                add("high", "forms", "Consent-like checkbox is pre-ticked", cb.get("label") or cb.get("name"))
        for s in fm.get("submit_labels", []):
            if not s:
                add("medium", "accessibility", "Form %d has a submit button with no label" % fm["index"], "submit button")
    if r.get("controls_without_name") and not ({"button-name", "link-name", "input-button-name"} & axe_ids):
        add("medium", "accessibility", "%d visible button(s)/link(s) have no accessible name" % len(r["controls_without_name"]),
            "; ".join(c["selector"] + (" -> " + c["href"] if c.get("href") else "") for c in r["controls_without_name"][:5]))
    if r.get("vague_links"):
        add("low", "accessibility", "%d link(s) use vague text such as 'click here' or 'read more'" % len(r["vague_links"]),
            "; ".join(v["text"] + " -> " + v["href"] for v in r["vague_links"][:5]))
    if not r.get("lang") and "html-has-lang" not in axe_ids:
        add("low", "accessibility", "Page has no lang attribute on <html>", "<html> lang missing")
    miss_h = [h for h in SECURITY_HEADERS if not (r.get("security_headers") or {}).get(h)]
    r["missing_security_headers"] = miss_h
    if miss_h:
        add("low" if len(miss_h) < 4 else "medium", "security", "Missing security header(s)", ", ".join(miss_h))
    fu = r.get("final_url") or ""
    if fu.startswith("http://") and not re.match(r"http://(localhost|127\.0\.0\.1|\[::1\])(:|/|$)", fu):
        add("high", "security", "Page is served over plain HTTP", r.get("final_url"))
    axe = r.get("axe")
    if axe:
        for v in axe.get("violations", []):
            tags = v.get("tags", [])
            if "best-practice" in tags and not any(t.startswith("wcag") for t in tags):
                sev = "low"
            else:
                sev = {"critical": "high", "serious": "high", "moderate": "medium", "minor": "low"}.get(v.get("impact"), "medium")
            add(sev, "accessibility (axe)", "%s (%d element(s))" % (v["help"], v["count"]), "; ".join(n["target"] for n in v["nodes"][:4]))
    order = {"blocker": 0, "high": 1, "medium": 2, "low": 3}
    f.sort(key=lambda x: order.get(x["severity"], 9))
    return f


def md_escape(s):
    return str(s).replace("|", "\\|").replace("\n", " ")


def to_markdown(report):
    L = ["# Legal, privacy and accessibility scan", "",
         "Scanned: %s with legal_trust_scan.py %s. Pages were loaded fresh, without clicking any consent choice." % (report["scanned_at"], VERSION), "",
         "> Automated technical check only. It cannot judge whether policy text is accurate, whether claims are true, or whether you hold image rights. It is not legal advice.", ""]
    for r in report["pages"]:
        L += ["## %s" % r["url"], ""]
        if not r.get("ok"):
            L += ["Could not scan: %s" % "; ".join(r.get("errors", [])), ""]
            continue
        L += ["Final URL: %s (HTTP %s). Title: %s" % (r.get("final_url"), r.get("status"), r.get("title", "")), "", "### Findings", ""]
        fs = r.get("findings", [])
        if fs:
            L += ["| Severity | Area | Issue | Evidence |", "|---|---|---|---|"]
            for x in fs:
                L.append("| %s | %s | %s | %s |" % (x["severity"], x["area"], md_escape(x["issue"]), md_escape(x["evidence"])))
        else:
            L.append("No automated findings. Manual checks are still required.")
        ck = r.get("cookies_before_consent", [])
        L += ["", "### Cookies set before consent (%d)" % len(ck), ""]
        if ck:
            L += ["| Name | Domain | Third-party | Expires | Hint |", "|---|---|---|---|---|"]
            for c in ck:
                L.append("| %s | %s | %s | %s | %s |" % (md_escape(c["name"]), c["domain"], "yes" if c["third_party"] else "no", c["expires"], c["hint"]))
        else:
            L.append("None.")
        if r.get("local_storage_keys"):
            L += ["", "localStorage keys: %s" % ", ".join(r["local_storage_keys"][:40])]
        L += ["", "### Consent banner", ""]
        if r.get("consent_banners"):
            for b in r["consent_banners"]:
                L.append("- `%s`: buttons [%s]; reject option: %s; settings: %s" % (b["selector"], ", ".join(b["buttons"]), "yes" if b["has_reject"] else "no", "yes" if b["has_settings"] else "no"))
        else:
            L.append("No consent banner detected.")
        tp = r.get("third_party_domains", [])
        L += ["", "### Third-party domains (%d; %d requests in total)" % (len(tp), r.get("total_requests", 0)), ""]
        if tp:
            L += ["| Host | Category | Requests | Types |", "|---|---|---|---|"]
            for d in tp:
                L.append("| %s | %s | %d | %s |" % (d["host"], d["category"], d["requests"], ", ".join(d["types"])))
        else:
            L.append("None.")
        L += ["", "### Forms", ""]
        forms = r.get("forms", [])
        if forms:
            for fm in forms:
                L.append("- Form %d (%s %s)%s: %d field(s); privacy mention: %s; submit: %s" % (
                    fm["index"], fm["method"].upper(), fm["action"] or "(same page)", "" if fm.get("visible", True) else " [hidden]",
                    len(fm["fields"]), "yes" if fm.get("mentions_privacy") else "no", ", ".join(s or "(no label)" for s in fm["submit_labels"]) or "-"))
                for fd in fm["fields"]:
                    L.append("  - %s `%s`%s - label: %s" % (fd["type"], fd["name"], " (required)" if fd["required"] else "", ('"%s" via %s' % (fd["label"], fd["label_source"])) if fd["label"] else "MISSING (%s)" % fd["label_source"]))
                for cb in fm.get("checkboxes", []):
                    L.append("  - checkbox `%s`: %s%s%s" % (cb["name"], "ticked" if cb["checked"] else "unticked", " (required)" if cb["required"] else "", " - consent-like" if cb["consent_like"] else ""))
        else:
            L.append("No <form> elements found.")
        if r.get("fields_outside_forms"):
            L.append("- %d field(s) outside any <form>." % len(r["fields_outside_forms"]))
        L += ["", "### Images", "",
              "%d image(s); %d without an alt attribute; %d with empty alt (treated as decorative)." % (r.get("images_total", 0), len(r.get("images_missing_alt", [])), r.get("images_empty_alt_decorative", 0)),
              "", "### Policy links", ""]
        for key in ["privacy", "terms", "cookies", "refund", "accessibility", "contact"]:
            found = r.get("policy_links", {}).get(key, [])
            st = (r.get("policy_page_status") or {}).get(key)
            suffix = (" [HTTP %s]" % st["status"]) if st else ""
            if found:
                L.append("- %s: %s%s" % (key, "; ".join("%s (%s)" % (x["href"], x["text"] or "no text") for x in found[:3]), suffix))
            else:
                L.append("- %s: not found" % key)
        L += ["", "### Security headers", ""]
        for h, v in (r.get("security_headers") or {}).items():
            L.append("- %s: %s" % (h, "present" if v else "missing"))
        L += ["", "### axe-core", ""]
        axe = r.get("axe")
        if axe:
            L.append("axe-core %s: %d rule violation(s)." % (axe.get("version"), len(axe.get("violations", []))))
            for v in axe.get("violations", []):
                L.append("- [%s] %s: %s (%d)" % (v.get("impact"), v["id"], v["help"], v["count"]))
        else:
            L.append("Not run (axe-core not available or disabled).")
        if r.get("errors"):
            L += ["", "Notes: %s" % "; ".join(r["errors"])]
        L.append("")
    return "\n".join(L)


def main():
    ap = argparse.ArgumentParser(description="Scan pages for cookies before consent, trackers, embeds, forms, alt text, labels, policy links and accessibility.")
    ap.add_argument("urls", nargs="+")
    ap.add_argument("--out", default="legal-scan", help="output folder (default: legal-scan)")
    ap.add_argument("--axe", choices=["auto", "on", "off"], default="auto")
    ap.add_argument("--axe-path", default=None, help="path to axe.min.js")
    ap.add_argument("--wait", type=int, default=3000, help="extra wait after load in ms, to catch delayed tags (default 3000)")
    ap.add_argument("--timeout", type=int, default=45000, help="navigation timeout in ms")
    ap.add_argument("--chrome", default=None, help="path to Chrome/Chromium executable")
    ap.add_argument("--mobile", action="store_true", help="emulate a phone viewport")
    ap.add_argument("--follow-policies", action="store_true", help="request each detected policy link and record its HTTP status")
    args = ap.parse_args()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("playwright is not installed. Install it with: pip install playwright", file=sys.stderr)
        return 2

    axe_path = find_axe(args.axe_path) if args.axe != "off" else None
    if args.axe == "on" and not axe_path:
        print("axe-core requested but axe.min.js was not found. Get it (MPL-2.0) from https://github.com/dequelabs/axe-core/releases and pass --axe-path.", file=sys.stderr)
        return 2
    chrome = find_chrome(args.chrome)

    pages = []
    with sync_playwright() as p:
        browser = None
        errors = []
        for launch in ([{"headless": True, "executable_path": chrome}] if chrome else []) + [{"headless": True}]:
            try:
                browser = p.chromium.launch(**launch)
                break
            except Exception as e:
                errors.append(str(e).splitlines()[0][:200])
        if browser is None:
            print("Could not start a browser: %s\nTry --chrome /path/to/chrome or run: playwright install chromium" % "; ".join(errors), file=sys.stderr)
            return 2
        for u in args.urls:
            url = u if re.match(r"^https?://", u) else "https://" + u
            try:
                r = scan_url(browser, url, args, axe_path)
            except Exception as e:
                r = {"url": url, "ok": False, "errors": ["scan error: %s" % str(e)[:300]]}
            r["findings"] = findings_for(r)
            pages.append(r)
        browser.close()

    try:
        from zoneinfo import ZoneInfo
        now = _dt.datetime.now(ZoneInfo("Asia/Manila"))
        stamp = now.strftime("%Y-%m-%d %H:%M") + " Manila time"
    except Exception:
        now = _dt.datetime.now().astimezone()
        stamp = now.strftime("%Y-%m-%d %H:%M %Z")
    report = {"tool": "legal_trust_scan.py", "version": VERSION, "scanned_at": stamp,
              "axe_used": bool(axe_path), "pages": pages}
    os.makedirs(args.out, exist_ok=True)
    with open(os.path.join(args.out, "scan.json"), "w", encoding="utf-8") as fh:
        json.dump(report, fh, indent=2, ensure_ascii=False, default=str)
    with open(os.path.join(args.out, "scan.md"), "w", encoding="utf-8") as fh:
        fh.write(to_markdown(report))
    counts = {}
    for r in pages:
        for x in r["findings"]:
            counts[x["severity"]] = counts.get(x["severity"], 0) + 1
    print("Wrote %s/scan.json and %s/scan.md. Findings: %s" % (args.out, args.out, ", ".join("%s %d" % (k, counts.get(k, 0)) for k in ["blocker", "high", "medium", "low"])))
    return 0 if all(r.get("ok") for r in pages) else 1


if __name__ == "__main__":
    sys.exit(main())
