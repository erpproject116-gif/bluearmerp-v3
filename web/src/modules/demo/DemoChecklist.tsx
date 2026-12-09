import { A, useNavigate } from "@solidjs/router";
import { For, Show, createMemo } from "solid-js";
import { useAuth } from "../../shared/auth-context";
import { getDemoPersona, type DemoPersonaId } from "./demoPersonas";
import { demoCopy, demoLocale, t } from "./demoCopy";
import {
  isDemoTourWorkspace,
  readChecklistDoneIds,
  resolveActiveDemoPersona,
  writeChecklistDoneIds,
  writeTourDismissed,
  writeTourStepIndex,
} from "./demoWorkspace";

export function shouldShowDemoChecklist(me: ReturnType<typeof useAuth>["me"]): boolean {
  return isDemoTourWorkspace(me) && resolveActiveDemoPersona(me) != null;
}

export function DemoChecklist(props: { personaId?: DemoPersonaId }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const persona = () => props.personaId ?? resolveActiveDemoPersona(auth.me);
  const locale = demoLocale;

  const steps = createMemo(() => (persona() ? getDemoPersona(persona()!).tourSteps : []));
  const doneIds = createMemo(() => new Set(readChecklistDoneIds()));
  const doneCount = () => steps().filter((s) => doneIds().has(s.id)).length;

  const toggleDone = (id: string) => {
    const ids = new Set(readChecklistDoneIds());
    if (ids.has(id)) ids.delete(id);
    else ids.add(id);
    writeChecklistDoneIds([...ids]);
  };

  const startStep = (index: number, href: string) => {
    writeTourStepIndex(index);
    writeTourDismissed(false);
    navigate(href);
  };

  const skipTour = () => {
    writeTourDismissed(true);
    for (const s of steps()) toggleDone(s.id);
  };

  return (
    <Show when={persona()}>
      <section class="rounded-xl border border-brand-200 bg-white p-5 shadow-sm">
        <div class="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide text-brand-700">{t(demoCopy.checklist.title)}</p>
            <p class="mt-1 text-sm text-text-secondary">{t(demoCopy.checklist.subtitle)}</p>
          </div>
          <span class="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">
            {doneCount()} of {steps().length} {t(demoCopy.checklist.done)}
          </span>
        </div>
        <ul class="space-y-3">
          <For each={steps()}>
            {(step, i) => {
              const done = () => doneIds().has(step.id);
              const active = () => !done() && steps().slice(0, i()).every((s) => doneIds().has(s.id));
              return (
                <li
                  class="rounded-lg border px-3 py-3"
                  classList={{
                    "border-emerald-200 bg-emerald-50/40": done(),
                    "border-brand-300 bg-brand-50/30": active() && !done(),
                    "border-stroke/80 bg-slate-50/50": !done() && !active(),
                  }}
                >
                  <div class="flex items-start gap-3">
                    <button
                      type="button"
                      class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs"
                      classList={{
                        "bg-emerald-100 text-emerald-800": done(),
                        "bg-white ring-1 ring-stroke": !done(),
                      }}
                      aria-label={done() ? "Mark not done" : "Mark done"}
                      onClick={() => toggleDone(step.id)}
                    >
                      {done() ? "✓" : ""}
                    </button>
                    <div class="min-w-0 flex-1">
                      <p class="text-sm font-medium text-text-primary">{step.title[locale()]}</p>
                      <p class="mt-1 text-xs text-text-secondary">{step.body[locale()]}</p>
                      <Show when={active() && !done()}>
                        <button
                          type="button"
                          class="mt-2 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
                          onClick={() => startStep(i(), step.href)}
                        >
                          {t(demoCopy.checklist.start)}
                        </button>
                      </Show>
                      <Show when={done()}>
                        <A href={step.href} class="mt-2 inline-block text-xs font-medium text-brand-600 hover:underline">
                          Open again
                        </A>
                      </Show>
                    </div>
                  </div>
                </li>
              );
            }}
          </For>
        </ul>
        <button type="button" class="mt-4 text-xs text-text-secondary hover:underline" onClick={skipTour}>
          {t(demoCopy.checklist.skip)}
        </button>
      </section>
    </Show>
  );
}