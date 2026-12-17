import { createSignal, onCleanup, onMount, Show, type JSX } from "solid-js";
import { Icon } from "../ui/Icon";

const STORAGE_KEY = "erp.fabDock.position";
const DRAG_THRESHOLD_PX = 6;
const EDGE_PAD = 16;
const DEFAULT_RIGHT = 20;
const DEFAULT_BOTTOM = 20;
const PHONE_MQ = "(max-width: 767px)";

type Pos = { left: number; top: number };

function viewportSize() {
  const vv = window.visualViewport;
  return {
    width: Math.round(vv?.width ?? window.innerWidth),
    height: Math.round(vv?.height ?? window.innerHeight),
    offsetTop: Math.round(vv?.offsetTop ?? 0),
    offsetLeft: Math.round(vv?.offsetLeft ?? 0),
  };
}

function safePads() {
  // PWA / notched phones: keep FABs above the home indicator and clear the sides.
  const cs = getComputedStyle(document.documentElement);
  const read = (name: string) => {
    const raw = cs.getPropertyValue(name).trim();
    const n = Number.parseFloat(raw);
    return Number.isFinite(n) ? n : 0;
  };
  // env() is not readable from getComputedStyle on :root in all browsers; fall back via probe.
  let bottom = 0;
  let right = 0;
  let left = 0;
  try {
    const probe = document.createElement("div");
    probe.style.cssText =
      "position:fixed;visibility:hidden;pointer-events:none;" +
      "bottom:env(safe-area-inset-bottom);right:env(safe-area-inset-right);left:env(safe-area-inset-left);";
    document.body.appendChild(probe);
    const s = getComputedStyle(probe);
    bottom = Number.parseFloat(s.bottom) || 0;
    right = Number.parseFloat(s.right) || 0;
    left = Number.parseFloat(s.left) || 0;
    probe.remove();
  } catch {
    bottom = read("--safe-bottom");
    right = read("--safe-right");
    left = read("--safe-left");
  }
  return { bottom, right, left };
}

function loadPos(): Pos | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Pos;
    if (typeof parsed.left !== "number" || typeof parsed.top !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

function savePos(pos: Pos) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pos));
  } catch {
    /* ignore quota */
  }
}

function defaultPos(dockW: number, dockH: number): Pos {
  const vp = viewportSize();
  const safe = safePads();
  return {
    left: Math.max(
      EDGE_PAD + safe.left,
      vp.offsetLeft + vp.width - dockW - DEFAULT_RIGHT - safe.right,
    ),
    top: Math.max(
      EDGE_PAD + vp.offsetTop,
      vp.offsetTop + vp.height - dockH - DEFAULT_BOTTOM - safe.bottom,
    ),
  };
}

function clampPos(pos: Pos, dockW: number, dockH: number): Pos {
  const vp = viewportSize();
  const safe = safePads();
  const minL = EDGE_PAD + safe.left + vp.offsetLeft;
  const minT = EDGE_PAD + vp.offsetTop;
  const maxL = Math.max(minL, vp.offsetLeft + vp.width - dockW - EDGE_PAD - safe.right);
  const maxT = Math.max(minT, vp.offsetTop + vp.height - dockH - EDGE_PAD - safe.bottom);
  return {
    left: Math.min(maxL, Math.max(minL, pos.left)),
    top: Math.min(maxT, Math.max(minT, pos.top)),
  };
}

function isPhone() {
  return window.matchMedia(PHONE_MQ).matches;
}

type Props = {
  showSupport?: boolean;
  /** Hide the dock while a full-screen overlay (support modal) is open. */
  obscured?: boolean;
  /** Show "Baiko" word on the help FAB instead of "?" (X1). */
  baikoLabel?: boolean;
  helpOpen: boolean;
  onHelpClick: () => void;
  onSupportClick: () => void;
};

