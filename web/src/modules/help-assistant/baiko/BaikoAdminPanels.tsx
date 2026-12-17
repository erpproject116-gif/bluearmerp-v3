import { createSignal, For, Show, createEffect, createMemo } from "solid-js";
import { Button } from "../../../ui/Button";
import { Banner } from "../../../ui/Banner";
import {
  fetchBaikoAdminFeedback,
  fetchBaikoAdminSettings,
  fetchBaikoAdminUsage,
  patchBaikoAdminFeedback,
  patchBaikoAdminSettings,
} from "../helpApi";
import "./baiko.css";

const MASK_OPTIONS = [
  { id: "off", label: "Off" },
  { id: "contacts", label: "Contacts" },
  { id: "names", label: "All names" },
];

export function BaikoReviewQueue() {
  const [items, setItems] = createSignal<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = createSignal(true);

  const load = async () => {
    setLoading(true);
    const res = await fetchBaikoAdminFeedback("new");
    setLoading(false);
    if (res.success && res.data?.items) setItems(res.data.items);
  };

  createEffect(() => {
    void load();
  });

  return (
    <div class="baiko-root space-y-3">
      <p class="m-0 text-sm text-text-secondary">Baiko thumbs-down answers waiting for review.</p>
      <Show when={loading()}>
        <p class="text-sm text-text-secondary">Loading…</p>
      </Show>
      <Show when={!loading() && items().length === 0}>
        <p class="text-sm text-text-secondary">No new Baiko feedback.</p>
      </Show>
      <For each={items()}>
        {(row) => (
          <div class="rounded-xl border border-stroke bg-surface px-3 py-3 text-sm">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-full border border-stroke bg-panel px-2 py-0.5 text-sm text-label">
                {String(row.reason_code || "no reason")}
              </span>
              <span class="text-text-secondary">{String(row.vote)}</span>
            </div>
            <Show when={row.correction}>
              <p class="mt-2 m-0 text-text-primary">{String(row.correction)}</p>
            </Show>
            <p class="mt-1 m-0 text-sm text-text-secondary">
              Run {String(row.run_id || "—")}
              {row.draft_id ? ` · Draft ${String(row.draft_id).slice(0, 8)}` : ""}
            </p>
            <div class="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                class="min-h-11"
                onClick={() => void patchBaikoAdminFeedback(Number(row.id), "reviewed").then(load)}
              >
                Mark reviewed
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class="min-h-11"
                onClick={() => void patchBaikoAdminFeedback(Number(row.id), "ignored").then(load)}
              >
                Ignore
              </Button>
            </div>
          </div>
        )}
      </For>
    </div>
  );
}

