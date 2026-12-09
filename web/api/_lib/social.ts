export const CMS_FACEBOOK_PAGE = "https://www.facebook.com/BluearmERPGlobal/";
export const CMS_SITE_NAME_DEFAULT = "Bluearm";
export const CMS_DEFAULT_LANG = "tl";

export const CMS_FACEBOOK_FOOTER_PLAIN = "";

export type ArticleCta = { title: string; blurb: string; href: string };

const DEFAULT_CTAS: ArticleCta[] = [
  { title: "User guide", blurb: "Browse BluearmERP documentation and how-tos.", href: "/app/documentation" },
];

const BY_SLUG: Record<string, ArticleCta[]> = {
  "quotation-follow-up": [
    { title: "Quotations", blurb: "Open and manage quotes with validity dates.", href: "/app/quotation/quotations" },
    { title: "Follow-up tasks", blurb: "Assign dated follow-ups on warm leads.", href: "/app/crm/follow-up-tasks" },
    { title: "Quotation pipeline", blurb: "See quotes moving through your CRM pipeline.", href: "/app/crm/pipelines/quotations" },
    { title: "User guide", blurb: "CRM follow-ups and sales document help.", href: "/app/documentation" },
  ],
};

const BY_TOPIC: Record<string, ArticleCta[]> = {
  blog: [
    { title: "Quotations", blurb: "Open and manage quotes with validity dates.", href: "/app/quotation/quotations" },
    { title: "Follow-up tasks", blurb: "Assign dated follow-ups on warm leads.", href: "/app/crm/follow-up-tasks" },
    { title: "User guide", blurb: "Browse BluearmERP documentation and how-tos.", href: "/app/documentation" },
  ],
};

export function facebookShareUrl(canonicalUrl: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonicalUrl)}`;
}

/** Removed: no Facebook URL / share footer on public articles. */
export function articleFooterHtml(_canonicalUrl: string): string {
  return "";
}

export function articleFooterMarkdown(): string {
  return "";
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

export function ctasForPublicArticle(topic?: string | null, slug?: string | null): ArticleCta[] {
  const s = (slug || "").trim().toLowerCase();
  if (s && BY_SLUG[s]) return BY_SLUG[s];
  const t = (topic || "").trim().toLowerCase();
  if (t && BY_TOPIC[t]) return BY_TOPIC[t];
  return DEFAULT_CTAS;
}

/** Product CTA cards for SSR public HTML. */
export function articleCtaHtml(topic?: string | null, slug?: string | null): string {
  const items = ctasForPublicArticle(topic, slug);
  if (!items.length) return "";
  const cards = items
    .map(
      (it) => `<li class="cms-cta-card"><a href="${escapeAttr(it.href)}">${escapeAttr(it.title)}</a><p>${escapeAttr(it.blurb)}</p></li>`,
    )
    .join("");
  return `<aside class="cms-cta" aria-label="Next steps in BluearmERP">
<h2>Next steps in BluearmERP</h2>
<p class="cms-cta-note">Open these in your workspace (sign-in required).</p>
<ul class="cms-cta-grid">${cards}</ul>
</aside>`;
}
