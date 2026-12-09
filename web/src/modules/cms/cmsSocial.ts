/** Public article chrome helpers. Facebook share/URL footer removed — use product CTAs instead. */

export const CMS_FACEBOOK_PAGE = "https://www.facebook.com/BluearmERPGlobal/";
export const CMS_FACEBOOK_PAGE_HOST = "facebook.com/BluearmERPGlobal";
export const CMS_SITE_NAME_DEFAULT = "Bluearm";
export const CMS_DEFAULT_LANG = "tl";

export const CMS_FACEBOOK_FOOTER_PLAIN = "";

export function facebookShareUrl(canonicalUrl: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonicalUrl)}`;
}

/** Empty: do not inject Facebook URL / share links into public HTML. */
export function articleFooterHtml(_canonicalUrl: string): string {
  return "";
}

export function articleFooterMarkdown(): string {
  return "";
}

export function bodyHasFacebookChrome(body: string): boolean {
  return (body || "").toLowerCase().includes(CMS_FACEBOOK_PAGE_HOST.toLowerCase());
}