export function BaikoSettingsPanel() {
  const [settings, setSettings] = createSignal<Record<string, unknown>>({});
  const [saving, setSaving] = createSignal(false);
  const [note, setNote] = createSignal("");
  const [confirmOpen, setConfirmOpen] = createSignal(false);

  createEffect(() => {
    void fetchBaikoAdminSettings().then((res) => {
      if (res.success && res.data) setSettings(res.data);
    });
  });

  const rolesText = () => {
    const raw = settings().allowed_role_codes;
    if (Array.isArray(raw)) return raw.join(", ");
    return "";
  };

  const save = async () => {
    setSaving(true);
    const roles = rolesText()
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await patchBaikoAdminSettings({
      enabled: settings().enabled,
      voice_enabled: settings().voice_enabled,
      masking_level: settings().masking_level,
      retention_days: Number(settings().retention_days) || 180,
      allowed_role_codes: roles,
      proactive_briefing_enabled: settings().proactive_briefing_enabled,
      openai_compat_enabled: settings().openai_compat_enabled,
      daily_token_budget: settings().daily_token_budget,
      user_daily_token_budget: settings().user_daily_token_budget,
      monthly_peso_budget: settings().monthly_peso_budget,
      daily_voice_seconds_budget: settings().daily_voice_seconds_budget,
      user_daily_voice_seconds_budget: settings().user_daily_voice_seconds_budget,
    });
    setSaving(false);
    setConfirmOpen(false);
    setNote(res.success ? "Settings saved. Change is audited." : res.message || "Could not save.");
  };

  const toggle = (key: string) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const setField = (key: string, value: unknown) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div class="baiko-root space-y-4 text-sm">
      <p class="m-0 text-text-secondary">Company Baiko controls (admin only). Every save is audited.</p>

      <div class="rounded-xl border border-stroke bg-surface px-4 py-2">
        <div class="baiko-set-row">
          <div class="baiko-l">
            <b>Baiko enabled</b>
            <span>Turn off to hide composer for everyone.</span>
          </div>
          <Button type="button" variant={settings().enabled ? "primary" : "secondary"} size="sm" class="min-h-11" onClick={() => toggle("enabled")}>
            {settings().enabled ? "On" : "Off"}
          </Button>
        </div>
        <div class="baiko-set-row">
          <div class="baiko-l">
            <b>Voice messages</b>
            <span>Hold-to-talk mic when on.</span>
          </div>
          <Button type="button" variant={settings().voice_enabled ? "primary" : "secondary"} size="sm" class="min-h-11" onClick={() => toggle("voice_enabled")}>
            {settings().voice_enabled ? "On" : "Off"}
          </Button>
        </div>
        <div class="baiko-set-row">
          <div class="baiko-l">
            <b>Morning briefing</b>
            <span>Show a short briefing on the Baiko home screen.</span>
          </div>
          <Button
            type="button"
            variant={settings().proactive_briefing_enabled ? "primary" : "secondary"}
            size="sm"
            class="min-h-11"
            onClick={() => toggle("proactive_briefing_enabled")}
          >
            {settings().proactive_briefing_enabled ? "On" : "Off"}
          </Button>
        </div>
        <div class="baiko-set-row">
          <div class="baiko-l">
            <b>Outside chat tools</b>
            <span>OpenAI-compatible endpoint (off by default).</span>
          </div>
          <Button
            type="button"
            variant={settings().openai_compat_enabled ? "primary" : "secondary"}
            size="sm"
            class="min-h-11"
            onClick={() => toggle("openai_compat_enabled")}
          >
            {settings().openai_compat_enabled ? "On" : "Off"}
          </Button>
        </div>
        <div class="baiko-set-row">
          <div class="baiko-l">
            <b>Privacy filter</b>
            <span>How much personal detail Baiko may show.</span>
          </div>
          <div class="baiko-seg">
            <For each={MASK_OPTIONS}>
              {(opt) => (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  class={`!rounded-none !border-0 ${String(settings().masking_level || "contacts") === opt.id ? "baiko-on" : ""}`}
                  onClick={() => setField("masking_level", opt.id)}
                >
                  {opt.label}
                </Button>
              )}
            </For>
          </div>
        </div>
        <div class="baiko-set-row">
          <div class="baiko-l">
            <b>Retention (days)</b>
            <span>How long chats are kept.</span>
          </div>
          <input
            type="number"
            min={30}
            class="w-24 rounded-lg border border-stroke bg-surface px-2 py-1.5 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600"
            value={Number(settings().retention_days) || 180}
            onInput={(e) => setField("retention_days", Number(e.currentTarget.value))}
          />
        </div>
        <div class="baiko-set-row">
          <div class="baiko-l">
            <b>Allowed roles</b>
            <span>Comma-separated role codes. Empty = all roles with Baiko permission.</span>
          </div>
          <input
            type="text"
            class="min-w-40 flex-1 rounded-lg border border-stroke bg-surface px-2 py-1.5 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600"
            value={rolesText()}
            placeholder="owner, store_admin"
            onInput={(e) => setField("allowed_role_codes", e.currentTarget.value.split(",").map((s) => s.trim()).filter(Boolean))}
          />
        </div>
        <div class="baiko-set-row">
          <div class="baiko-l">
            <b>Daily token budget</b>
            <span>Company cap (tokens / day).</span>
          </div>
          <input
            type="number"
            class="w-32 rounded-lg border border-stroke bg-surface px-2 py-1.5 text-sm baiko-num focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600"
            value={Number(settings().daily_token_budget) || 0}
            onInput={(e) => setField("daily_token_budget", Number(e.currentTarget.value))}
          />
        </div>
        <div class="baiko-set-row">
          <div class="baiko-l">
            <b>Monthly ₱ budget</b>
            <span>Estimated spend ceiling.</span>
          </div>
          <input
            type="number"
            class="w-32 rounded-lg border border-stroke bg-surface px-2 py-1.5 text-sm baiko-num focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600"
            value={Number(settings().monthly_peso_budget) || 0}
            onInput={(e) => setField("monthly_peso_budget", Number(e.currentTarget.value))}
          />
        </div>
      </div>

      <Show when={!confirmOpen()}>
        <Button type="button" variant="primary" size="sm" class="min-h-11" disabled={saving()} onClick={() => setConfirmOpen(true)}>
          Save Baiko settings
        </Button>
      </Show>
      <Show when={confirmOpen()}>
        <Banner
          tone="warn"
          title="Confirm save"
          action={
            <div class="flex gap-2">
              <Button type="button" variant="ghost" size="sm" class="min-h-11" onClick={() => setConfirmOpen(false)}>
                Cancel
              </Button>
              <Button type="button" variant="primary" size="sm" class="min-h-11" disabled={saving()} onClick={() => void save()}>
                Save
              </Button>
            </div>
          }
        >
          This change is audited. Continue?
        </Banner>
      </Show>
      <Show when={note()}>
        <p class="m-0 text-text-secondary">{note()}</p>
      </Show>
      <a class="text-brand-700 underline" href="/api/v1/copilot/admin/audit/export.csv">
        Download audit CSV
      </a>
    </div>
  );
}

