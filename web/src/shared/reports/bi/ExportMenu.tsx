import { createSignal, Show } from "solid-js";
import "../reports.css";

export type ExportKind = "pdf" | "excel" | "csv" | "print";

/**
 * Calls the handler the page already uses (downloadReportCsv or the BI export proxy).
 * It does not build a new dump of extra columns.
 */
export function ExportMenu(props: { onExport: (kind: ExportKind) => void }) {
  const [open, setOpen] = createSignal(false);
  const kinds: { id: ExportKind; label: string }[] = [
    { id: "pdf", label: "PDF" },
    { id: "excel", label: "Excel" },
    { id: "csv", label: "CSV" },
    { id: "print", label: "Print" },
  ];
  return (
    <div class="rpt-menu">
      <button type="button" class="rpt-btn" aria-expanded={open()} onClick={() => setOpen((v) => !v)}>
        Export
      </button>
      <Show when={open()}>
        <ul class="rpt-menu-list">
          {kinds.map((kind) => (
            <li>
              <button
                type="button"
                class="rpt-btn"
                onClick={() => {
                  setOpen(false);
                  props.onExport(kind.id);
                }}
              >
                {kind.label}
              </button>
            </li>
          ))}
        </ul>
      </Show>
    </div>
  );
}
