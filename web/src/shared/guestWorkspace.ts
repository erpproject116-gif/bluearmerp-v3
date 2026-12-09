import type { MeData } from "./auth-context";

export function isGuestPracticeWorkspace(me: MeData | null | undefined): boolean {
  const tenant = me?.tenant as { demo_kind?: string; is_guest_demo?: boolean } | undefined;
  if (!tenant) return false;
  if (tenant.is_guest_demo) return true;
  return tenant.demo_kind === "guest";
}