import { createQuery, useQueryClient } from "@tanstack/solid-query";
import { apiFetch } from "./api";

/** Stage keys are tenant-defined; seeded defaults include the former fixed set. */
export type LeadStatus = string;
export type OpportunityStage = string;

export type Lead = {
  id: number;
  lead_name: string;
  company_name?: string;
  email?: string;
  phone?: string;
  source: string;
  status: LeadStatus;
  partner_id?: number | null;
  pic_user_id?: number | null;
  pic_name: string;
  notes?: string | null;
};

export type Opportunity = {
  id: number;
  lead_id?: number | null;
  lead_name?: string;
  partner_id?: number | null;
  partner_name?: string;
  title: string;
  stage: OpportunityStage;
  expected_value?: number | null;
  expected_close_date?: string | null;
  probability?: number | null;
  quotation_id?: number | null;
  pic_user_id?: number | null;
  pic_name: string;
  notes?: string | null;
};

export type PipelineStage = {
  id: number;
  entity_kind: "lead" | "opportunity";
  stage_key: string;
  label: string;
  sort_order: number;
  is_system: boolean;
  is_active: boolean;
  is_won: boolean;
  is_lost: boolean;
};

/** Interim fixed source codes stored in crm_leads.source (varchar). */
export const LEAD_SOURCE_OPTIONS = [
  { value: "manual", label: "Manual" },
  { value: "referral", label: "Referral" },
  { value: "walk_in", label: "Walk-in" },
  { value: "web", label: "Web" },
  { value: "facebook", label: "Facebook" },
] as const;

export type LeadListParams = { page: number; pageSize: number; q?: string; status?: string; source?: string };
export type OpportunityListParams = { page: number; pageSize: number; q?: string; stage?: string };

export function useLeads(params: () => LeadListParams) {
  return createQuery(() => {
    const p = params();
    const qs = new URLSearchParams({ page: String(p.page), pageSize: String(p.pageSize) });
    if (p.q) qs.set("q", p.q);
    if (p.status) qs.set("status", p.status);
    if (p.source) qs.set("source", p.source);
    return {
      queryKey: ["crm-leads", p],
      queryFn: async () => {
        const res = await apiFetch<Lead[]>(`/api/v1/crm/leads?${qs}`);
        if (!res.success) throw new Error(res.message ?? "Failed to load leads");
        return { rows: res.data ?? [], total: res.meta?.total ?? 0 };
      },
      staleTime: 15_000,
      placeholderData: (prev) => prev,
    };
  });
}

export function useOpportunities(params: () => OpportunityListParams) {
  return createQuery(() => {
    const p = params();
    const qs = new URLSearchParams({ page: String(p.page), pageSize: String(p.pageSize) });
    if (p.q) qs.set("q", p.q);
    if (p.stage) qs.set("stage", p.stage);
    return {
      queryKey: ["crm-opportunities", p],
      queryFn: async () => {
        const res = await apiFetch<Opportunity[]>(`/api/v1/crm/opportunities?${qs}`);
        if (!res.success) throw new Error(res.message ?? "Failed to load opportunities");
        return { rows: res.data ?? [], total: res.meta?.total ?? 0 };
      },
      staleTime: 15_000,
      placeholderData: (prev) => prev,
    };
  });
}

export async function createLead(body: Partial<Lead>) {
  return apiFetch<Lead>("/api/v1/crm/leads", { method: "POST", body: JSON.stringify(body) });
}

export async function patchLead(id: number, body: Partial<Lead>) {
  return apiFetch<Lead>(`/api/v1/crm/leads/${id}`, { method: "PATCH", body: JSON.stringify(body) });
}

export async function convertLeadToQuotation(id: number) {
  return apiFetch<{ redirect_to?: string; message?: string; quotation_id?: number }>(
    `/api/v1/crm/leads/${id}/convert-to-quotation`,
    { method: "POST" },
  );
}

export async function createOpportunity(body: Partial<Opportunity>) {
  return apiFetch<Opportunity>("/api/v1/crm/opportunities", { method: "POST", body: JSON.stringify(body) });
}

export async function patchOpportunity(id: number, body: Partial<Opportunity>) {
  return apiFetch<Opportunity>(`/api/v1/crm/opportunities/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function useInvalidateLeads() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: ["crm-leads"] });
}

export function useInvalidateOpportunities() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: ["crm-opportunities"] });
}

export function usePipelineStages(params: () => { entity_kind?: "lead" | "opportunity"; include_inactive?: boolean }) {
  return createQuery(() => {
    const p = params();
    const qs = new URLSearchParams();
    if (p.entity_kind) qs.set("entity_kind", p.entity_kind);
    if (p.include_inactive) qs.set("include_inactive", "1");
    return {
      queryKey: ["crm-pipeline-stages", p],
      queryFn: async () => {
        const res = await apiFetch<PipelineStage[]>(`/api/v1/crm/pipeline-stages?${qs}`);
        if (!res.success) throw new Error(res.message ?? "Failed to load stages");
        return res.data ?? [];
      },
      staleTime: 30_000,
    };
  });
}

export async function createPipelineStage(body: Partial<PipelineStage> & { entity_kind: string; stage_key: string; label: string }) {
  return apiFetch<PipelineStage>("/api/v1/crm/pipeline-stages", { method: "POST", body: JSON.stringify(body) });
}

export async function patchPipelineStage(id: number, body: Partial<PipelineStage>) {
  return apiFetch<PipelineStage>(`/api/v1/crm/pipeline-stages/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function useInvalidatePipelineStages() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: ["crm-pipeline-stages"] });
}
