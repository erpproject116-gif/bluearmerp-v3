import type { DemoLocale } from "./demoPersonas";

/** P08-aligned copy stubs (EN + Taglish). UI picks locale via demoLocale(). */
export const demoCopy = {
  picker: {
    stepLabel: { en: "Step 1 of 2", tl: "Hakbang 1 ng 2" },
    title: { en: "Who are you in the business?", tl: "Sino ka sa negosyo?" },
    subtitle: {
      en: "Pick one. We will show you the 4 things that matter most for that job. You can switch any time.",
      tl: "Pumili ng isa. Ipapakita namin ang 4 na bagay na pinaka-importante sa trabaho mo. Puwede kang mag-switch anumang oras.",
    },
    skip: { en: "Skip, just look around", tl: "Skip — tingnan lang muna" },
    continue: { en: "Show me around", tl: "Ipakita sa akin" },
    tourViewNote: {
      en: "Tour view only — menus are filtered to match this job, not your real permissions.",
      tl: "Tour view lang — filtered ang menu para sa role na ito, hindi ang tunay mong access.",
    },
  },
  checklist: {
    title: { en: "Try these 4 things", tl: "Subukan ang 4 na ito" },
    subtitle: {
      en: "About 10 minutes on sample data. Finish at your own pace.",
      tl: "Mga 10 minuto gamit ang sample data. Tapusin mo sa sarili mong bilis.",
    },
    skip: { en: "Skip the tour", tl: "Skip ang tour" },
    start: { en: "Start this", tl: "Simulan" },
    done: { en: "Done", tl: "Tapos na" },
  },
  switchRole: { en: "Switch role (tour view)", tl: "Mag-switch ng role (tour view)" },
  tour: {
    skip: { en: "Skip", tl: "Skip" },
    next: { en: "Next", tl: "Susunod" },
    finish: { en: "Finish tour", tl: "Tapos na ang tour" },
  },
} as const;

export function demoLocale(): DemoLocale {
  try {
    const pref = localStorage.getItem("bluearm.locale");
    if (pref === "tl" || pref === "taglish") return "tl";
  } catch {
    /* ignore */
  }
  return "en";
}

export function t<T extends Record<DemoLocale, string>>(block: T): string {
  return block[demoLocale()] ?? block.en;
}