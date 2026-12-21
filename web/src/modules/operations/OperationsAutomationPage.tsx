import { For, Show, createSignal } from "solid-js";
import { A } from "@solidjs/router";
import { EntityModal, Field, SpreadsheetGrid, inputClass } from "../../shared/SpreadsheetGrid";
import { hasPermission, useAuth } from "../../shared/auth-context";
import { useToast } from "../../shared/toast";
import { useListState } from "../../shared/useListState";
import {
  createAutomationRule,
  deleteAutomationRule,
  patchAutomationRule,
  useInvalidateAutomationRules,
  useOperationsAutomationRules,
  type AutomationRule,
} from "../../shared/useOperations";
import { Button } from "../../ui/Button";
import { OperationsLayout } from "./OperationsLayout";
import { OperationsWorkspaceSelector, useOperationsWorkspace } from "./operationsWorkspace";

const TRIGGER_OPTIONS = [
  { value: "work_item.created", label: "Work item created" },
  { value: "work_item.column_changed", label: "Column changed" },
  { value: "work_item.status_changed", label: "Status changed" },
  { value: "work_item.quotation_created", label: "Work item → quotation" },
  { value: "workspace.created", label: "Workspace created" },
  { value: "booking.created", label: "Booking created" },
  { value: "booking.status_changed", label: "Booking status changed" },
  { value: "crm.follow_up.created", label: "CRM follow-up created" },
  { value: "crm.follow_up.updated", label: "CRM follow-up updated" },
  { value: "crm.follow_up.stage_changed", label: "CRM follow-up stage changed" },
  { value: "crm.alert.created", label: "CRM alert created" },
  { value: "crm.lead.created", label: "Lead created" },
  { value: "quotation.created", label: "Quotation created" },
  { value: "finance.official_receipt.created", label: "Official receipt (payment) created" },
] as const;

const ACTION_OPTIONS = [
  { value: "notify", label: "Notify (Activity Log)" },
  { value: "log", label: "Log event" },
  { value: "set_status", label: "Set status (work item only)" },
  { value: "set_priority", label: "Set priority (work item only)" },
  { value: "email", label: "Email (requires mail configured)" },
] as const;

const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Done" },
  { value: "blocked", label: "Blocked" },
] as const;

const PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
] as const;

function ChoiceGroup(props: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Field label={props.label}>
      <div class="flex flex-wrap gap-2" role="group" aria-label={props.label}>
        <For each={[...props.options]}>
          {(opt) => (
            <Button
              type="button"
              size="sm"
              variant={props.value === opt.value ? "primary" : "secondary"}
              onClick={() => props.onChange(opt.value)}
            >
              {opt.label}
            </Button>
          )}
        </For>
      </div>
    </Field>
  );
}

