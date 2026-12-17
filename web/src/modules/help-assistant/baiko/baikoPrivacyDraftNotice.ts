/**
 * DRAFT (D11, 17 Dec 2026): Client fallback when the privacy notice cannot be loaded.
 * Must stay in sync with api/internal/modules/copilot/privacy.go privacyNoticeText().
 */
export const BAIKO_PRIVACY_DRAFT_NOTICE =
  "Baiko may send masked questions, tool results, and short voice clips to Alibaba Cloud Model Studio in the Singapore region (ap-southeast-1) so Qwen can answer. " +
  "Alibaba states they do not use your data for model training; call data is stored per their Model Studio terms. " +
  "Nothing is posted in Bluearm until you Approve. You can export or delete your Baiko chats anytime. " +
  "Deleting your chats removes run records too; approval audits stay, and voice time/cost rows stay for limits and billing (no recording content). " +
  "More detail: Alibaba Model Studio privacy notice and Singapore region endpoints.";

const PENDING_KEY_PREFIX = "baiko.privacy.ackPending";

export function baikoPrivacyPendingKey(tenantId: number, userId: number) {
  return `${PENDING_KEY_PREFIX}:${tenantId}:${userId}`;
}

export function readBaikoAckPending(tenantId: number, userId: number) {
  try {
    return localStorage.getItem(baikoPrivacyPendingKey(tenantId, userId)) === "1";
  } catch {
    return false;
  }
}

export function writeBaikoAckPending(tenantId: number, userId: number) {
  try {
    localStorage.setItem(baikoPrivacyPendingKey(tenantId, userId), "1");
  } catch {
    /* ignore */
  }
}

export function clearBaikoAckPending(tenantId: number, userId: number) {
  try {
    localStorage.removeItem(baikoPrivacyPendingKey(tenantId, userId));
  } catch {
    /* ignore */
  }
}