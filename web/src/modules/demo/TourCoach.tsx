import { Show, createMemo, createSignal, onMount } from "solid-js";
import { A, useLocation, useNavigate } from "@solidjs/router";
import { useAuth } from "../../shared/auth-context";
import { getDemoPersona } from "./demoPersonas";
import { BookCtaLink } from "../../shared/BookCtaLink";
import { demoCopy, demoLocale, t } from "./demoCopy";
import {
  isDemoTourWorkspace,
  readTourDismissed,
  readTourStepIndex,
  resolveActiveDemoPersona,
  writeTourDismissed,
  writeTourStepIndex,
  writeChecklistDoneIds,
  readChecklistDoneIds,
} from "./demoWorkspace";

export function TourCoach() {
  const auth = useAuth();
  const loc = useLocation();
  const navigate = useNavigate();
  const [stepIndex, setStepIndex] = createSignal(readTourStepIndex());
  const [dismissed, setDismissed] = createSignal(readTourDismissed());

  const persona = () => resolveActiveDemoPersona(auth.me);
  const steps = () => (persona() ? getDemoPersona(persona()!).tourSteps : []);
  const step = createMemo(() => steps()[stepIndex()] ?? null);

  const show = () =>
    isDemoTourWorkspace(auth.me) && persona() != null && !dismissed() && step() != null && steps().length > 0;

  onMount(() => {
    setStepIndex(readTourStepIndex());
    setDismissed(readTourDismissed());
  });

  const markDone = (id: string) => {
    const ids = new Set(readChecklistDoneIds());
    ids.add(id);
    writeChecklistDoneIds([...ids]);
  };

  const skip = () => {
    writeTourDismissed(true);
    setDismissed(true);
  };

  const advance = () => {
    const cur = step();
    if (cur) markDone(cur.id);
    const next = stepIndex() + 1;
    if (next >= steps().length) {
      skip();
      return;
    }
    writeTourStepIndex(next);
    setStepIndex(next);
    const href = steps()[next]?.href;
    if (href && normalize(loc.pathname) !== normalize(href)) navigate(href);
  };

  const goStep = () => {
    const cur = step();
    if (!cur) return;
    if (normalize(loc.pathname) !== normalize(cur.href)) navigate(cur.href);
    else advance();
  };

  const locale = demoLocale;

  return (
    <Show when={show()}>
      <div
        class="pointer-events-none fixed inset-x-0 bottom-0 z-[85] flex justify-center px-3 sm:px-6"
        style={{ "padding-bottom": "max(5.5rem, calc(env(safe-area-inset-bottom) + 4.5rem))" }}
      >
        <div class="pointer-events-auto w-full max-w-lg rounded-xl border border-stroke bg-white p-4 shadow-lg">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-brand-600">
                {step()!.kind} · {stepIndex() + 1}/{steps().length}
              </p>
              <p class="mt-1 text-sm font-semibold text-text-primary">{step()!.title[locale()]}</p>
              <p class="mt-1 text-sm text-text-secondary">{step()!.body[locale()]}</p>
            </div>
            <button type="button" class="shrink-0 text-xs font-medium text-text-secondary hover:underline" onClick={skip}>
              {t(demoCopy.tour.skip)}
            </button>
          </div>
          <div class="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              onClick={goStep}
            >
              {step()!.cta[locale()]}
            </button>
            <A
              href="/app/dashboard/onboarding"
              class="rounded-lg border border-stroke px-3 py-2 text-sm text-text-secondary hover:bg-slate-50"
            >
              {t(demoCopy.checklist.title)}
            </A>
            <BookCtaLink class="rounded-lg border border-brand-200 px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50" />
            <button type="button" class="ml-auto text-sm text-text-secondary hover:underline" onClick={advance}>
              {stepIndex() + 1 >= steps().length ? t(demoCopy.tour.finish) : t(demoCopy.tour.next)}
            </button>
          </div>
        </div>
      </div>
    </Show>
  );
}

function normalize(path: string): string {
  return path.replace(/\/$/, "") || "/";
}