import { useSearchParams } from "@solidjs/router";
import { createEffect, createMemo, createResource, createSignal, For, Show } from "solid-js";
import { apiFetch } from "../../shared/api";
import { elevatedTenantAdmin, useAuth } from "../../shared/auth-context";
import { Field, inputClass, SpreadsheetGrid } from "../../shared/SpreadsheetGrid";
import { useToast } from "../../shared/toast";
import { DemoFillButton } from "./DemoFillButton";
import { buildPortalInviteDemoFill } from "./hrDemoFill";
import { HrLayout } from "./HrLayout";
import { HrBadge, HrPageHead } from "./HrUi";

type Client = { id: number; name: string };
type Access = {
  id: number;
  client_id: number;
  client_name: string;
  email: string;
  display_name: string;
  is_active: boolean;
  login_url: string;
};
type InviteResult = {
  id: number;
  login_url: string;
  absolute_url?: string;
  email_attempted?: boolean;
  mail_configured?: boolean;
};

export default function PortalAccessPage() {
  const auth = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const [clientId, setClientId] = createSignal("");
  const [email, setEmail] = createSignal("");
  const [name, setName] = createSignal("");
  const [selected, setSelected] = createSignal<number | null>(null);
  const [search, setSearch] = createSignal("");
  const [activeFilter, setActiveFilter] = createSignal<"" | "active" | "inactive">("");
  const [modalOpen, setModalOpen] = createSignal(false);
  const [previewBusy, setPreviewBusy] = createSignal(false);
  const [lastLink, setLastLink] = createSignal("");
  const [clients] = createResource(async () => (await apiFetch<Client[]>("/api/v1/hr/clients")).data ?? []);
  const [rows, { refetch }] = createResource(async () => (await apiFetch<Access[]>("/api/v1/hr/portal-access")).data ?? []);

  const canPreview = () => elevatedTenantAdmin(auth.me);

  createEffect(() => {
    const fromQuery = typeof params.clientId === "string" ? params.clientId : "";
    if (fromQuery && !clientId()) {
      setClientId(fromQuery);
      setModalOpen(true);
    }
  });

  const filtered = createMemo(() => {
    const q = search().trim().toLowerCase();
    const af = activeFilter();
    return (rows() ?? []).filter((row) => {
      if (af === "active" && !row.is_active) return false;
      if (af === "inactive" && row.is_active) return false;
      if (!q) return true;
      return (
        row.client_name.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        (row.display_name || "").toLowerCase().includes(q)
      );
    });
  });

  const reportInviteResult = (data: InviteResult | undefined, fallback: string) => {
    const link = data?.absolute_url || data?.login_url || "";
    setLastLink(link);
    if (data?.email_attempted) {
      toast.success("Invite emailed. You can also copy the link below.");
      return;
    }
    if (data?.mail_configured === false || !data?.email_attempted) {
      toast.success(fallback + " Copy the sign-in link — email was not sent (mail not configured).");
      return;
    }
    toast.success(fallback);
  };

  const copyLink = async (url: string) => {
    if (!url) return toast.warning("No link to copy.");
    try {
      await navigator.clipboard.writeText(
        url.startsWith("http") ? url : `${window.location.origin}${url}`,
      );
      toast.success("Link copied.");
    } catch {
      toast.warning("Could not copy. Select the link manually.");
    }
  };

  const openPortalPreview = async (forClientId: number) => {
    if (!forClientId || previewBusy()) return;
    setPreviewBusy(true);
    try {
      const res = await apiFetch<{ login_url: string }>(`/api/v1/hr/clients/${forClientId}/portal-preview`, {
        method: "POST",
        body: "{}",
      });
      if (!res.success || !res.data?.login_url) {
        toast.warning(res.message ?? "Could not open portal preview.");
        return;
      }
      window.open(res.data.login_url, "_blank", "noopener,noreferrer");
      void refetch();
    } finally {
      setPreviewBusy(false);
    }
  };

  const save = async () => {
    if (!clientId() || !email().trim()) return toast.warning("Choose a client and enter an email.");
    const res = await apiFetch<InviteResult>(`/api/v1/hr/clients/${clientId()}/portal-users`, {
      method: "POST",
      body: JSON.stringify({ email: email().trim(), display_name: name().trim() }),
    });
    if (!res.success) return toast.warning(res.message ?? "Could not save portal access.");
    reportInviteResult(res.data, "Portal access saved.");
    setEmail("");
    setName("");
    setModalOpen(false);
    void refetch();
  };

  const resend = async (row: Access) => {
    const res = await apiFetch<InviteResult>(`/api/v1/hr/portal-users/${row.id}/resend-invite`, {
      method: "POST",
      body: "{}",
    });
    if (!res.success) return toast.warning(res.message ?? "Could not resend invite.");
    reportInviteResult(res.data, "Invite refreshed.");
    void refetch();
  };

  const revoke = async (row: Access) => {
    if (!window.confirm(`Revoke portal access for ${row.email}?`)) return;
    const res = await apiFetch(`/api/v1/hr/portal-users/${row.id}/revoke`, {
      method: "POST",
      body: "{}",
    });
    if (!res.success) return toast.warning(res.message ?? "Could not revoke.");
    toast.success("Portal access revoked.");
    void refetch();
  };

  return (
    <HrLayout>
      <HrPageHead
        title={<>Portal access</>}
        subtitle="HR invites client reps here. Links open the customer portal only — not HR pages or pay."
        actions={
          <div class="flex flex-wrap gap-2">
            <Show when={canPreview()}>
              <button
                type="button"
                class="hr-btn"
                disabled={previewBusy()}
                onClick={() => {
                  const row = (rows() ?? []).find((r) => r.id === selected());
                  if (row?.client_id) {
                    void openPortalPreview(row.client_id);
                    return;
                  }
                  const first = clients()?.[0];
                  if (first?.id) {
                    void openPortalPreview(first.id);
                    return;
                  }
                  toast.warning("Add a client first, or select a portal user row.");
                }}
              >
                {previewBusy() ? "Opening…" : "Preview portal"}
              </button>
            </Show>
            <button type="button" class="hr-btn hr-btn-primary" onClick={() => setModalOpen(true)}>
              + Invite client user
            </button>
          </div>
        }
      />

      <Show when={lastLink()}>
        <div class="mb-3 rounded-lg border border-dashed border-stroke bg-panel px-3 py-2 text-sm">
          <span class="hr-muted">Last sign-in link: </span>
          <a class="text-brand-700 break-all" href={lastLink()}>
            {lastLink()}
          </a>
          <button type="button" class="hr-btn hr-btn-sm ml-2" onClick={() => void copyLink(lastLink())}>
            Copy
          </button>
        </div>
      </Show>

      <SpreadsheetGrid
        columns={[
          { key: "client_name", header: "Client" },
          { key: "display_name", header: "Name" },
          { key: "email", header: "Email" },
          {
            key: "role",
            header: "Role",
            sortable: false,
            render: () => <span class="hr-muted">Client Rep</span>,
            exportValue: () => "Client Rep",
          },
          {
            key: "is_active",
            header: "Status",
            render: (row) => (
              <HrBadge tone={row.is_active ? "success" : "neutral"}>{row.is_active ? "Active" : "Inactive"}</HrBadge>
            ),
            exportValue: (row) => (row.is_active ? "Active" : "Inactive"),
          },
          {
            key: "login_url",
            header: "Sign-in",
            render: (row) => (
              <Show when={row.login_url} fallback={<span class="hr-muted">No link</span>}>
                <a class="text-brand-700" href={row.login_url}>
                  Open portal
                </a>
              </Show>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            sortable: false,
            hideable: false,
            render: (row) => (
              <details class="hr-menu hr-rowmenu">
                <summary class="hr-rowmenu-btn" aria-label="Row actions">
                  ⋯
                </summary>
                <div>
                  <Show when={canPreview()}>
                    <button
                      type="button"
                      class="menu-item"
                      disabled={previewBusy()}
                      onClick={() => void openPortalPreview(row.client_id)}
                    >
                      Preview portal
                    </button>
                  </Show>
                  <Show when={row.login_url}>
                    <a class="menu-item" href={row.login_url}>
                      Open portal
                    </a>
                    <button type="button" class="menu-item" onClick={() => void copyLink(row.login_url)}>
                      Copy link
                    </button>
                  </Show>
                  <button type="button" class="menu-item" onClick={() => void resend(row)}>
                    Resend invite
                  </button>
                  <Show when={row.is_active}>
                    <button type="button" class="menu-item" onClick={() => void revoke(row)}>
                      Revoke
                    </button>
                  </Show>
                </div>
              </details>
            ),
          },
        ]}
        rows={filtered()}
        loading={rows.loading}
        selectedId={selected()}
        onSelect={setSelected}
        onEdit={(row) => setSelected(row.id)}
        onNew={() => setModalOpen(true)}
        showNew={false}
        hideExport
        codeKey="email"
        nameKey="client_name"
        search={search()}
        onSearchChange={setSearch}
        searchPlaceholder="Search client, name, email…"
        toolbarExtra={
          <div class="hr-seg" role="group" aria-label="Status filter">
            <button type="button" classList={{ on: activeFilter() === "" }} onClick={() => setActiveFilter("")}>
              All
            </button>
            <button type="button" classList={{ on: activeFilter() === "active" }} onClick={() => setActiveFilter("active")}>
              Active
            </button>
            <button
              type="button"
              classList={{ on: activeFilter() === "inactive" }}
              onClick={() => setActiveFilter("inactive")}
            >
              Inactive
            </button>
          </div>
        }
      />

      <Show when={modalOpen()}>
        <div
          class="fixed inset-0 z-[60] flex items-end justify-center overflow-hidden bg-black/30 p-0 sm:items-center sm:overflow-y-auto sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Invite client user"
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === "Escape") setModalOpen(false);
          }}
        >
          <div class="flex h-[min(100dvh,100svh)] max-h-[min(100dvh,100svh)] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-stroke bg-surface shadow-lg sm:my-4 sm:h-auto sm:max-h-[min(100dvh,100svh)] sm:rounded-2xl">
            <div class="flex shrink-0 items-center justify-between gap-2 border-b border-stroke px-4 py-3">
              <h2 class="text-sm font-semibold">Invite client user</h2>
              <div class="flex items-center gap-2">
                <DemoFillButton
                  onFill={() => {
                    const packed = buildPortalInviteDemoFill();
                    setEmail(packed.email);
                    setName(packed.displayName);
                    if (!clientId() && (clients() ?? [])[0]) setClientId(String((clients() ?? [])[0]!.id));
                  }}
                />
                <button type="button" class="hr-btn hr-btn-sm" aria-label="Close" onClick={() => setModalOpen(false)}>
                  ✕
                </button>
              </div>
            </div>
            <div class="grid gap-3">
              <Field label="Client">
                <select class={inputClass} value={clientId()} onChange={(e) => setClientId(e.currentTarget.value)}>
                  <option value="">Choose</option>
                  <For each={clients() ?? []}>{(client) => <option value={client.id}>{client.name}</option>}</For>
                </select>
              </Field>
              <Field label="Email">
                <input class={inputClass} value={email()} onInput={(e) => setEmail(e.currentTarget.value)} />
              </Field>
              <Field label="Name">
                <input class={inputClass} value={name()} onInput={(e) => setName(e.currentTarget.value)} />
              </Field>
              <div class="rounded-lg border border-dashed border-stroke bg-panel p-3 text-sm">
                <b>Invite email</b>
                <p class="hr-muted mt-1">
                  When Resend/SMTP is configured on the API, we email the magic link. Otherwise copy the link from the
                  success message.
                </p>
              </div>
            </div>
            <div class="flex shrink-0 flex-wrap justify-end gap-2 border-t border-stroke px-4 pt-4" style={{ "padding-bottom": "max(0.75rem, env(safe-area-inset-bottom))" }}>
              <button type="button" class="hr-btn" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <Show when={canPreview()}>
                <button
                  type="button"
                  class="hr-btn"
                  disabled={previewBusy() || !clientId()}
                  onClick={() => void openPortalPreview(Number(clientId()))}
                >
                  Preview portal
                </button>
              </Show>
              <button type="button" class="hr-btn hr-btn-primary" onClick={() => void save()}>
                Save &amp; invite
              </button>
            </div>
          </div>
        </div>
      </Show>
    </HrLayout>
  );
}