export function BaikoUsagePanel() {
  const [data, setData] = createSignal<Record<string, unknown> | null>(null);

  createEffect(() => {
    void fetchBaikoAdminUsage(14).then((res) => {
      if (res.success && res.data) setData(res.data);
    });
  });

  const tokens = () => (Array.isArray(data()?.tokens_by_day) ? (data()!.tokens_by_day as Array<Record<string, unknown>>) : []);
  const voice = () => (Array.isArray(data()?.voice_by_day) ? (data()!.voice_by_day as Array<Record<string, unknown>>) : []);
  const alerts = () => (Array.isArray(data()?.alerts) ? (data()!.alerts as Array<Record<string, unknown>>) : []);
  const budgets = () => (data()?.budgets as Record<string, unknown> | undefined) || {};

  const totalTokens = createMemo(() => tokens().reduce((s, r) => s + Number(r.tokens || 0), 0));
  const totalPeso = createMemo(() => tokens().reduce((s, r) => s + Number(r.peso || 0), 0));
  const maxTok = createMemo(() => Math.max(1, ...tokens().map((r) => Number(r.tokens || 0))));
  const dailyCap = createMemo(() => Number(budgets().daily_tokens) || 0);

  return (
    <div class="baiko-root space-y-4 text-sm">
      <div class="baiko-kpis">
        <div class="baiko-kpi">
          <div class="baiko-v baiko-num">{totalTokens().toLocaleString()}</div>
          <div class="baiko-k">Tokens (14 days)</div>
        </div>
        <div class="baiko-kpi">
          <div class="baiko-v baiko-num">₱{totalPeso().toFixed(2)}</div>
          <div class="baiko-k">Est. spend</div>
        </div>
        <div class="baiko-kpi">
          <div class="baiko-v baiko-num">{alerts().length}</div>
          <div class="baiko-k">Budget alerts</div>
        </div>
      </div>

      <div>
        <p class="m-0 mb-2 font-medium text-text-primary">Tokens per day</p>
        <Show when={tokens().length === 0}>
          <p class="text-text-secondary">No token usage yet.</p>
        </Show>
        <Show when={tokens().length > 0}>
          <div class="baiko-bars" aria-hidden="true">
            <For each={[...tokens()].reverse()}>
              {(row) => {
                const h = Math.max(4, Math.round((Number(row.tokens || 0) / maxTok()) * 100));
                const over = dailyCap() > 0 && Number(row.tokens || 0) >= dailyCap() * 0.8;
                return <i class={over ? "baiko-cap" : ""} style={{ height: `${h}%` }} title={String(row.date)} />;
              }}
            </For>
          </div>
          <ul class="mt-2 m-0 list-none space-y-1 p-0 text-text-secondary">
            <For each={tokens()}>
              {(row) => (
                <li class="baiko-num">
                  {String(row.date)} · {String(row.tokens)} tokens · ₱{Number(row.peso || 0).toFixed(2)}
                </li>
              )}
            </For>
          </ul>
        </Show>
      </div>

      <div>
        <p class="m-0 mb-1 font-medium text-text-primary">Voice seconds</p>
        <Show when={voice().length === 0}>
          <p class="text-text-secondary">No voice usage yet.</p>
        </Show>
        <For each={voice()}>
          {(row) => (
            <p class="m-0 text-text-secondary baiko-num">
              {String(row.date)} · {String(row.seconds)} s
            </p>
          )}
        </For>
      </div>

      <div>
        <p class="m-0 mb-1 font-medium text-text-primary">Budget alerts (incl. 80%)</p>
        <Show when={alerts().length === 0}>
          <p class="text-text-secondary">No alerts.</p>
        </Show>
        <For each={alerts()}>
          {(row) => (
            <p class="m-0 text-text-secondary">
              {String(row.kind)} · {String(row.period)}
            </p>
          )}
        </For>
      </div>
    </div>
  );
}
