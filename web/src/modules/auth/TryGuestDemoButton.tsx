import { createSignal, onMount, Show } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { fetchGuestDemoStatus } from "./guestDemo";

export function TryGuestDemoButton(props: { class?: string; disabled?: boolean }) {
  const navigate = useNavigate();
  const [visible, setVisible] = createSignal(false);

  onMount(() => {
    void fetchGuestDemoStatus().then((s) => {
      if (s?.guest_demo_enabled) setVisible(true);
    });
  });

  return (
    <Show when={visible()}>
      <button
        type="button"
        class={
          props.class ??
          "w-full rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100 disabled:opacity-60"
        }
        disabled={props.disabled}
        onClick={() => navigate("/demo/guest")}
      >
        Try it now — no signup
      </button>
    </Show>
  );
}