import { createSignal, For, Show, createMemo } from "solid-js";
import { A, useNavigate, useSearchParams } from "@solidjs/router";
import { EntityModal, Field, SpreadsheetGrid, inputClass } from "../../shared/SpreadsheetGrid";
import {
  convertLeadToQuotation,
  createLead,
  LEAD_SOURCE_OPTIONS,
  patchLead,
  useInvalidateLeads,
  useLeads,
  usePipelineStages,
  type Lead,
  type LeadStatus,
} from "../../shared/useCrmLeads";
import { useListState } from "../../shared/useListState";
import { useToast } from "../../shared/toast";
import { useDocumentDraft } from "../../shared/useDocumentDraft";
import { DRAFT_ENTITY } from "../../shared/entityTypes";
import { CrmLayout } from "./CrmLayout";
import { SimpleGate } from "../../ui";
import { CrmLeadsBoardSimple } from "./simple/CrmLeadsBoardSimple";

export default function LeadsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { page, setPage, q, setQ, sort, order, toggleSort, pageSize, setPageSize } = useListState("updated_at");
  const [selectedId, setSelectedId] = createSignal<number | null>(null);
  const [modalOpen, setModalOpen] = createSignal(false);
  const [selected, setSelected] = createSignal<Lead | null>(null);
  const [leadName, setLeadName] = createSignal("");
  const [companyName, setCompanyName] = createSignal("");
  const [email, setEmail] = createSignal("");
  const [phone, setPhone] = createSignal("");
  const [status, setStatus] = createSignal<LeadStatus>("new");
  const [sourceChoice, setSourceChoice] = createSignal<string>("manual");
  const [sourceOther, setSourceOther] = createSignal("");
  const [notes, setNotes] = createSignal("");
  const [saving, setSaving] = createSignal(false);
  const toast = useToast();
  const invalidate = useInvalidateLeads();
  const stages = usePipelineStages(() => ({ entity_kind: "lead" }));
  const statusOptions = createMemo(() => stages.data ?? []);

  const knownSources = () => LEAD_SOURCE_OPTIONS.map((o) => o.value as string);

  const filterStatus = createMemo(() => {
    const raw = searchParams.status;
    const v = Array.isArray(raw) ? raw[0] : raw;
    const s = (v ?? "").trim();
    if (!s) return undefined;
    if (statusOptions().some((o) => o.stage_key === s)) return s;
    return s;
  });

  const filterSource = createMemo(() => {
    const raw = searchParams.source;
    const v = Array.isArray(raw) ? raw[0] : raw;
    const s = (v ?? "").trim();
    return s || undefined;
  });

  const resolvedSource = () => {
    if (sourceChoice() === "other") {
      const custom = sourceOther().trim().slice(0, 50);
      return custom || "manual";
    }
    return sourceChoice() || "manual";
  };

  const applySourceFromRow = (src: string) => {
    const s = (src || "manual").trim() || "manual";
    if (knownSources().includes(s)) {
      setSourceChoice(s);
      setSourceOther("");
    } else {
      setSourceChoice("other");
      setSourceOther(s);
    }
  };

  const list = useLeads(() => ({
    page: page(),
    pageSize: pageSize(),
    q: q() || undefined,
    status: filterStatus(),
    source: filterSource(),
  }));

  const openNew = () => {
    setSelected(null);
    setLeadName("");
    setCompanyName("");
    setEmail("");
    setPhone("");
    setStatus(statusOptions().find((s) => s.stage_key === "new")?.stage_key ?? statusOptions()[0]?.stage_key ?? "new");
    setSourceChoice("manual");
    setSourceOther("");
    setNotes("");
    setModalOpen(true);
  };

  const openEdit = (row: Lead) => {
    setSelected(row);
    setLeadName(row.lead_name);
    setCompanyName(row.company_name ?? "");
    setEmail(row.email ?? "");
    setPhone(row.phone ?? "");
    setStatus(row.status);
    applySourceFromRow(row.source);
    setNotes(row.notes ?? "");
    setModalOpen(true);
  };

  const draft = useDocumentDraft({
    entityType: DRAFT_ENTITY.crmLead,
    draftKey: () => (selected() ? `edit-${selected()!.id}` : "new"),
    getPayload: () => ({
      lead_name: leadName(),
      company_name: companyName(),
      email: email(),
      phone: phone(),
      status: status(),
      source: resolvedSource(),
      source_choice: sourceChoice(),
      source_other: sourceOther(),
      notes: notes(),
    }),
    onApply: (payload) => {
      setLeadName(payload.lead_name);
      setCompanyName(payload.company_name);
      setEmail(payload.email);
      setPhone(payload.phone);
      setStatus(payload.status);
      if (payload.source_choice) {
        setSourceChoice(payload.source_choice);
        setSourceOther(payload.source_other ?? "");
      } else if (payload.source) {
        applySourceFromRow(payload.source);
      }
      setNotes(payload.notes);
    },
    enabled: () => modalOpen(),
    autoApply: () => modalOpen() && !selected(),
  });

  const save = async () => {
    if (!leadName().trim()) {
      toast.warning("Lead name is required.");
      return;
    }
    setSaving(true);
    const body = {
      lead_name: leadName().trim(),
      company_name: companyName().trim() || undefined,
      email: email().trim() || undefined,
      phone: phone().trim() || undefined,
      status: status(),
      notes: notes().trim() || undefined,
      source: resolvedSource(),
    };
    const row = selected();
    const res = row ? await patchLead(row.id, body) : await createLead(body);
    setSaving(false);
    if (!res.success) {
      toast.warning(res.message ?? "Could not save lead.");
      return;
    }
    await draft.clearOnSave();
    setModalOpen(false);
    invalidate();
  };

  const convert = async (row: Lead) => {
    const res = await convertLeadToQuotation(row.id);
    if (!res.success) {
      toast.warning(res.message ?? "Convert failed.");
      return;
    }
    invalidate();
    toast.success(res.data?.message ?? "Lead converted.");
    const target = res.data?.redirect_to ?? "/app/quotation/quotations";
    navigate(target);
  };

  const fullView = (
    <>
      <div class="mb-3 flex flex-wrap items-center gap-3">
        <label class="flex items-center gap-2 text-sm text-text-secondary">
          Status
          <select // ui-rules-ignore
            class={inputClass + " w-auto"}
            value={filterStatus() ?? ""}
            onChange={(e) => {
              const v = e.currentTarget.value;
              setPage(1);
              setSearchParams({ status: v || undefined, source: filterSource() });
            }}
          >
            <option value="">All</option>
            <For each={statusOptions()}>{(s) => <option value={s.stage_key}>{s.label}</option>}</For>
          </select>
        </label>
        <label class="flex items-center gap-2 text-sm text-text-secondary">
          Source
          <select // ui-rules-ignore
            class={inputClass + " w-auto"}
            value={filterSource() ?? ""}
            onChange={(e) => {
              const v = e.currentTarget.value;
              setPage(1);
              setSearchParams({ status: filterStatus(), source: v || undefined });
            }}
          >
            <option value="">All</option>
            <For each={LEAD_SOURCE_OPTIONS}>{(o) => <option value={o.value}>{o.label}</option>}</For>
          </select>
        </label>
        <A href="/app/crm/leads/dashboard" class="text-sm font-medium text-brand-600 hover:underline">
          Leads dashboard
        </A>
        <A href="/app/crm/settings/alert-rules" class="text-sm font-medium text-brand-600 hover:underline">
          Pipeline settings
        </A>
      </div>
      <SpreadsheetGrid
        columns={[
          { key: "lead_name", header: "Lead", clickable: true },
          { key: "company_name", header: "Company" },
          { key: "email", header: "Email" },
          { key: "phone", header: "Phone" },
          { key: "source", header: "Source" },
          { key: "status", header: "Status" },
          { key: "pic_name", header: "PIC" },
          {
            key: "actions",
            header: "",
            sortable: false,
            render: (r) => (
              <button // ui-rules-ignore
                type="button"
                class="text-xs text-brand-600 hover:underline"
                onClick={(e) => {
                  e.stopPropagation();
                  void convert(r);
                }}
              >
                To quote
              </button>
            ),
          },
        ]}
        rows={list.data?.rows ?? []}
        loading={list.isFetching}
        selectedId={selectedId()}
        onSelect={setSelectedId}
        onEdit={openEdit}
        onNew={openNew}
        codeKey="lead_name"
        nameKey="company_name"
        sortKey={sort()}
        sortOrder={order()}
        onSort={toggleSort}
        page={page()}
        pageSize={pageSize()} onPageSizeChange={setPageSize}
        total={list.data?.total ?? 0}
        onPageChange={setPage}
        search={q()}
        onSearchChange={setQ}
        searchPlaceholder="Search leads…"
      />
    </>
  );

  return (
    <CrmLayout>
      <SimpleGate
        fallback={fullView}
      >
        <CrmLeadsBoardSimple onAddLead={openNew} onOpenLead={openEdit} />
      </SimpleGate>

      <EntityModal
        open={modalOpen()}
        title={selected() ? "Edit lead" : "New lead"}
        saving={saving()}
        onClose={() => setModalOpen(false)}
        onSave={() => void save()}
      >
        <draft.DraftBanner />
        <Field label="Lead name">
          <input class={inputClass} value={leadName()} onInput={(e) => setLeadName(e.currentTarget.value)} />
        </Field>
        <Field label="Company">
          <input class={inputClass} value={companyName()} onInput={(e) => setCompanyName(e.currentTarget.value)} />
        </Field>
        <Field label="Email">
          <input class={inputClass} value={email()} onInput={(e) => setEmail(e.currentTarget.value)} />
        </Field>
        <Field label="Phone">
          <input class={inputClass} value={phone()} onInput={(e) => setPhone(e.currentTarget.value)} />
        </Field>
        <Field label="Status">
          <select // ui-rules-ignore
            class={inputClass}
            value={status()}
            onChange={(e) => setStatus(e.currentTarget.value as LeadStatus)}
          >
            <For each={statusOptions()}>{(s) => <option value={s.stage_key}>{s.label}</option>}</For>
          </select>
        </Field>
        <Field label="Source">
          <select // ui-rules-ignore
            class={inputClass}
            value={sourceChoice()}
            onChange={(e) => setSourceChoice(e.currentTarget.value)}
          >
            <For each={LEAD_SOURCE_OPTIONS}>{(o) => <option value={o.value}>{o.label}</option>}</For>
            <option value="other">Other</option>
          </select>
        </Field>
        <Show when={sourceChoice() === "other"}>
          <Field label="Other source">
            <input
              class={inputClass}
              maxlength={50}
              value={sourceOther()}
              onInput={(e) => setSourceOther(e.currentTarget.value)}
              placeholder="e.g. trade show"
            />
          </Field>
        </Show>
        <Field label="Notes">
          <textarea class={inputClass} rows={3} value={notes()} onInput={(e) => setNotes(e.currentTarget.value)} />
        </Field>
        <Show when={selected()}>
          <p class="text-xs text-text-secondary">Use “To quote” on the grid to generate a draft quotation from this lead.</p>
        </Show>
      </EntityModal>
    </CrmLayout>
  );
}
