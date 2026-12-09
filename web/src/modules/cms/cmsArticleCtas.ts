export type CmsArticleCta = {
  title: string;
  blurb: string;
  href: string;
};

const DEFAULT_CTAS: CmsArticleCta[] = [
  {
    title: "User guide",
    blurb: "Browse BluearmERP documentation and how-tos.",
    href: "/app/documentation",
  },
];

const BY_TOPIC: Record<string, CmsArticleCta[]> = {
  blog: [
    {
      title: "Quotations",
      blurb: "Open and manage quotes with validity dates.",
      href: "/app/quotation/quotations",
    },
    {
      title: "Follow-up tasks",
      blurb: "Assign dated follow-ups on warm leads.",
      href: "/app/crm/follow-up-tasks",
    },
    {
      title: "Quotation pipeline",
      blurb: "See quotes moving through your CRM pipeline.",
      href: "/app/crm/pipelines/quotations",
    },
    ...DEFAULT_CTAS,
  ],
  "quotation-at-follow-up": [
    {
      title: "Quotations",
      blurb: "Open and manage quotes with validity dates.",
      href: "/app/quotation/quotations",
    },
    {
      title: "Follow-up tasks",
      blurb: "Assign dated follow-ups on warm leads.",
      href: "/app/crm/follow-up-tasks",
    },
    ...DEFAULT_CTAS,
  ],
  "bodega-at-stock": [
    {
      title: "Inventory",
      blurb: "Check stock by location and movement.",
      href: "/app/inventory",
    },
    ...DEFAULT_CTAS,
  ],
};

const BY_SLUG: Record<string, CmsArticleCta[]> = {
  "quotation-follow-up": [
    {
      title: "Quotations",
      blurb: "Open and manage quotes with validity dates.",
      href: "/app/quotation/quotations",
    },
    {
      title: "Follow-up tasks",
      blurb: "Assign dated follow-ups on warm leads.",
      href: "/app/crm/follow-up-tasks",
    },
    {
      title: "Quotation pipeline",
      blurb: "See quotes moving through your CRM pipeline.",
      href: "/app/crm/pipelines/quotations",
    },
    {
      title: "User guide",
      blurb: "CRM follow-ups and sales document help.",
      href: "/app/documentation",
    },
  ],
};

export function ctasForArticle(topic?: string | null, slug?: string | null): CmsArticleCta[] {
  const s = (slug || "").trim().toLowerCase();
  if (s && BY_SLUG[s]) return BY_SLUG[s];
  const t = (topic || "").trim().toLowerCase();
  if (t && BY_TOPIC[t]) return BY_TOPIC[t];
  return DEFAULT_CTAS;
}
