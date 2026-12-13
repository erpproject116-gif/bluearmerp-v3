import { A } from "@solidjs/router";
import { Button, EmptyState, Icon, PageHeader } from "../../ui";

/** A33 — permission denied (content-area state; gate screen stays unchanged in full mode). */
export function SimplePermissionDenied(props: { area?: string }) {
  return (
    <div class="state-page">
      <PageHeader
        title="You cannot open this screen"
        why={
          props.area
            ? `Your role does not include ${props.area}, or the feature is turned off for this company.`
            : "Your role does not include this screen, or the feature is turned off for this company."
        }
        acts={
          <A href="/app/documentation" class="btn primary">
            <Icon name="act-help" size={20} />
            Open help
          </A>
        }
      />
      <EmptyState
        title="Ask your administrator"
        message="They can turn the module on or add the right role under Settings."
        taglish="Tanung sa admin kung kailangan mo ng access dito."
        action={
          <A href="/app/user-management/users" class="btn">
            <Icon name="mod-settings" size={20} />
            Users and roles
          </A>
        }
      />
    </div>
  );
}

/** A34 — offline / cannot reach server (plain words, no developer jargon). */
export function SimpleOfflineState(props: { message: string; onRetry?: () => void }) {
  return (
    <div class="state-page">
      <PageHeader
        title="You are offline"
        why="We could not load fresh data. Check your connection, then try again."
      />
      <div class="banner warn">
        <Icon name="st-offline" size={20} />
        <span>
          <b>Still here when you reconnect.</b> {props.message}
        </span>
        <ShowRetry onRetry={props.onRetry} />
      </div>
    </div>
  );
}

function ShowRetry(props: { onRetry?: () => void }) {
  if (!props.onRetry) return null;
  return (
    <button type="button" class="btn sm act" onClick={() => props.onRetry?.()}>
      Try again
    </button>
  );
}

/** A35 — first-use empty (replaces “Press F2” hints in Simple lists). */
export function SimpleFirstUseEmpty(props: {
  title: string;
  message: string;
  taglish?: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <EmptyState
      title={props.title}
      message={props.message}
      taglish={props.taglish ?? "Simulan dito — isang record lang muna."}
      action={
        <Button variant="primary" onClick={props.onAction}>
          <Icon name="act-new" size={20} />
          {props.actionLabel}
        </Button>
      }
    />
  );
}

export function SettingsGroup(props: { title: string; children: import("solid-js").JSX.Element }) {
  return (
    <section class="setgrp card pad">
      <h3 class="sm">{props.title}</h3>
      <div class="setlinks">{props.children}</div>
    </section>
  );
}

export function SettingsLink(props: { href: string; title: string; why?: string }) {
  return (
    <A href={props.href} class="setlink">
      <span>
        <b>{props.title}</b>
        {props.why ? <small>{props.why}</small> : null}
      </span>
      <Icon name="ui-chevron-right" size={16} />
    </A>
  );
}