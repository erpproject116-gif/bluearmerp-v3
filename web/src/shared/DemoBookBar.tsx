import { Show } from "solid-js";
import { useAuth } from "./auth-context";
import { bookingCtaLabel, bookingCtaVisible, bookingUrl } from "./bookingCta";

/** Practice-store bar with optional booking CTA (hidden unless flag + https URL). */
export function DemoBookBar() {
  const auth = useAuth();
  const days = () => auth.me?.entitlement?.days_remaining;
  const show = () =>
    bookingCtaVisible() &&
    (auth.me?.tenant?.is_demo || auth.me?.entitlement?.plan_kind === "trial_90d");

  return (
    <Show when={show()}>
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-200 bg-brand-50 px-4 py-2 text-sm text-brand-900">
        <span>
          Practice store
          <Show when={days() != null}>
            <span>, {days()} day{days() === 1 ? "" : "s"} left</span>
          </Show>
        </span>
        <a
          href={bookingUrl()}
          target="_blank"
          rel="noopener noreferrer"
          class="rounded-md bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
        >
          {bookingCtaLabel()}
        </a>
      </div>
    </Show>
  );
}