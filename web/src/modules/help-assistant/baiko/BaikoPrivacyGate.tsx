import { createSignal, onMount, Show, type JSX } from "solid-js";
import { Modal } from "../../../shared/Modal";
import { Button } from "../../../ui/Button";
import { getActiveTenantId } from "../../../shared/activeContext";
import { useAuth } from "../../../shared/auth-context";
import {
  ackBaikoPrivacy,
  deleteBaikoMyData,
  downloadBaikoMyData,
  fetchBaikoPrivacy,
} from "../helpApi";
import {
  BAIKO_PRIVACY_DRAFT_NOTICE,
  clearBaikoAckPending,
  readBaikoAckPending,
  writeBaikoAckPending,
} from "./baikoPrivacyDraftNotice";

/**
 * First-use privacy notice (P3.2). Fail-safe: notice load or ack save errors never block Baiko.
 * Server does not require acknowledgement (D11 draft until product owner approves wording).
 */
export function BaikoPrivacyGate(props: {
  onDataDeleted?: () => void;
  children: JSX.Element;
}) {
  const auth = useAuth();
  const [loading, setLoading] = createSignal(true);
  const [unlocked, setUnlocked] = createSignal(false);
  const [showNotice, setShowNotice] = createSignal(false);
  const [useFallbackNotice, setUseFallbackNotice] = createSignal(false);
  const [notice, setNotice] = createSignal("");
  const [status, setStatus] = createSignal("");
  const [busy, setBusy] = createSignal(false);
  const [deleteOpen, setDeleteOpen] = createSignal(false);

  const tenantUserIds = () => {
    const tenantId = getActiveTenantId() ?? 0;
    const userId = auth.me?.user?.id ?? 0;
    return { tenantId, userId };
  };

  const retryQuietAck = async () => {
    const { tenantId, userId } = tenantUserIds();
    if (!readBaikoAckPending(tenantId, userId)) return;
    try {
      const res = await ackBaikoPrivacy();
      if (res.success) clearBaikoAckPending(tenantId, userId);
    } catch {
      /* retry next open */
    }
  };

  const refresh = async () => {
    setLoading(true);
    try {
      const { tenantId, userId } = tenantUserIds();
      if (readBaikoAckPending(tenantId, userId)) void retryQuietAck();
      try {
        const res = await fetchBaikoPrivacy();
        if (res.success && res.data) {
          const acked = Boolean(res.data.acked);
          setNotice(String(res.data.notice ?? ""));
          setUseFallbackNotice(false);
          if (acked) {
            setUnlocked(true);
            setShowNotice(false);
            clearBaikoAckPending(tenantId, userId);
          } else {
            setUnlocked(false);
            setShowNotice(true);
          }
          return;
        }
      } catch {
        /* fall through to draft notice */
      }
      setNotice(BAIKO_PRIVACY_DRAFT_NOTICE);
      setUseFallbackNotice(true);
      setShowNotice(true);
      setUnlocked(false);
    } finally {
      setLoading(false);
    }
  };

  onMount(() => {
    void refresh();
  });

  const enterChat = (markPendingAck: boolean) => {
    const { tenantId, userId } = tenantUserIds();
    if (markPendingAck) writeBaikoAckPending(tenantId, userId);
    setUnlocked(true);
    setShowNotice(false);
  };

  const onContinue = () => {
    enterChat(false);
    void retryQuietAck();
  };

  const onGotIt = async () => {
    setBusy(true);
    try {
      const res = await ackBaikoPrivacy();
      if (res.success) {
        const { tenantId, userId } = tenantUserIds();
        clearBaikoAckPending(tenantId, userId);
        setUnlocked(true);
        setShowNotice(false);
        return;
      }
    } catch {
      /* fail-safe: still open chat */
    } finally {
      setBusy(false);
    }
    enterChat(true);
    void retryQuietAck();
  };

  const onDownload = async () => {
    setBusy(true);
    setStatus("");
    try {
      const res = await downloadBaikoMyData();
      if (!res.ok) {
        setStatus("Couldn't download your chats. Try again.");
        return;
      }
      setStatus("Download started.");
    } catch {
      setStatus("Couldn't download your chats. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const onConfirmDelete = async () => {
    setBusy(true);
    try {
      const res = await deleteBaikoMyData();
      if (!res.success) {
        setStatus(res.message || "Couldn't delete your chats. Try again.");
        return;
      }
      setDeleteOpen(false);
      setStatus("");
      props.onDataDeleted?.();
      setUnlocked(false);
      setShowNotice(true);
      setUseFallbackNotice(false);
      await refresh();
    } catch {
      setStatus("Couldn't delete your chats. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const noticeText = () => (useFallbackNotice() ? BAIKO_PRIVACY_DRAFT_NOTICE : notice() || BAIKO_PRIVACY_DRAFT_NOTICE);

  return (
    <div class="flex min-h-0 min-w-0 flex-1 flex-col">
      <Show when={loading()}>
        <div class="border-b border-stroke bg-surface px-4 py-3 text-sm text-text-secondary" role="status">
          Checking privacy notice…
        </div>
      </Show>

      <Show when={!loading() && showNotice() && !unlocked()}>
        <div class="space-y-4 border-b border-stroke bg-surface px-4 py-4" role="region" aria-label="Baiko privacy notice">
          <p class="m-0 text-sm font-medium text-text-primary">Before you use Baiko</p>
          <Show when={useFallbackNotice()}>
            <p class="m-0 text-sm text-text-secondary">Draft notice — we could not load the latest text from the server.</p>
          </Show>
          <p class="m-0 text-sm leading-relaxed text-text-secondary">{noticeText()}</p>
          <Button
            type="button"
            variant="primary"
            disabled={busy()}
            onClick={() => (useFallbackNotice() ? void onContinue() : void onGotIt())}
          >
            {useFallbackNotice() ? "Continue" : "Got it"}
          </Button>
        </div>
      </Show>

      <Show when={!loading() && unlocked()}>
        <div class="flex min-h-0 min-w-0 flex-1 flex-col">
          <div class="flex shrink-0 flex-wrap items-center gap-2 border-b border-stroke bg-surface px-4 py-2">
            <span class="text-sm text-text-secondary">My Baiko data</span>
            <Button type="button" variant="ghost" size="sm" disabled={busy()} onClick={() => void onDownload()}>
              Download my chats
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={busy()} onClick={() => setDeleteOpen(true)}>
              Delete my chats
            </Button>
            <Show when={status()}>
              <span class="text-sm text-text-secondary">{status()}</span>
            </Show>
          </div>
          {props.children}
        </div>
      </Show>

      <Modal open={deleteOpen()} title="Delete my Baiko chats?" onClose={() => !busy() && setDeleteOpen(false)}>
        <p class="m-0 text-sm text-text-secondary">
          This removes your Baiko chats, run records, and notes. Approval audit records stay, and voice time/cost rows
          stay for limits and billing. You will see the privacy notice again before asking Baiko.
        </p>
        <div class="mt-4 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" disabled={busy()} onClick={() => setDeleteOpen(false)}>
            Keep chats
          </Button>
          <Button type="button" variant="danger" disabled={busy()} onClick={() => void onConfirmDelete()}>
            Delete my chats
          </Button>
        </div>
      </Modal>
    </div>
  );
}