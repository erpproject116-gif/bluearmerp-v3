import type { JSX } from "solid-js";
import "../reports.css";

/** A4-style sheet. Government forms keep their own layout; this is only the screen around them. */
export function PrintLayout(props: {
  businessName: string;
  tin?: string;
  period: string;
  printedAt: string;
  pageLabel?: string;
  children: JSX.Element;
}) {
  return (
    <article class="rpt-paper">
      <p class="rpt-title">{props.businessName}</p>
      <p class="rpt-meta">
        {props.tin ? `TIN ${props.tin} · ` : ""}
        {props.period} · Printed {props.printedAt}
        {props.pageLabel ? ` · ${props.pageLabel}` : ""}
      </p>
      {props.children}
    </article>
  );
}