export default function OperationsAutomationPage() {
  const auth = useAuth();
  const toast = useToast();
  const invalidateRules = useInvalidateAutomationRules();
  const { workspaceId } = useOperationsWorkspace();
  const canWrite = () => hasPermission(auth.me, "operations.automation", "write");
  const [modalOpen, setModalOpen] = createSignal(false);
  const [deleteTarget, setDeleteTarget] = createSignal<AutomationRule | null>(null);
  const [ruleName, setRuleName] = createSignal("");
  const [triggerEvent, setTriggerEvent] = createSignal("work_item.created");
  const [actionType, setActionType] = createSignal("notify");
  const [message, setMessage] = createSignal("Automation triggered.");
  const [emailTo, setEmailTo] = createSignal("");
  const [setStatus, setSetStatus] = createSignal("done");
  const [setPriority, setSetPriority] = createSignal("high");
  const [saving, setSaving] = createSignal(false);
  const [deleting, setDeleting] = createSignal(false);

  const { page, setPage, pageSize, setPageSize } = useListState("rule_name", 25);
  const rules = useOperationsAutomationRules(() => ({
    workspace_id: workspaceId() ?? undefined,
    page: page(),
    pageSize: pageSize(),
  }));

  const openNew = () => {
    setRuleName("");
    setTriggerEvent("work_item.created");
    setActionType("notify");
    setMessage("Automation triggered.");
    setEmailTo("");
    setSetStatus("done");
    setSetPriority("high");
    setModalOpen(true);
  };

  const actionConfig = () => {
    switch (actionType()) {
      case "set_status":
        return { status: setStatus() };
      case "set_priority":
        return { priority: setPriority() };
      case "email":
        return {
          message: message().trim() || "Automation triggered.",
          to: emailTo().trim(),
        };
      default:
        return { message: message().trim() || "Automation triggered." };
    }
  };

  const saveRule = async () => {
    if (!ruleName().trim()) {
      toast.warning("Rule name is required.");
      return;
    }
    if (actionType() === "email" && !emailTo().trim()) {
      toast.warning("Email action needs at least one recipient.");
      return;
    }
    setSaving(true);
    const res = await createAutomationRule({
      workspace_id: workspaceId() ?? undefined,
      rule_name: ruleName().trim(),
      trigger_event: triggerEvent(),
      action_type: actionType(),
      action_config: actionConfig(),
    });
    setSaving(false);
    if (!res.success) {
      toast.warning(res.message ?? "Could not create rule.");
      return;
    }
    setModalOpen(false);
    invalidateRules();
    toast.success("Rule created.");
  };

  const toggleActive = async (rule: AutomationRule) => {
    const res = await patchAutomationRule(rule.id, { is_active: !rule.is_active });
    if (!res.success) {
      toast.warning(res.message ?? "Could not update rule.");
      return;
    }
    invalidateRules();
  };

  const confirmDelete = async () => {
    const rule = deleteTarget();
    if (!rule) return;
    setDeleting(true);
    const res = await deleteAutomationRule(rule.id);
    setDeleting(false);
    if (!res.success) {
      toast.warning(res.message ?? "Could not delete rule.");
      return;
    }
    setDeleteTarget(null);
    invalidateRules();
    toast.success("Rule deleted.");
  };

  return (
    <OperationsLayout>
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <OperationsWorkspaceSelector allowAll />
        <Show when={canWrite()}>
          <Button type="button" variant="primary" onClick={openNew}>
            + Rule
          </Button>
        </Show>
      </div>

      <p class="mb-3 text-sm text-text-secondary">
        <strong class="font-medium text-text-primary">Lite rules</strong> only (notify, log, email, set work-item
        status/priority) — not a workflow canvas and not Make/GHL parity. Includes lead, quotation, and official
        receipt creates. Overdue-invoice triggers need a scheduler and are not available yet. Multi-step CRM recipes:{" "}
        <A href="/app/crm/workflows" class="font-medium text-brand-600 hover:underline">
          CRM → Workflows
        </A>
        . BYO Make/Zapier/n8n Cloud:{" "}
        <A href="/app/user-management/outbound-webhook" class="font-medium text-brand-600 hover:underline">
          Outbound webhooks
        </A>
        . Notify/log runs appear in{" "}
        <A
          href="/app/activity-logs?action_code=operations.automation.notify"
          class="font-medium text-brand-600 hover:underline"
        >
          Activity Log
        </A>
        .
      </p>

      <Show when={rules.isError}>
        <p class="mb-3 text-sm text-danger">
          {(rules.error as Error)?.message ?? "Failed to load automation rules."}
        </p>
      </Show>

      <SpreadsheetGrid
        columns={[
          { key: "rule_name", header: "Rule", clickable: true },
          { key: "trigger_event", header: "Trigger" },
          { key: "action_type", header: "Action" },
          {
            key: "is_active",
            header: "Active",
            render: (r) => (r.is_active ? "Yes" : "No"),
          },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <Show when={canWrite()}>
                <div class="flex gap-2">
                  <Button type="button" size="sm" variant="ghost" onClick={() => void toggleActive(r)}>
                    {r.is_active ? "Disable" : "Enable"}
                  </Button>
                  <Button type="button" size="sm" variant="danger" onClick={() => setDeleteTarget(r)}>
                    Delete
                  </Button>
                </div>
              </Show>
            ),
          },
        ]}
        rows={rules.data?.rows ?? []}
        loading={rules.isFetching && !rules.data}
        selectedId={null}
        onSelect={() => {}}
        onEdit={() => {}}
        onNew={openNew}
        showNew={canWrite()}
        codeKey="rule_name"
        nameKey="rule_name"
        page={page()}
        pageSize={pageSize()}
        onPageSizeChange={setPageSize}
        total={rules.data?.total ?? 0}
        onPageChange={setPage}
      />

      <EntityModal
        open={modalOpen()}
        title="New automation rule"
        onClose={() => setModalOpen(false)}
        onSave={() => void saveRule()}
        saving={saving()}
      >
        <Field label="Rule name">
          <input class={inputClass} value={ruleName()} onInput={(e) => setRuleName(e.currentTarget.value)} />
        </Field>
        <ChoiceGroup
          label="Trigger event"
          value={triggerEvent()}
          options={TRIGGER_OPTIONS}
          onChange={setTriggerEvent}
        />
        <ChoiceGroup label="Action type" value={actionType()} options={ACTION_OPTIONS} onChange={setActionType} />
        <Show when={actionType() === "notify" || actionType() === "log" || actionType() === "email"}>
          <Field label="Message">
            <input class={inputClass} value={message()} onInput={(e) => setMessage(e.currentTarget.value)} />
          </Field>
        </Show>
        <Show when={actionType() === "email"}>
          <Field label="To emails (comma-separated)">
            <input
              class={inputClass}
              placeholder="owner@example.com"
              value={emailTo()}
              onInput={(e) => setEmailTo(e.currentTarget.value)}
            />
          </Field>
        </Show>
        <Show when={actionType() === "set_status"}>
          <ChoiceGroup label="Status" value={setStatus()} options={STATUS_OPTIONS} onChange={setSetStatus} />
        </Show>
        <Show when={actionType() === "set_priority"}>
          <ChoiceGroup label="Priority" value={setPriority()} options={PRIORITY_OPTIONS} onChange={setSetPriority} />
        </Show>
      </EntityModal>

      <EntityModal
        open={deleteTarget() != null}
        title="Delete rule?"
        onClose={() => setDeleteTarget(null)}
        onSave={() => void confirmDelete()}
        saving={deleting()}
        singleColumn
      >
        <p class="text-sm text-text-secondary">
          Delete rule “{deleteTarget()?.rule_name ?? ""}”? This cannot be undone.
        </p>
      </EntityModal>
    </OperationsLayout>
  );
}
