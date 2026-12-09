import { createSignal } from "solid-js";
import type { DemoLocale } from "../modules/demo/demoPersonas";
import { demoCopy, demoLocale, setDemoLocale } from "./demoCopy";

/** Compact EN/Taglish switch for demo and trial auth screens. */
export function DemoLocaleSwitch(props: { class?: string }) {
  const [loc, setLoc] = createSignal<DemoLocale>(demoLocale());
  const pick = (next: DemoLocale) => {
    setDemoLocale(next);
    setLoc(next);
    window.location.reload();
  };
  return (
    <div class={`inline-flex rounded-full border border-stroke bg-white p-0.5 text-xs font-semibold ${props.class ?? ""}`}>
      <button
        type="button"
        class={`rounded-full px-3 py-1 ${loc() === "en" ? "bg-brand-600 text-white" : "text-text-secondary"}`}
        onClick={() => pick("en")}
      >
        {demoCopy.localeSwitch.en}
      </button>
      <button
        type="button"
        class={`rounded-full px-3 py-1 ${loc() === "tl" ? "bg-brand-600 text-white" : "text-text-secondary"}`}
        onClick={() => pick("tl")}
      >
        {demoCopy.localeSwitch.tl}
      </button>
    </div>
  );
}