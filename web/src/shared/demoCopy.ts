import type { DemoLocale } from "../modules/demo/demoPersonas";

export type Localized = Record<DemoLocale, string>;

const STORAGE_KEY = "bluearm.locale";

/** EN / Taglish copy for demo and trial surfaces (P08). */
export const demoCopy = {
  localeSwitch: { en: "English", tl: "Taglish" }, // reviewed: trivial
  signIn: {
    title: { en: "Try the demo. Free, no credit card.", tl: "Subukan ang demo. Libre, walang credit card." }, // reviewed: John 2026-12-09
    sendCode: { en: "Send me the code", tl: "Ipadala ang code sa email ko" }, // reviewed: John 2026-12-09
    spamHint: { en: "Not in your inbox? Check Spam.", tl: "Wala sa inbox? Silipin ang Spam." }, // reviewed: John 2026-12-09
    practiceSide: {
      en: "Your own private practice store. Nobody else can see it.",
      tl: "Sarili mong practice store. Walang makakakita nito.",
    }, // reviewed: John 2026-12-09
  },
  banner: {
    practice: {
      en: "This is a practice store. Click anything. Nothing here is real.",
      tl: "Practice store ito. Walang totoong data dito.",
    }, // reviewed: John 2026-12-09
  },
  booking: {
    cta: { en: "Book a free consultation", tl: "Mag-book ng libreng konsultasyon" }, // needs review
  },
  sample: {
    toggleLabel: { en: "Sample data showing", tl: "Naka-show ang sample data" }, // reviewed: trivial
    viewing: {
      en: "You are looking at SAMPLE data. Your real data is hidden.",
      tl: "SAMPLE data ang tinitingnan mo. Nakatago ang totoo mong data.",
    }, // reviewed: John 2026-12-09
    backToMyData: { en: "Back to my data", tl: "Balik sa data ko" }, // reviewed: trivial
    load: { en: "Load sample data", tl: "I-load ang sample data" }, // reviewed: trivial
    remove: { en: "Remove sample data", tl: "Tanggalin ang sample data" }, // reviewed: trivial
    ownRecordsStay: { en: "Your own records stay.", tl: "Hindi gagalawin ang sarili mong records." }, // reviewed: John 2026-12-09
    notAvailable: {
      en: "Not available while viewing sample data.",
      tl: "Hindi pwede habang sample data ang tinitingnan.",
    }, // reviewed: John 2026-12-09
  },
  picker: {
    stepLabel: { en: "Step 1 of 2", tl: "Hakbang 1 ng 2" }, // reviewed: trivial
    title: { en: "Who are you in the business?", tl: "Sino ka sa negosyo?" }, // reviewed: trivial
    subtitle: {
      en: "Pick one. We will show you the 4 things that matter most for that job. You can switch any time.",
      tl: "Pumili ng isa. Ipapakita namin ang 4 na bagay na pinaka-importante sa trabaho mo. Puwede kang mag-switch anumang oras.",
    }, // reviewed: trivial
    skip: { en: "Skip, just look around", tl: "Skip — tingnan lang muna" }, // reviewed: trivial
    continue: { en: "Show me around", tl: "Ipakita sa akin" }, // reviewed: trivial
    tourViewNote: {
      en: "Tour view only — menus are filtered to match this job, not your real permissions.",
      tl: "Tour view lang — filtered ang menu para sa role na ito, hindi ang tunay mong access.",
    }, // reviewed: trivial
  },
  checklist: {
    title: { en: "Try these 4 things", tl: "Subukan ang 4 na ito" }, // reviewed: trivial
    subtitle: {
      en: "About 10 minutes on sample data. Finish at your own pace.",
      tl: "Mga 10 minuto gamit ang sample data. Tapusin mo sa sarili mong bilis.",
    }, // reviewed: trivial
    skip: { en: "Skip the tour", tl: "Skip ang tour" }, // reviewed: trivial
    start: { en: "Start this", tl: "Simulan" }, // reviewed: trivial
    done: { en: "Done", tl: "Tapos na" }, // reviewed: trivial
  },
  switchRole: { en: "Switch role (tour view)", tl: "Mag-switch ng role (tour view)" }, // reviewed: trivial
  tour: {
    skip: { en: "Skip", tl: "Skip" }, // reviewed: trivial
    next: { en: "Next", tl: "Susunod" }, // reviewed: trivial
    finish: { en: "Finish tour", tl: "Tapos na ang tour" }, // reviewed: trivial
  },
} as const;

export function demoLocale(): DemoLocale {
  try {
    const pref = localStorage.getItem(STORAGE_KEY);
    if (pref === "tl" || pref === "taglish") return "tl";
  } catch {
    /* ignore */
  }
  return "en";
}

export function setDemoLocale(locale: DemoLocale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* ignore */
  }
}

export function t<T extends Localized>(block: T): string {
  return block[demoLocale()] ?? block.en;
}