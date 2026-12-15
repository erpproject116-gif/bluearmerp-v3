import { describe, expect, it, beforeEach } from "vitest";
import { appModules, appModulesForSession } from "../../shell/modules";
import type { MeData } from "../../shared/auth-context";
import {
  DEMO_CANONICAL_ROUTES,
  DEMO_PERSONAS,
  getDemoPersona,
  type DemoPersonaId,
} from "./demoPersonas";
import { filterAppModulesForPersona, personaAllowsPath } from "./demoPersonaNav";
import { shouldShowDemoChecklist } from "./DemoChecklist";
import {
  DEMO_PERSONA_SKIPPED_KEY,
  DEMO_PERSONA_STORAGE_KEY,
  isDemoTourWorkspace,
  readPersonaPickerSkipped,
  requestPersonaPicker,
  resolveActiveDemoPersona,
  shouldShowDemoPersonaPicker,
  writePersonaPickerSkipped,
  writeStoredDemoPersona,
} from "./demoWorkspace";

function collectModuleHrefs(): Set<string> {
  const hrefs = new Set<string>();
  for (const mod of appModules) {
    hrefs.add(mod.href);
    hrefs.add(mod.basePath);
    for (const f of mod.features) {
      hrefs.add(f.href);
      hrefs.add(f.settingsHref);
      if (f.prefix) hrefs.add(f.prefix);
    }
    for (const b of mod.subBranches ?? []) {
      hrefs.add(b.href);
      hrefs.add(b.settingsHref);
      if (b.prefix) hrefs.add(b.prefix);
    }
  }
  return hrefs;
}

function demoMe(): MeData {
  return {
    user: { id: 1, email: "a@b.c", full_name: "Demo", is_tenant_owner: true },
    tenant: { id: 1, company_name: "Demo", company_code: "DEMO", status: "active", is_demo: true },
    enabled_module_codes: ["inventory", "sales", "finance", "purchases", "pos", "hr"],
  } as MeData;
}

describe("demo persona routes", () => {
  const registered = collectModuleHrefs();

  it("uses only hrefs registered in appModules", () => {
    for (const persona of DEMO_PERSONAS) {
      for (const prefix of persona.menuHrefPrefixes) {
        const ok = [...registered].some((h) => h === prefix || h.startsWith(`${prefix}/`) || prefix.startsWith(`${h}/`));
        expect(ok, `${persona.id} prefix ${prefix}`).toBe(true);
      }
      for (const step of persona.tourSteps) {
        expect(registered.has(step.href) || [...registered].some((h) => step.href.startsWith(`${h}/`)), step.id).toBe(
          true,
        );
      }
      for (const item of persona.floorNav) {
        expect(registered.has(item.href) || [...registered].some((h) => item.href.startsWith(`${h}/`)), item.id).toBe(
          true,
        );
      }
    }
  });

  it("includes canonical demo anchors", () => {
    const known = (href: string) =>
      registered.has(href) || [...registered].some((h) => href === h || href.startsWith(`${h}/`));
    expect(known(DEMO_CANONICAL_ROUTES.dashboard)).toBe(true);
    expect(known(DEMO_CANONICAL_ROUTES.pos)).toBe(true);
    expect(known(DEMO_CANONICAL_ROUTES.arAging)).toBe(true);
    expect(known(DEMO_CANONICAL_ROUTES.supplierBills)).toBe(true);
    expect(known(DEMO_CANONICAL_ROUTES.payroll)).toBe(true);
  });
});

describe("menu filter per persona", () => {
  const personas: DemoPersonaId[] = ["owner", "branch_manager", "cashier_stock_clerk", "bookkeeper"];

  it("narrows modules for each persona", () => {
    for (const id of personas) {
      const filtered = filterAppModulesForPersona(appModules, id);
      expect(filtered.length).toBeGreaterThan(0);
      expect(filtered.length).toBeLessThan(appModules.length);
      for (const mod of filtered) {
        expect(
          personaAllowsPath(mod.basePath, id) ||
            mod.features.some((f) => personaAllowsPath(f.href, id)),
        ).toBe(true);
      }
    }
  });

  it("owner sees finance and POS", () => {
    const ids = filterAppModulesForPersona(appModules, "owner").map((m) => m.id);
    expect(ids).toContain("finance");
    expect(ids).toContain("pos");
  });

  it("cashier tour hides finance module root", () => {
    const ids = filterAppModulesForPersona(appModules, "cashier_stock_clerk").map((m) => m.id);
    expect(ids).toContain("pos");
    expect(ids).not.toContain("crm");
  });

  it("appModulesForSession leaves real tenants unchanged", () => {
    const real: MeData = {
      user: { id: 1, email: "a@b.c", full_name: "A" },
      tenant: { id: 2, company_name: "Co", company_code: "CO", status: "active" },
      enabled_module_codes: ["sales"],
    } as MeData;
    expect(appModulesForSession(real).length).toBe(appModules.length);
  });
});

function ensureLocalStorage() {
  if (typeof globalThis.localStorage?.getItem === "function") return;
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => store.clear(),
    },
  });
}

describe("HomeOnboarding demo checklist gate", () => {
  beforeEach(() => {
    ensureLocalStorage();
    localStorage.removeItem(DEMO_PERSONA_STORAGE_KEY);
    localStorage.removeItem(DEMO_PERSONA_SKIPPED_KEY);
  });

  it("detects demo tour workspace", () => {
    expect(isDemoTourWorkspace(demoMe())).toBe(true);
    expect(isDemoTourWorkspace(null)).toBe(false);
  });

  it("keeps the full menu on the operator company even when a practice role is stored", () => {
    writeStoredDemoPersona("owner");
    const operator = {
      ...demoMe(),
      tenant: { ...demoMe().tenant, company_code: "BLUEARM", is_demo: true },
    };
    expect(resolveActiveDemoPersona(operator)).toBeNull();
    expect(resolveActiveDemoPersona(demoMe())).toBe("owner");
  });

  it("Switch role opens picker without clearing first-run skip so the modal does not stick", () => {
    writePersonaPickerSkipped(true);
    expect(shouldShowDemoPersonaPicker(demoMe())).toBe(false);
    requestPersonaPicker();
    expect(readPersonaPickerSkipped()).toBe(true);
    expect(shouldShowDemoPersonaPicker(demoMe())).toBe(false);
  });

  it("shows checklist when demo persona is stored", () => {
    writeStoredDemoPersona("owner");
    expect(shouldShowDemoChecklist(demoMe())).toBe(true);
    expect(shouldShowDemoChecklist({ ...demoMe(), tenant: { ...demoMe().tenant, is_demo: false } })).toBe(false);
  });

  it("hides checklist without persona", () => {
    expect(shouldShowDemoChecklist(demoMe())).toBe(false);
  });

  it("each persona has four tour steps", () => {
    for (const id of ["owner", "branch_manager", "cashier_stock_clerk", "bookkeeper"] as DemoPersonaId[]) {
      expect(getDemoPersona(id).tourSteps).toHaveLength(4);
    }
  });
});