import { A } from "@solidjs/router";
import { Show, createSignal } from "solid-js";
import { t, demoCopy } from "./demoCopy";
import { useAuth } from "./auth-context";
import { isGuestPracticeWorkspace } from "./guestWorkspace";

const DISMISS_KEY = "bluearm.demoTenantBanner.dismissed";

function readDemoBannerDismissed(): boolean {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

/** Persistent notice when the active tenant is a demo / sample-data workspace. */
export function DemoTenantBanner() {
  const auth = useAuth();
  const [dismissed, setDismissed] = createSignal(readDemoBannerDismissed());

  const isDemo = () => Boolean(auth.me?.tenant?.is_demo);
  const isGuest = () => isGuestPracticeWorkspace(auth.me);
  const daysLeft = () => auth.me?.entitlement?.days_remaining;

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
    setDismissed(true);
  };

  return (
    <Show when={isDemo() && !dismissed()}>
      <div class="mb-4 flex flex-wrap items-start justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
        <div class="min-w-0 space-y-1">
          <p class="font-medium">
            <Show
              when={isGuest()}
              fallback={
                <>
                  {t(demoCopy.banner.practice)}{" "}
                  <A href="/welcome" class="font-semibold text-sky-800 underline hover:text-sky-950">
                    Start a free 14-day trial
                  </A>
                </>
              }
            >
              Practice store for 24 hours. Nothing here is real.{" "}
              <A href="/welcome" class="font-semibold text-sky-800 underline hover:text-sky-950">
                Start a free 14-day trial
              </A>
            </Show>
          </p>
          <Show when={daysLeft() != null}>
            <p class="text-sky-900/90">
              {daysLeft()! <= 0 ? "This demo ends today." : `${daysLeft()} day${daysLeft() === 1 ? "" : "s"} left in this demo.`}
            </p>
          </Show>
        </div>
        <button
          type="button"
          class="shrink-0 rounded-md border border-sky-300 bg-white px-2.5 py-1 text-xs font-medium text-sky-900 hover:bg-sky-100"
          onClick={dismiss}
        >
          Dismiss
        </button>
      </div>
    </Show>
  );
}