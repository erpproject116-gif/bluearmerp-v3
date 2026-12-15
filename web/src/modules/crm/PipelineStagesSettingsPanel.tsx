import { For, Show, createSignal } from "solid-js";
import { Field, inputClass } from "../../shared/SpreadsheetGrid";
import { canManageCrmRules, useAuth } from "../../shared/auth-context";
import {
  createPipelineStage,
  patchPipelineStage,
  useInvalidatePipelineStages,
  usePipelineStages,
  type PipelineStage,
} from "../../shared/useCrmLeads";
import { useToast } from "../../shared/toast";
import { Button } from "../../ui";

function StageEditor(props: { kind: "lead" | "opportunity"; title: string }) {
  const auth = useAuth();
  const canEdit = () => canManageCrmRules(auth.me);
  const toast = useToast();
  const invalidate = useInvalidatePipelineStages();
  const stages = usePipelineStages(() => ({ entity_kind: props.kind, include_inactive: true }));

  const [newKey, setNewKey] = createSignal("");
  const [newLabel, setNewLabel] = createSignal("");
  const [saving, setSaving] = createSignal(false);

  const saveRow = async (row: PipelineStage, patch: Partial<PipelineStage>) => {
    if (!canEdit()) return;
    const res = await patchPipelineStage(row.id, patch);
    if (!res.success) {
      toast.warning(res.message ?? "Could not update stage.");
      return;
    }
    invalidate();
  };

  const addStage = async () => {
    if (!canEdit()) return;
    const key = newKey().trim().toLowerCase();
    const label = newLabel().trim();
    if (!key || !label) {
      toast.warning("Key and label are required.");
      return;
    }
    setSaving(true);
    const res = await createPipelineStage({
      entity_kind: props.kind,
      stage_key: key,
      label,
      sort_order: 100,
    });
    setSaving(false);
    if (!res.success) {
      toast.warning(res.message ?? "Could not add stage.");
      return;
    }
    setNewKey("");
    setNewLabel("");
    invalidate();
    toast.success("Stage added.");
  };

  return (
    <section class="rounded-xl border border-stroke bg-white p-4 shadow-sm">
      <h3 class="font-medium text-text-primary">{props.title}</h3>
      <p class="mt-1 text-sm text-text-secondary">
        Rename labels, change order, or add stages. System stages cannot be turned off.
      </p>
      <div class="mt-3 space-y-3">
        <For each={stages.data ?? []}>
          {(row) => (
            <div class="grid gap-2 rounded-lg border border-stroke p-3 sm:grid-cols-3">
              <div>
                <p class="text-xs text-text-secondary">
                  Key <code>{row.stage_key}</code>
                  <Show when={row.is_system}> · system</Show>
                </p>
                <input // ui-rules-ignore — native for compact settings grid
                  class={inputClass + " mt-1"}
                  value={row.label}
                  disabled={!canEdit()}
                  onChange={(e) => void saveRow(row, { label: e.currentTarget.value })}
                />
              </div>
              <Field label="Order">
                <input // ui-rules-ignore
                  type="number"
                  class={inputClass}
                  value={row.sort_order}
                  disabled={!canEdit()}
                  onChange={(e) => void saveRow(row, { sort_order: Number(e.currentTarget.value) || 0 })}
                />
              </Field>
              <label class="flex items-center gap-2 self-end text-sm">
                <input
                  type="checkbox"
                  checked={row.is_active}
                  disabled={!canEdit() || row.is_system}
                  onChange={(e) => void saveRow(row, { is_active: e.currentTarget.checked })}
                />
                Active
              </label>
            </div>
          )}
        </For>
      </div>
      <Show when={canEdit()}>
        <div class="mt-4 grid gap-2 border-t border-stroke pt-4 sm:grid-cols-3">
          <Field label="New key">
            <input // ui-rules-ignore
              class={inputClass}
              value={newKey()}
              onInput={(e) => setNewKey(e.currentTarget.value)}
              placeholder="follow_up"
            />
          </Field>
          <Field label="Label">
            <input // ui-rules-ignore
              class={inputClass}
              value={newLabel()}
              onInput={(e) => setNewLabel(e.currentTarget.value)}
              placeholder="Follow up"
            />
          </Field>
          <div class="self-end">
            <Button variant="primary" loading={saving()} onClick={() => void addStage()}>
              Add stage
            </Button>
          </div>
        </div>
      </Show>
    </section>
  );
}

export function PipelineStagesSettingsPanel() {
  return (
    <div id="pipeline-stages" class="mt-8 space-y-4">
      <h2 class="text-lg font-semibold text-text-primary">Pipeline stages</h2>
      <StageEditor kind="lead" title="Lead statuses" />
      <StageEditor kind="opportunity" title="Opportunity stages" />
    </div>
  );
}
