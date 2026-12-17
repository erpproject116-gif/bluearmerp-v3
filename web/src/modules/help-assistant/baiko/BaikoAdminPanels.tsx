import { createSignal, For, Show, createEffect } from "solid-js";
import { Button } from "../../../ui/Button";
import {
  fetchBaikoAdminFeedback,
  fetchBaikoAdminSettings,
  fetchBaikoAdminUsage,
  patchBaikoAdminFeedback,
  patchBaikoAdminSettings,
} from "../helpApi";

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
    <div class="space-y-3">
      <p class="text-sm text-text-secondary">Baiko thumbs-down answers waiting for review.</p>
      <Show when={loading()}>
        <p class="text-sm text-text-secondary">Loading…</p>
      </Show>
      <Show when={!loading() && items().length === 0}>
        <p class="text-sm text-text-secondary">No new Baiko feedback.</p>
      </Show>
      <For each={items()}>
        {(row) => (
          <div class="rounded-xl border border-stroke bg-surface px-3 py-2 text-sm">
            <p class="m-0 font-medium text-text-primary">
              {String(row.vote)} · {String(row.reason_code || "no reason")}
            </p>
            <Show when={row.correction}>
              <p class="mt-1 m-0 text-text-secondary">{String(row.correction)}</p>
            </Show>
            <div class="mt-2 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void patchBaikoAdminFeedback(Number(row.id), "reviewed").then(load)}
              >
                Mark reviewed
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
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

  createEffect(() => {
    void fetchBaikoAdminSettings().then((res) => {
      if (res.success && res.data) setSettings(res.data);
    });
  });

  const save = async () => {
    setSaving(true);
    const res = await patchBaikoAdminSettings({
      enabled: settings().enabled,
      voice_enabled: settings().voice_enabled,
      masking_level: settings().masking_level,
      proactive_briefing_enabled: settings().proactive_briefing_enabled,
      openai_compat_enabled: settings().openai_compat_enabled,
      daily_token_budget: settings().daily_token_budget,
      user_daily_token_budget: settings().user_daily_token_budget,
      monthly_peso_budget: settings().monthly_peso_budget,
      daily_voice_seconds_budget: settings().daily_voice_seconds_budget,
      user_daily_voice_seconds_budget: settings().user_daily_voice_seconds_budget,
    });
    setSaving(false);
    setNote(res.success ? "Settings saved." : res.message || "Could not save.");
  };

  const toggle = (key: string) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div class="space-y-3 text-sm">
      <p class="text-text-secondary">Company Baiko controls (admin only).</p>
      <label class="flex items-center gap-2">
        <input type="checkbox" checked={!!settings().enabled} onChange={() => toggle("enabled")} />
        Baiko enabled
      </label>
      <label class="flex items-center gap-2">
        <input type="checkbox" checked={!!settings().voice_enabled} onChange={() => toggle("voice_enabled")} />
        Voice messages
      </label>
      <label class="flex items-center gap-2">
        <input
          type="checkbox"
          checked={!!settings().proactive_briefing_enabled}
          onChange={() => toggle("proactive_briefing_enabled")}
        />
        Morning briefing
      </label>
      <Button type="button" variant="primary" size="sm" disabled={saving()} onClick={() => void save()}>
        Save Baiko settings
      </Button>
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

  return (
    <div class="space-y-4 text-sm">
      <div>
        <p class="font-medium text-text-primary m-0">Tokens (14 days)</p>
        <Show when={tokens().length === 0}>
          <p class="text-text-secondary">No token usage yet.</p>
        </Show>
        <For each={tokens()}>
          {(row) => (
            <p class="m-0 text-text-secondary">
              {String(row.date)} · {String(row.tokens)} tokens · ₱{String(row.peso)}
            </p>
          )}
        </For>
      </div>
      <div>
        <p class="font-medium text-text-primary m-0">Voice seconds</p>
        <Show when={voice().length === 0}>
          <p class="text-text-secondary">No voice usage yet.</p>
        </Show>
        <For each={voice()}>
          {(row) => (
            <p class="m-0 text-text-secondary">
              {String(row.date)} · {String(row.seconds)} s
            </p>
          )}
        </For>
      </div>
      <div>
        <p class="font-medium text-text-primary m-0">Budget alerts (incl. 80%)</p>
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
