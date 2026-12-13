import { For } from "solid-js";
import { ModuleHub, PageHeader, StartTile } from "../../ui";

export type OverviewAction = { eyebrow?: string; title: string; blurb?: string; href: string };

export function DocAreaOverviewSimple(props: { title: string; description: string; actions: OverviewAction[] }) {
  return (
    <>
      <PageHeader title={props.title} why={props.description} />
      <ModuleHub
        tiles={
          <div class="tiles">
            <For each={props.actions}>
              {(a) => (
                <StartTile href={a.href} icon="ui-document" name={a.title} why={a.blurb ?? a.eyebrow ?? ""} />
              )}
            </For>
          </div>
        }
      />
    </>
  );
}