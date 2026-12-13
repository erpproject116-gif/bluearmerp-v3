import { For, Show, type JSX } from "solid-js";
import { Skeleton } from "./Skeleton";
import { EmptyState } from "./EmptyState";

export type DataTableColumn<T> = {
  key: string;
  header: JSX.Element;
  render?: (row: T) => JSX.Element;
  class?: string;
};

export type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  onRowClick?: (row: T) => void;
  emptyTitle?: JSX.Element;
  emptyMessage?: JSX.Element;
  emptyTaglish?: JSX.Element;
  emptyAction?: JSX.Element;
  class?: string;
};

export function DataTable<T>(props: DataTableProps<T>) {
  return (
    <div class={`dt-wrap${props.class ? ` ${props.class}` : ""}`}>
      <Show when={props.loading}>
        <div class="dt-loading">
          <Skeleton height="14px" />
          <Skeleton height="14px" />
          <Skeleton height="14px" />
        </div>
      </Show>
      <Show when={!props.loading && props.rows.length === 0}>
        <EmptyState
          title={props.emptyTitle ?? "Nothing here yet"}
          message={props.emptyMessage}
          taglish={props.emptyTaglish}
          action={props.emptyAction}
        />
      </Show>
      <Show when={!props.loading && props.rows.length > 0}>
        <div class="dt-scroll">
          <table class="dt">
            <thead>
              <tr>
                <For each={props.columns}>
                  {(col) => <th class={col.class}>{col.header}</th>}
                </For>
              </tr>
            </thead>
            <tbody>
              <For each={props.rows}>
                {(row) => (
                  <tr
                    class={props.onRowClick ? "click" : undefined}
                    onClick={() => props.onRowClick?.(row)}
                  >
                    <For each={props.columns}>
                      {(col) => (
                        <td class={col.class}>
                          {col.render
                            ? col.render(row)
                            : String((row as Record<string, unknown>)[col.key] ?? "")}
                        </td>
                      )}
                    </For>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
        <div class="dt-cards">
          <For each={props.rows}>
            {(row) => (
              <button type="button" class="dt-card" onClick={() => props.onRowClick?.(row)}>
                <For each={props.columns}>
                  {(col) => (
                    <div class="dt-card-row">
                      <span class="dt-card-l">{col.header}</span>
                      <span class="dt-card-v">
                        {col.render
                          ? col.render(row)
                          : String((row as Record<string, unknown>)[col.key] ?? "")}
                      </span>
                    </div>
                  )}
                </For>
              </button>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}