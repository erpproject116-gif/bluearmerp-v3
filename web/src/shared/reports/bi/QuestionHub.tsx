import { For } from "solid-js";
import { A } from "@solidjs/router";
import "../reports.css";
import { KpiCard } from "./KpiCard";
import { canDrill } from "./drillLinks";
import type { MeData } from "../../auth-context";

export type QuestionCard = { id: string; question: string; href: string; blurb?: string };
export type HubKpi = { label: string; value: string; meaning: string };

/** Reports hub content. Saved-view share and scheduled email are not offered. */
export function QuestionHub(props: {
  me: MeData | null | undefined;
  kpis: HubKpi[];
  questions: QuestionCard[];
  query: string;
  onQuery: (value: string) => void;
}) {
  const visible = () => {
    const q = props.query.trim().toLowerCase();
    if (!q) return props.questions;
    return props.questions.filter((item) => item.question.toLowerCase().includes(q));
  };
  return (
    <div class="rpt-q">
      <label class="rpt-meta">
        What do you want to know?
        <input
          class="rpt-search"
          type="search"
          value={props.query}
          aria-label="What do you want to know?"
          onInput={(e) => props.onQuery(e.currentTarget.value)}
        />
      </label>
      <div class="rpt-kpi-row">
        <For each={props.kpis.slice(0, 4)}>
          {(kpi) => <KpiCard label={kpi.label} value={kpi.value} meaning={kpi.meaning} />}
        </For>
      </div>
      <For each={visible()}>
        {(card) => (
          <ShowLink me={props.me} href={card.href} question={card.question} blurb={card.blurb} />
        )}
      </For>
    </div>
  );
}

function ShowLink(props: { me: MeData | null | undefined; href: string; question: string; blurb?: string }) {
  if (!canDrill(props.me, props.href)) {
    return (
      <p class="rpt-card">
        {props.question}
        {props.blurb ? ` — ${props.blurb}` : ""}
      </p>
    );
  }
  return (
    <A href={props.href} class="rpt-card">
      {props.question}
    </A>
  );
}
