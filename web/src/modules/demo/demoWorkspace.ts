import type { MeData } from "../../shared/auth-context";
import type { DemoPersonaId } from "./demoPersonas";

export const DEMO_PERSONA_STORAGE_KEY = "bluearm.demo.persona";
export const DEMO_PERSONA_SKIPPED_KEY = "bluearm.demo.persona.skipped";
export const DEMO_TOUR_DISMISSED_KEY = "bluearm.demo.tour.dismissed";
export const DEMO_TOUR_STEP_KEY = "bluearm.demo.tour.step";
export const DEMO_CHECKLIST_DONE_KEY = "bluearm.demo.checklist.done";

/** Demo tenant or guest practice workspace (tour UI only — not security). */
export function isDemoTourWorkspace(me: MeData | null | undefined): boolean {
  if (!me) return false;
  if (me.tenant?.is_demo) return true;
  const code = me.tenant?.company_code?.toUpperCase() ?? "";
  if (code.startsWith("GUEST")) return true;
  const demoKind = (me.tenant as { demo_kind?: string } | undefined)?.demo_kind;
  return demoKind === "guest";
}

export function readStoredDemoPersona(): DemoPersonaId | null {
  try {
    const raw = localStorage.getItem(DEMO_PERSONA_STORAGE_KEY);
    if (!raw) return null;
    if (raw === "owner" || raw === "branch_manager" || raw === "cashier_stock_clerk" || raw === "bookkeeper") {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeStoredDemoPersona(persona: DemoPersonaId | null): void {
  try {
    if (persona) localStorage.setItem(DEMO_PERSONA_STORAGE_KEY, persona);
    else localStorage.removeItem(DEMO_PERSONA_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function readPersonaPickerSkipped(): boolean {
  try {
    return localStorage.getItem(DEMO_PERSONA_SKIPPED_KEY) === "1";
  } catch {
    return false;
  }
}

export function writePersonaPickerSkipped(skipped: boolean): void {
  try {
    if (skipped) localStorage.setItem(DEMO_PERSONA_SKIPPED_KEY, "1");
    else localStorage.removeItem(DEMO_PERSONA_SKIPPED_KEY);
  } catch {
    /* ignore */
  }
}

export function resolveActiveDemoPersona(me: MeData | null | undefined): DemoPersonaId | null {
  if (!isDemoTourWorkspace(me)) return null;
  // BLUEARM is flagged is_demo so sample tools work, but it is the operator
  // company. A stored practice role must not hide More Apps or User Management.
  const code = me?.tenant?.company_code?.toUpperCase() ?? "";
  if (code === "BLUEARM" || me?.user?.is_platform_superadmin) return null;
  return readStoredDemoPersona();
}

export function shouldShowDemoPersonaPicker(me: MeData | null | undefined): boolean {
  if (!isDemoTourWorkspace(me)) return false;
  if (readStoredDemoPersona()) return false;
  return !readPersonaPickerSkipped();
}

export function readTourDismissed(): boolean {
  try {
    return localStorage.getItem(DEMO_TOUR_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeTourDismissed(dismissed: boolean): void {
  try {
    if (dismissed) localStorage.setItem(DEMO_TOUR_DISMISSED_KEY, "1");
    else localStorage.removeItem(DEMO_TOUR_DISMISSED_KEY);
  } catch {
    /* ignore */
  }
}

export function readTourStepIndex(): number {
  try {
    const n = Number(localStorage.getItem(DEMO_TOUR_STEP_KEY) ?? "0");
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function writeTourStepIndex(index: number): void {
  try {
    localStorage.setItem(DEMO_TOUR_STEP_KEY, String(Math.max(0, index)));
  } catch {
    /* ignore */
  }
}

export function readChecklistDoneIds(): string[] {
  try {
    const raw = localStorage.getItem(DEMO_CHECKLIST_DONE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === "string");
  } catch {
    return [];
  }
}

export function writeChecklistDoneIds(ids: string[]): void {
  try {
    localStorage.setItem(DEMO_CHECKLIST_DONE_KEY, JSON.stringify(ids));
  } catch {
    /* ignore */
  }
}

export function resetDemoTourState(): void {
  writeStoredDemoPersona(null);
  writePersonaPickerSkipped(false);
  writeTourDismissed(false);
  writeTourStepIndex(0);
  writeChecklistDoneIds([]);
}

const personaPickerListeners = new Set<() => void>();

export function onRequestPersonaPicker(listener: () => void): () => void {
  personaPickerListeners.add(listener);
  return () => personaPickerListeners.delete(listener);
}

/** Open the role picker for this click only. Does not clear skip/seen state — the first-run modal still shows only once. */
export function requestPersonaPicker(): void {
  personaPickerListeners.forEach((l) => l());
}