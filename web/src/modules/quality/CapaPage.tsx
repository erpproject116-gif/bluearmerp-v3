import { For, Show, createSignal } from "solid-js";
import { createQuery, useQueryClient } from "@tanstack/solid-query";
import { EntityModal, Field, SpreadsheetGrid, inputClass } from "../../shared/SpreadsheetGrid";
import { useToast } from "../../shared/toast";
import { apiFetch } from "../../shared/api";
import { useDocumentDraft } from "../../shared/useDocumentDraft";
import { DRAFT_ENTITY } from "../../shared/entityTypes";
import { Button } from "../../ui/Button";

type CapaRecord = {
  id: number;
  title: string;
  description?: string | null;
  status: string;
  due_date?: string | null;
  closed_at?: string | null;
};

const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "in_review", label: "In review" },
  { value: "closed", label: "Closed" },
] as const;

export default function CapaPage() {
  const [selectedId, setSelectedId] = createSignal<number | null>(null);
  const [modalOpen, setModalOpen] = createSignal(false);
  const [editingId, setEditingId] = createSignal<number | null>(null);
  const [title, setTitle] = createSignal("");
  const [description, setDescription] = createSignal("");
  const [dueDate, setDueDate] = createSignal("");
  const [status, setStatus] = createSignal<string>("open");
  const [saving, setSaving] = createSignal(false);
  const toast = useToast();
  const client = useQueryClient();

  const list = createQuery(() => ({
    queryKey: ["capa-records"],
    queryFn: async () => {
      const res = await apiFetch<CapaRecord[]>("/api/v1/quality/capa");
      if (!res.success) throw new Error(res.message ?? "Failed to load CAPA");
      return { rows: res.data ?? [], total: res.data?.length ?? 0 };
    },
  }));

  const openNew = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setDueDate("");
    setStatus("open");
    setModalOpen(true);
  };

  const openEdit = () => {
    const id = selectedId();
    if (id == null) return;
    const row = (list.data?.rows ?? []).find((r) => r.id === id);
    if (!row) {
      toast.warning("Select a CAPA row first.");
      return;
    }
    setEditingId(row.id);
    setTitle(row.title ?? "");
    setDescription(row.description ?? "");
    setDueDate(row.due_date ?? "");
    setStatus(row.status || "open");
    setModalOpen(true);
  };

  const isEdit = () => editingId() != null;

  const draft = useDocumentDraft({
    entityType: DRAFT_ENTITY.qaCapa,
    draftKey: "new",
    getPayload: () => ({ title: title(), description: description(), due_date: dueDate(), status: status() }),
    onApply: (payload) => {
      setTitle(payload.title);
      setDescription(payload.description);
      setDueDate(payload.due_date);
      if (payload.status) setStatus(payload.status);
    },
    enabled: () => modalOpen() && !isEdit(),
    autoApply: () => modalOpen() && !isEdit(),
  });

  const save = async () => {
    if (!title().trim()) {
      toast.warning("Title is required.");
      return;
    }
    setSaving(true);
    const payload = {
      title: title().trim(),
      description: description().trim() || null,
      due_date: dueDate().trim() || null,
      status: status(),
    };
    const editId = editingId();
    const res =
      editId == null
        ? await apiFetch<CapaRecord>("/api/v1/quality/capa", {
            method: "POST",
            body: JSON.stringify({ ...payload, status: "open" }),
          })
        : await apiFetch<CapaRecord>(`/api/v1/quality/capa/${editId}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          });
    setSaving(false);
    if (!res.success) {
      toast.warning(res.message ?? (editId == null ? "Failed to create CAPA." : "Failed to save CAPA."));
      return;
    }
    toast.success(editId == null ? "CAPA record created." : "CAPA record saved.");
    if (editId == null) await draft.clearOnSave();
    setModalOpen(false);
    void client.invalidateQueries({ queryKey: ["capa-records"] });
  };

  return (
    <div class="space-y-4">
      <section class="rounded-xl border border-stroke bg-white p-4 shadow-sm">
        <h2 class="text-lg font-semibold text-text-primary">CAPA — corrective actions</h2>
        <p class="mt-1 text-sm text-text-secondary">
          Track corrective actions from open through review to closed.
        </p>
      </section>
      <SpreadsheetGrid<CapaRecord>
        columns={[
          { key: "title", header: "Title", clickable: true },
          { key: "due_date", header: "Due date" },
          {
            key: "status",
            header: "Status",
            render: (r) => <span class="capitalize">{(r.status ?? "").replace(/_/g, " ")}</span>,
          },
        ]}
        rows={list.data?.rows ?? []}
        loading={list.isFetching}
        selectedId={selectedId()}
        onSelect={setSelectedId}
        onNew={openNew}
        onEdit={openEdit}
        codeKey="title"
        nameKey="title"
        total={list.data?.total ?? 0}
        search=""
        onSearchChange={() => {}}
        onRefresh={() => void client.invalidateQueries({ queryKey: ["capa-records"] })}
      />
      <EntityModal
        open={modalOpen()}
        title={isEdit() ? "Edit CAPA" : "New CAPA"}
        onClose={() => setModalOpen(false)}
        onSave={() => void save()}
        saving={saving()}
        singleColumn
      >
        <Show when={!isEdit()}>
          <draft.DraftBanner />
        </Show>
        <Field label="Title *">
          <input class={inputClass} value={title()} onInput={(e) => setTitle(e.currentTarget.value)} />
        </Field>
        <Field label="Description">
          <textarea
            class={inputClass}
            rows={3}
            value={description()}
            onInput={(e) => setDescription(e.currentTarget.value)}
          />
        </Field>
        <Field label="Due date">
          <input class={inputClass} type="date" value={dueDate()} onInput={(e) => setDueDate(e.currentTarget.value)} />
        </Field>
        <Show when={isEdit()}>
          <Field label="Status">
            <div class="flex flex-wrap gap-2" role="group" aria-label="CAPA status">
              <For each={[...STATUS_OPTIONS]}>
                {(opt) => (
                  <Button
                    type="button"
                    size="sm"
                    variant={status() === opt.value ? "primary" : "secondary"}
                    onClick={() => setStatus(opt.value)}
                  >
                    {opt.label}
                  </Button>
                )}
              </For>
            </div>
          </Field>
        </Show>
      </EntityModal>
    </div>
  );
}
