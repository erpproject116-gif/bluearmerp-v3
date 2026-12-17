import { For, Show, createSignal } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { useAuth } from "../../shared/auth-context";
import { AppBrandingMark } from "../../shared/branding/AppBrandingMark";
import { DEMO_PERSONA_LIST, type DemoPersonaId } from "./demoPersonas";
import { demoCopy, demoLocale } from "./demoCopy";
import {
  shouldShowDemoPersonaPicker,
  writePersonaPickerSkipped,
  writeStoredDemoPersona,
  writeTourDismissed,
  writeTourStepIndex,
} from "./demoWorkspace";

function PersonaIcon(props: { id: DemoPersonaId }) {
  return (
    <svg class="h-8 w-8 text-brand-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
      <Show when={props.id === "owner"}>
        <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </Show>
      <Show when={props.id === "branch_manager"}>
        <path stroke-linecap="round" stroke-linejoin="round" d="M3 21h18M6 21V7l6-4 6 4v14M9 21v-4h6v4" />
      </Show>
      <Show when={props.id === "cashier_stock_clerk"}>
        <path stroke-linecap="round" stroke-linejoin="round" d="M3 3h18l-1 13H4L3 3zm4 16a2 2 0 104 0m6 0a2 2 0 104 0" />
      </Show>
      <Show when={props.id === "bookkeeper"}>
        <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6M7 4h10a2 2 0 012 2v14l-4-2-4 2-4-2-4 2V6a2 2 0 012-2z" />
      </Show>
    </svg>
  );
}

export function PersonaPicker(props: { onClose?: () => void; force?: boolean }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const [selected, setSelected] = createSignal<DemoPersonaId>("owner");
  const [locale, setLocale] = createSignal(demoLocale());

  const visible = () => Boolean(props.force) || shouldShowDemoPersonaPicker(auth.me);

  const toggleLocale = () => {
    const next = locale() === "en" ? "tl" : "en";
  try {
      localStorage.setItem("bluearm.locale", next);
    } catch {
      /* ignore */
    }
    setLocale(next);
  };

  const label = <T extends Record<"en" | "tl", string>>(block: T) => block[locale()] ?? block.en;

  const commit = (persona: DemoPersonaId | null, skipped: boolean) => {
    if (skipped) {
      writePersonaPickerSkipped(true);
      writeStoredDemoPersona(null);
    } else if (persona) {
      writePersonaPickerSkipped(false);
      writeStoredDemoPersona(persona);
      writeTourDismissed(false);
      writeTourStepIndex(0);
    }
    props.onClose?.();
    if (!skipped && persona) navigate("/app/dashboard");
  };

  return (
    <Show when={visible()}>
      <div
        class="fixed inset-0 z-[90] flex items-end justify-center overflow-hidden bg-slate-900/50 p-0 sm:items-center sm:overflow-y-auto sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-persona-title"
      >
        <div class="flex max-h-[min(100dvh,100svh)] w-full max-w-5xl flex-col overflow-y-auto rounded-t-2xl border border-stroke bg-white p-6 shadow-xl sm:my-4 sm:max-h-[min(100dvh,100svh)] sm:rounded-2xl sm:p-8">
          <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <AppBrandingMark size="md" />
              <button type="button" class="text-xs text-text-secondary hover:underline" onClick={toggleLocale}>
                {locale() === "en" ? "English" : "Tagalog"} | {locale() === "en" ? "Tagalog" : "English"}
              </button>
            </div>
            <p class="text-xs font-medium uppercase tracking-wide text-brand-600">{label(demoCopy.picker.stepLabel)}</p>
          </div>

          <h1 id="demo-persona-title" class="text-2xl font-semibold text-text-primary sm:text-3xl">
            {label(demoCopy.picker.title)}
          </h1>
          <p class="mt-2 max-w-2xl text-sm text-text-secondary">{label(demoCopy.picker.subtitle)}</p>
          <p class="mt-2 text-xs text-text-secondary">{label(demoCopy.picker.tourViewNote)}</p>

          <ul class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <For each={DEMO_PERSONA_LIST}>
              {(persona) => {
                const active = () => selected() === persona.id;
                return (
                  <li>
                    <button
                      type="button"
                      class="flex h-full w-full flex-col rounded-xl border p-4 text-left transition"
                      classList={{
                        "border-brand-500 bg-brand-50/80 ring-2 ring-brand-200": active(),
                        "border-stroke hover:border-brand-300 hover:bg-slate-50": !active(),
                      }}
                      onClick={() => setSelected(persona.id)}
                    >
                      <PersonaIcon id={persona.id} />
                      <span class="mt-3 text-base font-semibold text-text-primary">{label(persona.label)}</span>
                      <span class="mt-1 text-sm text-text-secondary">{label(persona.tagline)}</span>
                      <span class="mt-3 text-xs font-medium text-brand-700">{label(persona.tryLine)}</span>
                    </button>
                  </li>
                );
              }}
            </For>
          </ul>

          <div class="mt-8 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              class="text-sm font-medium text-text-secondary hover:text-brand-700 hover:underline"
              onClick={() => commit(null, true)}
            >
              {label(demoCopy.picker.skip)}
            </button>
            <button
              type="button"
              class="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              onClick={() => commit(selected(), false)}
            >
              {label(demoCopy.picker.continue)}
            </button>
          </div>
        </div>
      </div>
    </Show>
  );
}