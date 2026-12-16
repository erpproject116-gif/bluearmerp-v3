# Version 1 decisions: recommendations

**Status:** these are **recommendations** from the senior-developer review on 16 Dec 2026. **John has not confirmed them yet.** Cursor must treat them as the proposed defaults, list them in the preflight report, and not treat them as approved until John confirms.

| # | Decision | Recommendation (not yet confirmed) | Why |
|---|---|---|---|
| 1 | Masking default before sending to Qwen | **Mask customer contact details** (phones, emails, TINs, bank numbers). Customer names stay. Each company can switch to masking all names. | Contact details are the sensitive identifiers and hiding them barely affects answers. Names help Baiko understand questions like "Juan Cruz balance"; the server looks up the customer itself, so Qwen mostly gets record ids. |
| 2 | Retention of chat data | **180 days** for chats and run records. The record of who approved or denied a draft is an audit trail and follows the normal audit retention instead of being deleted with chats. | Long enough for the weekly feedback review and problem checks, short enough for privacy. |
| 3 | OpenAI-style connection for outside tools (`/copilot/openai/v1/*`) | **Off by default.** Keep the code, switched off. | It exists so outside chat apps like Open WebUI can reach Baiko, which John ruled out. |
| 4 | Where admin controls go | **Tabs inside the existing Help feedback admin page content.** | No new route, so the sidebar and nav stay untouched (NAV LOCK). |
| 5 | Voice | **Decided by John (16 Dec 2026):** voice messages via Alibaba speech-to-text in Singapore, see `VOICE-PLAN.md`. Built after the core agent. No browser speech, no live conversation. | Keeps one provider; small cost per clip. |
| 6 | Installed app start page | **Keep `/app/production`.** Optionally add a "Baiko" shortcut on the app icon (needs John's OK). | The app is described as floor-first; changing the start page affects everyone who installed it. |
| 7 | Companies with locked commercial access | **They can ask and read, but cannot approve drafts.** Approving follows the same lock as the screen that creates that record. | The lock covers companies in Day 1 setup, awaiting payment, or cancelled (`platform/middleware/commercial.go`). `/copilot` is exempt today, so those companies could create records through Baiko that normal screens block. |
| 8 | Backend (`api/**`) and migrations in scope | **Yes, in scope.** | Almost all safety work lives in the Go backend and new tables: stored drafts, permission checks, masking, settings, retention. Cursor still changes nothing until John says "go" and commits nothing without John's OK. |

## Open checks (item 9 of the discussion)

| Check | Status | What to do |
|---|---|---|
| Alibaba region | **Answered by John:** Qwen is hosted in Singapore, the same region as ECS. | The code default is Alibaba's international address (`https://dashscope-intl.aliyuncs.com/compatible-mode/v1`). In preflight, confirm production `DASHSCOPE_BASE_URL` points at the Singapore workspace address (`https://{workspace-id}.ap-southeast-1.maas.aliyuncs.com/compatible-mode/v1`, see `docs/runbooks/dashscope-rfq-ai.md`). |
| Alibaba data terms | Still unchecked. | A person reads Alibaba's Singapore terms on whether prompts are stored or used for training. The first-use privacy notice must match. |
| Tool calling | Still unchecked. | Small test at the start with a staging key and no customer data. If the model cannot call tools, the keyword fallback still works; pick a Qwen model that can before Phase 1. |
| Baiko on a real phone | Still unchecked. | Screenshot the current Baiko page at phone width before the phone phase. The mockups are design targets, not pictures of today's screen. |
