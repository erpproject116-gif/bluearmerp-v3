import { For, Show, type JSX } from "solid-js";
import { Button } from "./Button";
import { EmptyState } from "./EmptyState";
import { Skeleton } from "./Skeleton";

export type SimpleT2Col<T> = {
  key: string;
  header: JSX.Element;
  align?: "left" | "right";
  title?: (row: T) => JSX.Element;
  subtitle?: (row: T) => JSX.Element;
  cell?: (row: T) => JSX.Element;
};

export type SimpleT2ListProps<T> = {
  rows: T[];
  loading?: boolean;
  columns: SimpleT2Col<T>[];
  toolbar?: JSX.Element;
  footer?: JSX.Element;
  onOpen?: (row: T) => void;
  openLabel?: string;
  emptyTitle?: string;
  emptyBody?: string;
  emptyAction?: JSX.Element;
  getKey: (row: T) => string | number;
};

export function SimpleT2List<T>(props: SimpleT2ListProps<T>) {
  const primary = () => props.columns[0];
  const rest = () => props.columns.slice(1);

  return (
    <div class="card">
      <Show when={props.toolbar}>
        <div class="tbar">{props.toolbar}</div>
      </Show>
      <Show
        when={!props.loading}
        fallback={
          <div class="pad" style={{ padding: "20px" }}>
            <Skeleton height="200px" />
          </div>
        }
      >
        <Show
          when={(props.rows?.length ?? 0) > 0}
          fallback={
            <EmptyState
              title={props.emptyTitle ?? "Nothing here yet"}
              message={props.emptyBody}
              action={props.emptyAction}
            />
          }
        >
          <table class="table simple-d-table">
            <thead>
              <tr>
                <For each={props.columns}>
                  {(col) => (
                    <th class={col.align === "right" ? "r" : ""}>{col.header}</th>
                  )}
                </For>
                <Show when={props.onOpen}>
                  <th />
                </Show>
              </tr>
            </thead>
            <tbody>
              <For each={props.rows}>
                {(row) => (
                  <tr>
                    <td>
                      <div class="main">
                        {primary()?.title?.(row) ?? primary()?.cell?.(row)}
                      </div>
                      <Show when={primary()?.subtitle}>
                        <div class="sub">{primary()!.subtitle!(row)}</div>
                      </Show>
                    </td>
                    <For each={rest()}>
                      {(col) => (
                        <td class={col.align === "right" ? "r" : ""}>{col.cell?.(row)}</td>
                      )}
                    </For>
                    <Show when={props.onOpen}>
                      <td>
                        <Button variant="ghost" size="sm" onClick={() => props.onOpen!(row)}>
                          {props.openLabel ?? "Open"}
                        </Button>
                      </td>
                    </Show>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
          <div class="cards simple-m-cards">
            <For each={props.rows}>
              {(row) => (
                <div class="rowcard">
                  <div class="t">{primary()?.title?.(row)}</div>
                  <div class="a">{rest().find((c) => c.align === "right")?.cell?.(row)}</div>
                  <Show when={primary()?.subtitle}>
                    <div class="m">{primary()!.subtitle!(row)}</div>
                  </Show>
                  <Show when={props.onOpen}>
                    <div style={{ "text-align": "right", "grid-column": "1 / -1" }}>
                      <Button variant="ghost" size="sm" onClick={() => props.onOpen!(row)}>
                        {props.openLabel ?? "Open"}
                      </Button>
                    </div>
                  </Show>
                </div>
              )}
            </For>
          </div>
        </Show>
      </Show>
      <Show when={props.footer}>
        <div class="tfoot">{props.footer}</div>
      </Show>
    </div>
  );
}