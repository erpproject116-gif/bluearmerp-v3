import type { AppModule } from "../../shell/modules";
import type { HomeSidebarArea } from "../../shell/ecount-top-nav";
import type { DemoPersonaId } from "./demoPersonas";
import { DEMO_PERSONAS, getDemoPersona } from "./demoPersonas";
import type { MeData } from "../../shared/auth-context";
import { isDemoTourWorkspace, resolveActiveDemoPersona } from "./demoWorkspace";

function normalizePath(pathname: string): string {
  const p = pathname.split("?")[0]?.replace(/\/$/, "") ?? "";
  return p || "/";
}

export function personaAllowsPath(pathname: string, personaId: DemoPersonaId): boolean {
  const prefixes = getDemoPersona(personaId).menuHrefPrefixes.map(normalizePath);
  const path = normalizePath(pathname);
  return prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export function filterAppModulesForPersona(modules: AppModule[], personaId: DemoPersonaId): AppModule[] {
  return modules
    .map((mod) => {
      const baseOk = personaAllowsPath(mod.basePath, personaId) || personaAllowsPath(mod.href, personaId);
      const features = mod.features.filter(
        (f) => personaAllowsPath(f.href, personaId) || personaAllowsPath(f.settingsHref, personaId),
      );
      const subBranches = (mod.subBranches ?? []).filter(
        (b) =>
          personaAllowsPath(b.href, personaId) ||
          personaAllowsPath(b.settingsHref, personaId) ||
          (b.prefix != null && personaAllowsPath(b.prefix, personaId)),
      );
      if (!baseOk && features.length === 0 && subBranches.length === 0) return null;
      return { ...mod, features, subBranches: subBranches.length ? subBranches : undefined };
    })
    .filter((m): m is AppModule => m != null);
}

export function filterSidebarAreaForPersona(area: HomeSidebarArea, personaId: DemoPersonaId): HomeSidebarArea | null {
  const kids = (area.children ?? [])
    .map((c) => filterSidebarAreaForPersona(c, personaId))
    .filter((c): c is HomeSidebarArea => c != null);

  const href = area.href ? normalizePath(area.href) : "";
  const selfOk = href ? personaAllowsPath(href, personaId) : false;

  if (area.kind === "separator") {
    return kids.length > 0 || selfOk ? { ...area, children: kids.length ? kids : undefined } : null;
  }

  if (kids.length > 0) return { ...area, children: kids };
  if (selfOk) return { ...area, children: undefined };
  return null;
}

export function resolveDemoPersonaModules(
  modules: AppModule[],
  me: MeData | null | undefined,
  personaOverride?: DemoPersonaId | null,
): AppModule[] {
  const persona = personaOverride !== undefined ? personaOverride : resolveActiveDemoPersona(me);
  if (!persona || !isDemoTourWorkspace(me)) return modules;
  return filterAppModulesForPersona(modules, persona);
}

export function listPersonaModuleIds(personaId: DemoPersonaId): string[] {
  return DEMO_PERSONAS.find((p) => p.id === personaId)?.menuHrefPrefixes ?? [];
}