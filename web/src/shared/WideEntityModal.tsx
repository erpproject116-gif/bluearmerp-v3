import type { JSX } from "solid-js";
import { For, Show } from "solid-js";
import { Portal } from "solid-js/web";
import { submitBusyLabel } from "./submitCopy";

export type ModalTab = { id: string; label: string };

export function WideEntityModal(props: {
  open: boolean;
  title: string;
  onClose: () => void;
  onSave?: () => void;
  saving?: boolean;
  readOnly?: boolean;
  /** Optional leading icon beside the title. */
  icon?: JSX.Element;
  /** Optional tab strip shown under the title. Parent controls tab content. */
  tabs?: ModalTab[];
  activeTab?: string;
  onTabChange?: (id: string) => void;
  /** Optional controls rendered at the right of the header (e.g. a History button). */
  headerActions?: JSX.Element;
  children: JSX.Element;
}) {
  return (
    <Show when={props.open}>
      <Portal>
        <div
          class="fixed inset-0 z-[60] flex items-end justify-center overflow-hidden bg-slate-900/40 p-0 sm:items-start sm:overflow-y-auto sm:p-3 md:p-6"
          style={{ "padding-bottom": "env(safe-area-inset-bottom, 0px)" }}
          role="presentation"
        >
          <div
            class="flex h-[min(100dvh,100svh)] max-h-[min(100dvh,100svh)] w-full max-w-none flex-col overflow-hidden rounded-t-2xl border border-stroke bg-surface shadow-xl sm:my-4 sm:h-auto sm:max-h-[min(100dvh,100svh)] sm:max-w-6xl sm:rounded-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wide-entity-modal-title"
          >
            <div class="flex shrink-0 items-center justify-between gap-3 border-b border-stroke px-4 py-4 sm:px-6">
              <div class="flex min-w-0 items-center gap-2">
                <Show when={props.icon}>
                  <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    {props.icon}
                  </span>
                </Show>
                <h2 id="wide-entity-modal-title" class="truncate text-lg font-semibold text-text-primary">
                  {props.title}
                </h2>
              </div>
              <Show when={props.headerActions}>
                <div class="flex items-center gap-2">{props.headerActions}</div>
              </Show>
            </div>
            <Show when={props.tabs && props.tabs.length > 0}>
              <div class="flex shrink-0 gap-1 overflow-x-auto border-b border-stroke px-4 sm:px-6">
                <For each={props.tabs}>
                  {(tab) => (
                    <button
                      type="button"
                      class={`-mb-px min-h-11 shrink-0 border-b-2 px-4 py-2 text-base font-medium sm:min-h-0 sm:text-sm ${
                        props.activeTab === tab.id
                          ? "border-brand-600 text-brand-700"
                          : "border-transparent text-text-secondary hover:text-text-primary"
                      }`}
                      onClick={() => props.onTabChange?.(tab.id)}
                    >
                      {tab.label}
                    </button>
                  )}
                </For>
              </div>
            </Show>
            <div class="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
              <div class="w-full min-w-0 space-y-4">{props.children}</div>
            </div>
            <div
              class="flex shrink-0 flex-wrap justify-end gap-3 border-t border-stroke px-4 py-4 sm:px-6"
              style={{ "padding-bottom": "max(1rem, env(safe-area-inset-bottom, 0px))" }}
            >
              <button
                type="button"
                class="min-h-11 flex-1 rounded-lg border border-stroke px-4 py-2 text-base font-medium text-text-secondary hover:bg-slate-50 sm:min-h-0 sm:flex-none sm:text-sm"
                onClick={() => props.onClose()}
              >
                {props.readOnly ? "Close" : "Cancel"}
              </button>
              <Show when={!props.readOnly && props.onSave}>
                <button
                  type="button"
                  class="min-h-11 flex-1 rounded-lg bg-brand-600 px-4 py-2 text-base font-medium text-white hover:bg-brand-700 disabled:opacity-50 sm:min-h-0 sm:flex-none sm:text-sm"
                  disabled={props.saving}
                  onClick={() => props.onSave!()}
                >
                  {submitBusyLabel("save", !!props.saving, "Save changes")}
                </button>
              </Show>
            </div>
          </div>
        </div>
      </Portal>
    </Show>
  );
}