export function FloatingActionDock(props: Props) {
  let dockEl: HTMLDivElement | undefined;
  const [pos, setPos] = createSignal<Pos | null>(null);
  const [dragging, setDragging] = createSignal(false);

  const measureAndClamp = (p: Pos) => {
    const w = dockEl?.offsetWidth ?? 48;
    const h = dockEl?.offsetHeight ?? 112;
    return clampPos(p, w, h);
  };

  const ensurePos = () => {
    const w = dockEl?.offsetWidth ?? 48;
    const h = dockEl?.offsetHeight ?? 112;
    // Phone / PWA: always re-seat to the bottom-right safe corner so a desktop-saved
    // left/top (e.g. 1086px) cannot leave the FAB off-screen.
    if (isPhone()) {
      const next = defaultPos(w, h);
      setPos(next);
      return;
    }
    const existing = pos();
    if (existing) {
      setPos(measureAndClamp(existing));
      return;
    }
    const stored = loadPos();
    setPos(measureAndClamp(stored ?? defaultPos(w, h)));
  };

  onMount(() => {
    ensurePos();
    const onResize = () => ensurePos();
    window.addEventListener("resize", onResize);
    window.visualViewport?.addEventListener("resize", onResize);
    window.visualViewport?.addEventListener("scroll", onResize);
    const mq = window.matchMedia(PHONE_MQ);
    const onMq = () => ensurePos();
    mq.addEventListener?.("change", onMq);
    onCleanup(() => {
      window.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("scroll", onResize);
      mq.removeEventListener?.("change", onMq);
    });
  });

  const resetPosition = () => {
    const w = dockEl?.offsetWidth ?? 48;
    const h = dockEl?.offsetHeight ?? 112;
    const next = defaultPos(w, h);
    setPos(next);
    if (!isPhone()) savePos(next);
  };

  const startDrag = (e: PointerEvent) => {
    if (e.button !== 0) return;
    // On phones, keep the dock pinned; dragging fights the browser chrome.
    if (isPhone()) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const start = pos() ?? defaultPos(dockEl?.offsetWidth ?? 48, dockEl?.offsetHeight ?? 112);
    let moved = false;
    setDragging(true);

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      moved = true;
      setPos(measureAndClamp({ left: start.left + dx, top: start.top + dy }));
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setDragging(false);
      const final = pos();
      if (final) savePos(measureAndClamp(final));
      if (moved) {
        ev.preventDefault();
        (dockEl as HTMLElement | undefined)?.setAttribute("data-suppress-click", "1");
        queueMicrotask(() => dockEl?.removeAttribute("data-suppress-click"));
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const maybeClick = (action: () => void): JSX.EventHandlerUnion<HTMLButtonElement, MouseEvent> => {
    return (e) => {
      if (dockEl?.getAttribute("data-suppress-click") === "1") {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      action();
    };
  };

  const style = (): JSX.CSSProperties => {
    const p = pos();
    if (!p) {
      const safe = safePads();
      return {
        bottom: `calc(${DEFAULT_BOTTOM}px + ${safe.bottom}px)`,
        right: `calc(${DEFAULT_RIGHT}px + ${safe.right}px)`,
      };
    }
    return { left: `${p.left}px`, top: `${p.top}px` };
  };

  return (
    <Show when={!props.obscured}>
      <div
        ref={(el) => {
          dockEl = el;
        }}
        class="fixed z-[58] flex flex-col items-center gap-2" // ui-rules-ignore — existing FAB chrome; z above content, below modals
        classList={{ "cursor-grabbing": dragging(), "cursor-grab": !dragging() && !isPhone() }}
        style={{ ...style(), "touch-action": isPhone() ? "manipulation" : dragging() ? "none" : "manipulation" }}
        onPointerDown={startDrag}
        onDblClick={resetPosition}
        title={isPhone() ? "Baiko and support" : "Drag to move · Double-click to reset position"}
        role="toolbar"
        aria-label="Help and support shortcuts"
      >
        <Show when={props.showSupport}>
          <button // ui-rules-ignore — FAB uses native button for circular hit target
            type="button"
            data-fab-action="support"
            class="flex h-12 w-12 items-center justify-center rounded-full border border-stroke bg-white text-brand-600 shadow-lg transition hover:bg-brand-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
            title="New support ticket"
            aria-label="Open new support ticket"
            onClick={maybeClick(props.onSupportClick)}
          >
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"> {/* ui-rules-ignore — legacy FAB glyph */}
              <path d="M4 7h16v12H4z" stroke-linejoin="round" />
              <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke-linecap="round" />
              <path d="M8 12h8M8 16h5" stroke-linecap="round" />
            </svg>
          </button>
        </Show>
        <button // ui-rules-ignore — FAB uses native button for circular hit target
          type="button"
          data-fab-action="help"
          class={`flex h-12 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg transition hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 ${
            props.baikoLabel && !props.helpOpen ? "min-w-12 gap-1.5 px-3 text-sm font-medium" : "w-12"
          }`}
          aria-label={props.helpOpen ? "Close Baiko" : "Open Baiko"}
          aria-expanded={props.helpOpen}
          title="Baiko (Ctrl+Shift+H)"
          onClick={maybeClick(props.onHelpClick)}
        >
          <Show
            when={props.helpOpen}
            fallback={
              <Show when={props.baikoLabel} fallback={<span class="text-lg" aria-hidden="true">?</span>}>
                <Icon name="act-help" size={20} class="shrink-0" aria-hidden="true" />
                <span>Baiko</span>
              </Show>
            }
          >
            <span class="text-lg" aria-hidden="true">✕</span>
          </Show>
        </button>
      </div>
    </Show>
  );
}
