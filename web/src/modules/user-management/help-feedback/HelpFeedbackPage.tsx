import { A } from "@solidjs/router";
import { createEffect, createSignal, For, Show } from "solid-js";
import { useAuth, hasPermission } from "../../../shared/auth-context";
import { useToast } from "../../../shared/toast";
import { uiLabel } from "../../../shared/branding/uiLabel";
import { Button, type ButtonVariant } from "../../../ui/Button";
import {
  listHelpFeedbackAdmin,
  summarizeHelpFeedback,
  type HelpFeedbackAdminRow,
  type HelpFeedbackSummaryRow,
} from "../../help-assistant/helpApi";
import {
  BaikoReviewQueue,
  BaikoSettingsPanel,
  BaikoUsagePanel,
} from "../../help-assistant/baiko/BaikoAdminPanels";
import "../../help-assistant/baiko/baiko.css";

type Tab = "summary" | "recent" | "baiko-review" | "baiko-settings" | "baiko-usage";

function formatWhen(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString();
  } catch {
    return iso;
  }
}

export default function HelpFeedbackPage() {
  const auth = useAuth();
  const toast = useToast();
  const canRead = () => hasPermission(auth.me, "user_management.users", "read");

  const [tab, setTab] = createSignal<Tab>("summary");
  const [loading, setLoading] = createSignal(true);
  const [summary, setSummary] = createSignal<HelpFeedbackSummaryRow[]>([]);
  const [recent, setRecent] = createSignal<HelpFeedbackAdminRow[]>([]);
  const [days] = createSignal(30);

  const load = async () => {
    if (!canRead()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [sumRes, listRes] = await Promise.all([
      summarizeHelpFeedback({ days: days() }),
      listHelpFeedbackAdmin({ vote: "down", limit: 50 }),
    ]);
    setLoading(false);

    if (sumRes.success && sumRes.data) {
      setSummary(sumRes.data);
    } else {
      toast.error(sumRes.message ?? "Could not load feedback summary.");
      setSummary([]);
    }

    if (listRes.success && listRes.data) {
      setRecent(listRes.data);
    } else {
      toast.error(listRes.message ?? "Could not load recent feedback.");
      setRecent([]);
    }
  };

  createEffect(() => {
    void auth.me;
    void days();
    void load();
  });

  const tabClass = (id: Tab): ButtonVariant => (tab() === id ? "primary" : "secondary");

  return (
    <div class="baiko-root max-w-5xl space-y-6">
      <div>
        <h2 class="text-xl font-semibold text-text-primary">Help & Baiko feedback</h2>
        <p class="mt-1 text-sm text-text-secondary">
          Review Help article votes and Baiko answer feedback. Settings and usage are admin-only.
        </p>
      </div>

      <Show
        when={canRead()}
        fallback={
          <p class="rounded-md border border-warning-border bg-warning-bg px-4 py-3 text-sm text-text-primary">
            You need user management read access to view this page.
          </p>
        }
      >
        <div class="flex flex-wrap items-center gap-2">
          <Button type="button" variant={tabClass("summary")} size="sm" onClick={() => setTab("summary")}>
            Summary
          </Button>
          <Button type="button" variant={tabClass("recent")} size="sm" onClick={() => setTab("recent")}>
            Recent votes
          </Button>
          <Button type="button" variant={tabClass("baiko-review")} size="sm" onClick={() => setTab("baiko-review")}>
            Baiko review
          </Button>
          <Button type="button" variant={tabClass("baiko-settings")} size="sm" onClick={() => setTab("baiko-settings")}>
            Baiko settings
          </Button>
          <Button type="button" variant={tabClass("baiko-usage")} size="sm" onClick={() => setTab("baiko-usage")}>
            Baiko usage
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={loading()} onClick={() => void load()}>
            Refresh
          </Button>
        </div>

        <Show when={loading()}>
          <p class="text-sm text-text-secondary">{uiLabel("common.loading")}</p>
        </Show>

        <Show when={!loading() && tab() === "summary"}>
          <div class="space-y-2">
            <Show when={summary().length === 0}>
              <p class="text-sm text-text-secondary">No down-voted query/article pairs in this window.</p>
            </Show>
            <For each={summary()}>
              {(row) => (
                <div class="rounded-xl border border-stroke bg-surface px-3 py-2 text-sm">
                  <p class="m-0 font-medium text-text-primary">{row.query || "—"}</p>
                  <p class="m-0 text-text-secondary">
                    Down {row.down_votes} · Up {row.up_votes} · {formatWhen(row.last_at)}
                  </p>
                  <Show when={row.article_id}>
                    <A href={`/app/documentation/kb/${row.article_id}`} class="text-brand-700 hover:underline">
                      {row.article_id}
                    </A>
                  </Show>
                </div>
              )}
            </For>
          </div>
        </Show>

        <Show when={!loading() && tab() === "recent"}>
          <div class="space-y-2">
            <Show when={recent().length === 0}>
              <p class="text-sm text-text-secondary">No recent down votes.</p>
            </Show>
            <For each={recent()}>
              {(row) => (
                <div class="rounded-xl border border-stroke bg-surface px-3 py-2 text-sm">
                  <p class="m-0 font-medium text-text-primary">
                    {row.vote} · {row.query || "—"}
                  </p>
                  <p class="m-0 text-text-secondary">
                    {formatWhen(row.created_at)} · {row.user_name || "—"}
                  </p>
                </div>
              )}
            </For>
          </div>
        </Show>

        <Show when={tab() === "baiko-review"}>
          <BaikoReviewQueue />
        </Show>
        <Show when={tab() === "baiko-settings"}>
          <BaikoSettingsPanel />
        </Show>
        <Show when={tab() === "baiko-usage"}>
          <BaikoUsagePanel />
        </Show>
      </Show>
    </div>
  );
}
