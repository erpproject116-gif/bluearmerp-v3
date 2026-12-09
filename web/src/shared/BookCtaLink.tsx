import { Show } from "solid-js";
import { bookingCtaLabel, bookingCtaVisible, bookingUrl } from "./bookingCta";

type Props = {
  class?: string;
};

/** External booking link; not rendered when flag/url validation fails. */
export function BookCtaLink(props: Props) {
  return (
    <Show when={bookingCtaVisible()}>
      <a
        href={bookingUrl()}
        target="_blank"
        rel="noopener noreferrer"
        class={props.class ?? "text-sm font-semibold text-brand-600 hover:underline"}
      >
        {bookingCtaLabel()}
      </a>
    </Show>
  );
}