import type { MeData } from "../../auth-context";
import { hasPermission } from "../../auth-context";
import { permissionCodeForHref } from "../../permissionCodes";

/** Link only when this user may open the target. No code on the path means the route is not permission-gated here. */
export function canDrill(me: MeData | null | undefined, href: string): boolean {
  const code = permissionCodeForHref(href);
  if (!code) return false;
  return hasPermission(me, code, "read");
}
