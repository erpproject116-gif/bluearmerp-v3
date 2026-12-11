import { For, Show } from "solid-js";
import { A } from "@solidjs/router";
import "../reports.css";
import { canDrill } from "./drillLinks";
import type { MeData } from "../../auth-context";

export type StatusCard = { id: string; title: string; href?: string; status: string };

export function StatusBoard(props: { me: MeData | null | undefined; columns: { status: string; cards: StatusCard[] }[] }) {
  return (
    <div class="rpt-board">
      <For each={props.columns}>
        {(col) => (
          <section class="rpt-col">
            <p class="rpt-meta">
              {col.status} ({col.cards.length})
            </p>
            <For each={col.cards}>
              {(card) => (
                <Show
                  when={card.href && canDrill(props.me, card.href)}
                  fallback={<p class="rpt-card">{card.title}</p>}
                >
                  <A href={card.href!} class="rpt-card">
                    {card.title}
                  </A>
                </Show>
              )}
            </For>
          </section>
        )}
      </For>
    </div>
  );
}
