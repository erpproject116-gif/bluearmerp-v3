import { createSignal, For, Show } from "solid-js";
import { apiFetch } from "../../../shared/api";
import { Modal } from "../../../shared/Modal";
import { useToast } from "../../../shared/toast";
import { AlertBanner } from "../../../shared/AlertBanner";
import { Button } from "../../../ui/Button";
import { extractBillDocumentPages, type BillOcrProgress } from "./billDocumentOcr";

export type BillImportHeader = {
  vendor_name?: string;
  vendor_tin?: string;
  vendor_invoice_no?: string;
  invoice_date?: string;
  due_date?: string;
  notes?: string;
};

export type BillImportLine = {
  page: number;
  line_no: number;
  item_code: string;
  item_name?: string;
  description: string;
  remarks?: string;
  qty: string;
  unit: string;
  unit_price?: string;
  confidence: number;
  item_id?: number | null;
  unit_id?: number | null;
  unit_code?: string | null;
  match_score?: number;
  include: boolean;
};

export type BillImportWithholdingLine = {
  tax_code_id?: number | null;
  atc_code?: string;
  code?: string;
  rate_pct?: number;
  base_amount: number;
  matched?: boolean;
  include?: boolean;
};

export type BillImportApplyPayload = {
  header: BillImportHeader;
  partner_id?: number | null;
  partner_name?: string;
  lines: BillImportLine[];
  withholding_lines?: BillImportWithholdingLine[];
  needs_qty_review: boolean;
};

type PartnerCandidate = {
  id: number;
  partner_code: string;
  company_name: string;
  tin?: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  onApply: (payload: BillImportApplyPayload) => void;
};

