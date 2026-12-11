import type { JSX } from "solid-js";
import { Show } from "solid-js";
import { A } from "@solidjs/router";
import "../reports.css";
import { canDrill } from "./drillLinks";
import type { MeData } from "../../auth-context";

/** Underlined number. Without read permission it is plain text and not a link. */
export function DrillNumber(props: { me: MeData | null | undefined; href: string; children: JSX.Element }) {
  return (
    <Show
      when={canDrill(props.me, props.href)}
      fallback={<span class="rpt-num">{props.children}</span>}
    >
      <A href={props.href} class="rpt-num rpt-num-link">
        {props.children}
      </A>
    </Show>
  );
}
