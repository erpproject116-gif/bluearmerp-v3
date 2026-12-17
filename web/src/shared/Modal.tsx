import type { JSX } from "solid-js";
import { Show, onCleanup, onMount } from "solid-js";
import { Portal } from "solid-js/web";

/** Text dismiss control for modal headers (not full-width form inputs). */
export const modalDismissClass =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-base text-text-secondary hover:text-text-primary sm:min-h-0 sm:min-w-0 sm:text-sm";

/**
 * Shell stacking (keep overlays above the fixed sidebar at z-50):
 * drawer backdrop z-[45] → sidebar z-50 → modals z-[60] → stacked z-[70] → command palette z-[100].
 */
export const modalOverlayZ = "z-[60]";
export const modalStackedZ = "z-[70]";

/** Mobile bottom sheet + sm centered dialog shell (hand-built overlays). */
export const sheetOverlayClass = `${modalOverlayZ} fixed inset-0 flex items-end justify-center overflow-hidden bg-black/30 p-0 sm:items-center sm:overflow-y-auto sm:p-4`;
export const sheetOverlayClassZ50 =
  "fixed inset-0 z-50 flex items-end justify-center overflow-hidden bg-black/40 p-0 sm:items-center sm:overflow-y-auto sm:p-4";

export const sheetPanelBaseClass =
  "flex h-[min(100dvh,100svh)] max-h-[min(100dvh,100svh)] w-full flex-col overflow-hidden rounded-t-2xl border border-stroke bg-surface shadow-lg sm:my-4 sm:h-auto sm:max-h-[min(100dvh,100svh)] sm:rounded-2xl";

export const sheetPanelMdClass = `${sheetPanelBaseClass} max-w-md`;
export const sheetPanelLgClass = `${sheetPanelBaseClass} max-w-lg`;
export const sheetPanelXlClass = `${sheetPanelBaseClass} sm:max-w-xl`;

export const sheetBodyScrollClass = "min-h-0 flex-1 overflow-y-auto px-4 py-4";
export const sheetFooterActionsClass =
  "flex shrink-0 flex-wrap justify-end gap-2 border-t border-stroke px-4 pt-4";
export const sheetFooterSafeStyle = { "padding-bottom": "max(0.75rem, env(safe-area-inset-bottom))" };

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: JSX.Element;
  wide?: boolean;
  /** Use above other modals (e.g. History / RFQ import over a transaction window). */
  stacked?: boolean;
  /** Optional leading icon beside the title. */
  icon?: JSX.Element;
};

export function Modal(props: Props) {
  return (
    <Show when={props.open}>
      <Portal>
        <ModalPanel {...props} />
      </Portal>
    </Show>
  );
}

function ModalPanel(props: Props) {
  onMount(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") props.onClose();
    };
    document.addEventListener("keydown", onKey);
    onCleanup(() => document.removeEventListener("keydown", onKey));
  });

  return (
    <div
      class={`fixed inset-0 flex items-end justify-center overflow-hidden bg-slate-900/40 p-0 sm:items-start sm:overflow-y-auto sm:p-4 md:p-6 ${props.stacked ? modalStackedZ : modalOverlayZ}`}
      style={{ "padding-bottom": "env(safe-area-inset-bottom, 0px)" }}
      role="dialog"
      aria-modal="true"
      aria-label={props.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) props.onClose();
      }}
    >
      <div
        class={`flex h-[min(100dvh,100svh)] max-h-[min(100dvh,100svh)] w-full flex-col overflow-hidden rounded-t-2xl border border-stroke bg-surface shadow-xl sm:my-4 sm:h-auto sm:max-h-[min(100dvh,100svh)] sm:rounded-2xl ${props.wide ? "sm:max-w-5xl" : "sm:max-w-lg"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="mb-0 flex shrink-0 items-center justify-between gap-3 border-b border-stroke px-4 py-3 sm:px-6 sm:py-4">
          <div class="flex min-w-0 items-center gap-2">
            <Show when={props.icon}>
              <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                {props.icon}
              </span>
            </Show>
            <h2 class="truncate text-lg font-semibold text-text-primary">{props.title}</h2>
          </div>
          <button type="button" class={modalDismissClass} onClick={props.onClose} aria-label="Close" autofocus>
            ×
          </button>
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{props.children}</div>
      </div>
    </div>
  );
}
