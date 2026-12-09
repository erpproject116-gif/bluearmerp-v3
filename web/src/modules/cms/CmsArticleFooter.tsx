import { A } from "@solidjs/router";
import { For, Show } from "solid-js";
import { ctasForArticle } from "./cmsArticleCtas";

/** Product CTAs only — no Facebook URL / share chrome on public articles. */
export function CmsArticleFooter(props: { canonicalUrl: string; topic?: string | null; slug?: string | null }) {
  const items = () => ctasForArticle(props.topic, props.slug);
  return (
    <Show when={items().length > 0}>
      <footer class="mt-8 border-t border-stroke pt-4" aria-label="Next steps in BluearmERP">
        <h2 class="text-base font-semibold text-text-primary">Next steps in BluearmERP</h2>
        <p class="mt-1 text-sm text-text-secondary">Open these in your workspace (sign-in required).</p>
        <ul class="mt-3 grid gap-3 sm:grid-cols-2">
          <For each={items()}>
            {(item) => (
              <li class="rounded-lg border border-stroke bg-white p-3 shadow-sm">
                <A href={item.href} class="font-semibold text-brand-600 hover:underline">
                  {item.title}
                </A>
                <p class="mt-1 text-sm text-text-secondary">{item.blurb}</p>
              </li>
            )}
          </For>
        </ul>
      </footer>
    </Show>
  );
}

export function CmsArticlesHomeLink() {
  return (
    <A href="/articles" class="text-brand-600 hover:underline">
      Articles
    </A>
  );
}
