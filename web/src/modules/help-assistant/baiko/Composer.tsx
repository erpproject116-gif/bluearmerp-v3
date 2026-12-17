import { For, Show, createSignal, onCleanup, type JSX } from "solid-js";
import { Button } from "../../../ui/Button";
import { Icon } from "../../../ui/Icon";
import type { ExtractedAttachment } from "../extractAttachment";

export function Composer(props: {
  value: string;
  onInput: (v: string) => void;
  onSubmit: () => void;
  busy?: boolean;
  disabled?: boolean;
  placeholder?: string;
  /** Show Stop instead of Send while a run is in progress */
  stoppable?: boolean;
  onStop?: () => void;
  voiceEnabled?: boolean;
  recording?: boolean;
  voiceBusy?: boolean;
  voiceError?: string;
  secondsLeft?: number;
  statusLine?: string;
  onHoldStart?: () => void;
  onHoldEnd?: () => void;
  onCancelVoice?: () => void;
  pendingFiles?: ExtractedAttachment[];
  onRemoveFile?: (index: number) => void;
  extracting?: boolean;
  extractError?: string;
  onAttachFile?: () => void;
  onTakePhoto?: () => void;
  onChoosePhoto?: () => void;
  showCamera?: boolean;
  contextChips?: string[];
  mentionSlot?: () => JSX.Element;
  textareaRef?: (el: HTMLTextAreaElement) => void;
  discardVoiceDraft?: boolean;
  onDiscard?: () => void;
}) {
  const [attachOpen, setAttachOpen] = createSignal(false);
  let holding = false;

  const closeAttach = () => setAttachOpen(false);

  onCleanup(() => {
    holding = false;
  });

  return (
    <div class="baiko-comp relative">
      <Show when={!!props.mentionSlot}>{props.mentionSlot?.()}</Show>

      <Show when={props.pendingFiles?.length || props.extractError || props.voiceError}>
        <div class="mx-auto mb-2 max-w-3xl space-y-1">
          <div class="flex flex-wrap gap-1.5">
            <For each={props.pendingFiles ?? []}>
              {(f, idx) => (
                <span class="inline-flex items-center gap-1 rounded-md border border-stroke bg-panel px-2 py-1 text-sm text-text-primary">
                  {f.name}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    class="!min-h-8 !min-w-8 !px-1"
                    aria-label="Remove file"
                    onClick={() => props.onRemoveFile?.(idx())}
                  >
                    <Icon name="act-close" size={16} />
                  </Button>
                </span>
              )}
            </For>
          </div>
          <Show when={props.extractError}>
            <p class="baiko-banner bad m-0">{props.extractError}</p>
          </Show>
          <Show when={props.voiceError}>
            <p class="baiko-banner bad m-0">{props.voiceError}</p>
          </Show>
        </div>
      </Show>

      <Show when={props.recording}>
        <div class="mx-auto mb-2 flex max-w-3xl items-center gap-2 text-sm font-medium text-brand-600">
          <span>
            Listening… {props.secondsLeft ?? 30}s left · release to stop
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            class="min-h-11"
            aria-label="Cancel recording"
            onClick={() => props.onCancelVoice?.()}
          >
            <Icon name="act-close" size={16} />
            Cancel
          </Button>
        </div>
      </Show>

      <Show when={props.discardVoiceDraft}>
        <div class="mx-auto mb-2 flex max-w-3xl flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" class="min-h-11" onClick={() => props.onDiscard?.()}>
            Discard
          </Button>
          <span class="self-center text-sm text-text-secondary">Edit the text, then Send.</span>
        </div>
      </Show>

      <form
        class="baiko-comp-box"
        onSubmit={(e) => {
          e.preventDefault();
          if (props.stoppable && props.onStop) {
            props.onStop();
            return;
          }
          props.onSubmit();
        }}
      >
        <Button
          type="button"
          variant="secondary"
          size="sm"
          class="baiko-qbtn !p-0"
          disabled={props.busy || props.extracting || props.recording || props.voiceBusy || props.disabled}
          aria-label="Attach"
          title="Attach"
          onClick={() => setAttachOpen(true)}
        >
          <Icon name={props.extracting ? "ui-loading" : "act-attach"} size={20} animate={props.extracting ? "spin" : undefined} />
        </Button>

        <Show when={props.voiceEnabled}>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            class={`baiko-qbtn !p-0${props.recording ? " baiko-rec" : ""}`}
            disabled={props.busy || props.extracting || props.voiceBusy || props.disabled}
            aria-label={props.recording ? "Release to stop" : "Hold to talk"}
            aria-pressed={props.recording}
            title="Hold to talk"
            onPointerDown={(e) => {
              e.preventDefault();
              holding = true;
              props.onHoldStart?.();
            }}
            onPointerUp={() => {
              if (!holding) return;
              holding = false;
              props.onHoldEnd?.();
            }}
            onPointerLeave={() => {
              if (!holding) return;
              holding = false;
              props.onHoldEnd?.();
            }}
            onPointerCancel={() => {
              holding = false;
              props.onCancelVoice?.();
            }}
          >
            <Icon name={props.voiceBusy ? "ui-loading" : "act-mic"} size={20} animate={props.voiceBusy ? "spin" : undefined} />
          </Button>
        </Show>

        <textarea
          ref={(el) => props.textareaRef?.(el)}
          rows={2}
          class="baiko-comp-in"
          placeholder={props.placeholder ?? "Magtanong kay Baiko…"}
          aria-label="Message Baiko"
          value={props.value}
          disabled={props.busy || props.voiceBusy || props.disabled}
          onInput={(e) => props.onInput(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              props.onSubmit();
            }
          }}
        />

        <Show
          when={props.stoppable}
          fallback={
            <Button
              type="submit"
              variant="primary"
              size="sm"
              class="baiko-qbtn baiko-send !p-0"
              disabled={
                props.busy ||
                props.recording ||
                props.voiceBusy ||
                props.disabled ||
                !props.value.trim()
              }
              aria-label="Send"
            >
              <Icon name="act-send" size={20} />
            </Button>
          }
        >
          <Button
            type="button"
            variant="secondary"
            size="sm"
            class="baiko-qbtn baiko-stop !p-0"
            aria-label="Stop"
            onClick={() => props.onStop?.()}
          >
            <Icon name="act-stop" size={20} />
          </Button>
        </Show>
      </form>

      <Show when={(props.contextChips?.length ?? 0) > 0}>
        <div class="baiko-ctx-row">
          <For each={props.contextChips}>{(c) => <span class="baiko-ctx">{c}</span>}</For>
        </div>
      </Show>

      <Show when={attachOpen()}>
        <div
          class="baiko-sheet-scrim fixed inset-0 z-[80]" // ui-rules-ignore — Baiko attach sheet chrome
          role="presentation"
          onClick={closeAttach}
        />
        <div
          class="baiko-sheet fixed inset-x-0 bottom-0 z-[81] mx-auto max-w-lg" // ui-rules-ignore — Baiko attach sheet
          role="dialog"
          aria-modal="true"
          aria-label="Attach"
        >
          <div class="baiko-grab" aria-hidden="true" />
          <p class="m-0 mb-2 text-sm font-semibold text-text-primary">Attach</p>
          <div class="space-y-1">
            <Show when={props.showCamera !== false}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class="min-h-11 w-full justify-start gap-3"
                onClick={() => {
                  closeAttach();
                  props.onTakePhoto?.();
                }}
              >
                <Icon name="act-camera" size={20} />
                Take photo
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class="min-h-11 w-full justify-start gap-3"
                onClick={() => {
                  closeAttach();
                  props.onChoosePhoto?.();
                }}
              >
                <Icon name="act-import" size={20} />
                Choose photo
              </Button>
            </Show>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              class="min-h-11 w-full justify-start gap-3"
              onClick={() => {
                closeAttach();
                props.onAttachFile?.();
              }}
            >
              <Icon name="act-attach" size={20} />
              Choose file
            </Button>
          </div>
          <p class="baiko-note mt-3 m-0">
            File text is data only. Prices are checked against records. Up to 4 files.
          </p>
        </div>
      </Show>
    </div>
  );
}
