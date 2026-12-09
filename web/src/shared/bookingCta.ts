import { demoCopy, t } from "./demoCopy";

/** P09: booking hand-off visible only when flag and https URL are both set. */
export function bookingCtaVisible(): boolean {
  const enabled = import.meta.env.VITE_BOOKING_CTA_ENABLED === "true";
  const url = (import.meta.env.VITE_BOOKING_URL ?? "").trim();
  return enabled && url.startsWith("https://") && url.length > "https://".length;
}

export function bookingUrl(): string {
  return (import.meta.env.VITE_BOOKING_URL ?? "").trim();
}

export function bookingCtaLabel(): string {
  return t(demoCopy.booking.cta);
}