export function BillImportModal(props: Props) {
  const toast = useToast();
  const [busy, setBusy] = createSignal(false);
  const [progress, setProgress] = createSignal<BillOcrProgress | null>(null);
  const [error, setError] = createSignal<string | null>(null);
  const [header, setHeader] = createSignal<BillImportHeader>({});
  const [lines, setLines] = createSignal<BillImportLine[]>([]);
  const [candidates, setCandidates] = createSignal<PartnerCandidate[]>([]);
  const [partnerId, setPartnerId] = createSignal<number | null>(null);
  const [partnerName, setPartnerName] = createSignal("");
  const [whtLines, setWhtLines] = createSignal<BillImportWithholdingLine[]>([]);
  let fileInputRef: HTMLInputElement | undefined;

  const unmatchedCount = () => lines().filter((l) => l.include && !l.item_id).length;
  const includedCount = () => lines().filter((l) => l.include).length;
  const includedWht = () => whtLines().filter((w) => w.include !== false && w.tax_code_id && w.base_amount > 0);

  const reset = () => {
    setBusy(false);
    setProgress(null);
    setError(null);
    setHeader({});
    setLines([]);
    setCandidates([]);
    setPartnerId(null);
    setPartnerName("");
    setWhtLines([]);
  };

  const close = () => {
    reset();
    props.onClose();
  };

  const runImport = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    setError(null);
    setLines([]);
    setProgress({ phase: "ocr", page: 0, totalPages: 0, message: "Reading document…" });
    try {
      const pages = await extractBillDocumentPages(Array.from(files), setProgress);
      const parseRes = await apiFetch<{
        blocked?: boolean;
        blocked_reason?: string;
        header?: BillImportHeader;
        lines?: Omit<BillImportLine, "include">[];
        partner_candidates?: PartnerCandidate[];
        withholding_lines?: BillImportWithholdingLine[];
      }>("/api/v1/purchases/bill-import/parse", {
        method: "POST",
        body: JSON.stringify({
          pages: pages.map((p) => ({
            page: p.page,
            text: p.text,
            width: p.width,
            height: p.height,
          })),
        }),
      });
      if (!parseRes.success) {
        throw new Error(parseRes.message ?? "Could not read this bill.");
      }
      if (parseRes.data?.blocked) {
        setError(parseRes.data.blocked_reason ?? "This document cannot be imported as a bill.");
        setBusy(false);
        setProgress(null);
        return;
      }
      const hdr = parseRes.data?.header ?? {};
      setHeader(hdr);
      const cands = parseRes.data?.partner_candidates ?? [];
      setCandidates(cands);
      let matchedPartnerId: number | null = null;
      if (cands.length === 1) {
        matchedPartnerId = cands[0].id;
        setPartnerId(cands[0].id);
        setPartnerName(cands[0].company_name);
      } else if (hdr.vendor_name) {
        setPartnerName(hdr.vendor_name);
      }

      setWhtLines(
        (parseRes.data?.withholding_lines ?? []).map((w) => ({
          ...w,
          include: Boolean(w.tax_code_id && w.base_amount > 0),
        })),
      );

      const parsedLines = (parseRes.data?.lines ?? []).map((ln) => ({
        ...ln,
        include: true,
        item_id: null as number | null,
      }));

      const matchRes = await apiFetch<{ lines: BillImportLine[] }>("/api/v1/purchases/bill-import/match-items", {
        method: "POST",
        body: JSON.stringify({
          partner_id: matchedPartnerId,
          lines: parsedLines.map((ln) => ({
            page: ln.page,
            line_no: ln.line_no,
            item_code: ln.item_code,
            item_name: ln.item_name,
            description: ln.description,
            remarks: ln.remarks,
            qty: ln.qty,
            unit: ln.unit,
            unit_price: ln.unit_price,
            confidence: ln.confidence,
          })),
        }),
      });
      if (!matchRes.success || !matchRes.data?.lines) {
        setLines(parsedLines);
      } else {
        setLines(
          matchRes.data.lines.map((ln) => ({
            ...ln,
            include: true,
            item_id: ln.item_id ?? null,
          })),
        );
      }
      toast.success("Bill scanned — review lines before applying.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Bill import failed.");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const apply = () => {
    const included = lines().filter((l) => l.include);
    if (!included.length && !header().vendor_invoice_no && !partnerName()) {
      setError("Nothing to apply. Scan a bill first.");
      return;
    }
    props.onApply({
      header: header(),
      partner_id: partnerId(),
      partner_name: partnerName() || header().vendor_name || "",
      lines: included,
      withholding_lines: includedWht(),
      needs_qty_review: included.some((l) => !l.qty || Number(l.qty) <= 0 || !l.item_id),
    });
    close();
  };

  return (
    <Modal open={props.open} title="Import bill from scan" onClose={close} wide stacked>
      <div class="space-y-4">
        <p class="text-sm text-text-secondary">
          Upload a photo or PDF of the supplier invoice. Review the lines, then apply into this Purchases form. Nothing
          is saved until you click Save.
        </p>

        <Show when={error()}>
          <AlertBanner kind="error" title="Could not import">
            {error()}
          </AlertBanner>
        </Show>

        <Show when={progress()}>
          <p class="text-sm text-text-secondary">{progress()!.message}</p>
        </Show>

        <div class="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/jpg,image/webp,image/gif"
            class="sr-only"
            onChange={(e) => {
              void runImport(e.currentTarget.files);
              e.currentTarget.value = "";
            }}
          />
          <Button
            variant="secondary"
            icon="act-import"
            loading={busy()}
            disabled={busy()}
            onClick={() => fileInputRef?.click()}
          >
            Choose PDF or photo
          </Button>
          <Show when={includedCount() > 0}>
            <span class="text-sm text-text-secondary">
              {includedCount()} line(s)
              <Show when={unmatchedCount() > 0}>
                {" "}
                · <span class="text-warning">{unmatchedCount()} unmatched — register or pick items before save</span>
              </Show>
            </span>
          </Show>
        </div>

        <Show when={Object.keys(header()).length > 0}>
          <div class="rounded-lg border border-stroke bg-surface p-3 text-sm">
            <p class="font-medium text-text-primary">Detected header</p>
            <dl class="mt-2 grid gap-1 sm:grid-cols-2">
              <div>
                <dt class="text-text-secondary">Vendor</dt>
                <dd>{header().vendor_name || "—"}</dd>
              </div>
              <div>
                <dt class="text-text-secondary">Vendor invoice no.</dt>
                <dd>{header().vendor_invoice_no || "—"}</dd>
              </div>
              <div>
                <dt class="text-text-secondary">Invoice date</dt>
                <dd>{header().invoice_date || "—"}</dd>
              </div>
              <div>
                <dt class="text-text-secondary">Due date</dt>
                <dd>{header().due_date || "—"}</dd>
              </div>
              <div>
                <dt class="text-text-secondary">TIN</dt>
                <dd>{header().vendor_tin || "—"}</dd>
              </div>
            </dl>
            <Show when={candidates().length > 0}>
              <div class="mt-3">
                <p class="text-text-secondary">Matched vendors</p>
                <div class="mt-1 flex flex-wrap gap-2">
                  <For each={candidates()}>
                    {(c) => (
                      <Button
                        size="sm"
                        variant={partnerId() === c.id ? "primary" : "secondary"}
                        onClick={() => {
                          setPartnerId(c.id);
                          setPartnerName(c.company_name);
                        }}
                      >
                        {c.company_name}
                      </Button>
                    )}
                  </For>
                </div>
              </div>
            </Show>
          </div>
        </Show>

        <Show when={whtLines().length > 0}>
          <div class="rounded-lg border border-stroke p-3 text-sm">
            <p class="font-medium text-text-primary">Withholding (2307)</p>
            <p class="mt-1 text-text-secondary">
              Review before apply. Certificates are still created later from Finance → 2307 after you save and pay.
            </p>
            <ul class="mt-2 space-y-2">
              <For each={whtLines()}>
                {(w, index) => (
                  <li class="flex flex-wrap items-start gap-3 rounded-md border border-stroke px-3 py-2">
                    <label class="flex items-center gap-2 pt-0.5">
                      <input
                        type="checkbox"
                        checked={w.include !== false}
                        disabled={!w.tax_code_id || !(w.base_amount > 0)}
                        onChange={(e) => {
                          const next = [...whtLines()];
                          next[index()] = { ...w, include: e.currentTarget.checked };
                          setWhtLines(next);
                        }}
                      />
                      <span class="sr-only">Include withholding line</span>
                    </label>
                    <div class="min-w-0 flex-1">
                      <div class="font-medium text-text-primary">
                        {w.atc_code || w.code || "EWT"} · {w.rate_pct ?? "?"}%</div>
                      <p class="text-text-secondary">Base {w.base_amount || "—"}</p>
                      <Show when={!w.matched || !w.tax_code_id}>
                        <p class="text-warning">Unmatched ATC — pick a withholding code on the Purchases form</p>
                      </Show>
                    </div>
                  </li>
                )}
              </For>
            </ul>
          </div>
        </Show>

        <Show when={lines().length > 0}>
          <ul class="max-h-72 space-y-2 overflow-auto rounded-lg border border-stroke p-2">
            <For each={lines()}>
              {(ln, index) => (
                <li class="flex flex-wrap items-start gap-3 rounded-md border border-stroke px-3 py-2 text-sm">
                  <label class="flex items-center gap-2 pt-0.5">
                    <input
                      type="checkbox"
                      checked={ln.include}
                      onChange={(e) => {
                        const next = [...lines()];
                        next[index()] = { ...ln, include: e.currentTarget.checked };
                        setLines(next);
                      }}
                    />
                    <span class="sr-only">Include line {ln.line_no}</span>
                  </label>
                  <div class="min-w-0 flex-1">
                    <div class="font-medium text-text-primary">{ln.item_name || ln.description || ln.item_code || "—"}</div>
                    <p class="text-text-secondary">
                      Qty {ln.qty || "1"} · Price {ln.unit_price || "—"}
                      <Show when={ln.item_id}>
                        {" "}
                        · Match {Math.round((ln.match_score ?? 0) * 100)}%
                      </Show>
                    </p>
                    <Show when={!ln.item_id}>
                      <p class="text-warning">Unmatched — pick or register the item before save</p>
                    </Show>
                  </div>
                </li>
              )}
            </For>
          </ul>
        </Show>

        <div class="flex flex-wrap justify-end gap-2 border-t border-stroke pt-3">
          <Button variant="ghost" onClick={close} disabled={busy()}>
            Cancel
          </Button>
          <Button variant="primary" onClick={apply} disabled={busy() || (lines().length === 0 && !header().vendor_invoice_no)}>
            Apply to Purchases
          </Button>
        </div>
      </div>
    </Modal>
  );
}
