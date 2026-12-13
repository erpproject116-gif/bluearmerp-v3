import { A } from "@solidjs/router";
import { For, Show } from "solid-js";
import { Button, Icon, KpiTile, ModuleHub, PageHeader, Skeleton, StartTile, StatusPill } from "../../../ui";
import { formatMoney } from "../../../shared/money";
import { useCrmDashboard, useCrmLeadsDashboard } from "../../../shared/useCrmDashboard";

export function CrmHubSimple(props: { onNewLead: () => void }) {
  const dash = useCrmDashboard();
  const leads = useCrmLeadsDashboard();
  const summary = () => leads.data;
  const crm = () => dash.data;

  const openDeals = () => {
    const stages = summary()?.opportunities_by_stage ?? [];
    const total = stages
      .filter((s) => s.stage !== "won" && s.stage !== "lost")
      .reduce((n, s) => n + (s.expected_value ?? 0), 0);
    const count = stages
      .filter((s) => s.stage !== "won" && s.stage !== "lost")
      .reduce((n, s) => n + (s.count ?? 0), 0);
    return { total, count };
  };

  const wonMonth = () => {
    const won = summary()?.opportunities_by_stage?.find((s) => s.stage === "won");
    return { value: won?.expected_value ?? 0, count: won?.count ?? 0 };
  };

  const followUpsToday = () => (summary()?.follow_ups_due_soon ?? 0) + (summary()?.follow_ups_overdue ?? 0);

  return (
    <div class="hub-page">
      <PageHeader
        why="New customers you are working on, and what to do next."
        acts={
          <Button variant="primary" onClick={props.onNewLead}>
            <Icon name="act-new" size={20} />
            New lead
          </Button>
        }
        title="Leads and deals"
      />
      <Show
        when={!dash.isFetching || crm()}
        fallback={
          <div class="kgrid">
            <For each={[1, 2, 3, 4]}>{() => <Skeleton height="80px" />}</For>
          </div>
        }
      >
        <div class="kgrid">
          <KpiTile label="Open deals" value={formatMoney(openDeals().total)} hint={`${openDeals().count} deals`} icon="mod-crm" />
          <KpiTile
            label="Follow-ups today"
            value={String(followUpsToday())}
            hint={`${summary()?.follow_ups_overdue ?? 0} overdue`}
            icon="ui-warning"
            iconTone="warn"
          />
          <KpiTile label="Won this month" value={formatMoney(wonMonth().value)} hint={`${wonMonth().count} deals`} icon="mod-crm" />
          <KpiTile label="Quotes expiring" value={String(crm()?.quotes_expiring_7d ?? 0)} hint="within 7 days" />
        </div>
      </Show>

      <ModuleHub
        primary={
          <div class="card pad">
            <h3 class="sm">Needs you today</h3>
            <div class="todo">
              <Show
                when={(summary()?.follow_ups_overdue ?? 0) > 0}
                fallback={
                  <p style={{ "font-size": "13px", color: "var(--color-text-muted)", margin: "8px 0" }}>No overdue follow-ups right now.</p>
                }
              >
                <A href="/app/crm/follow-up-tasks">
                  <StatusPill tone="late">Overdue</StatusPill>
                  <span>Review follow-up tasks</span>
                  <span class="btn sm">Open list</span>
                </A>
              </Show>
              <Show when={(crm()?.quotes_expiring_7d ?? 0) > 0}>
                <A href="/app/crm/pipelines/quotations">
                  <StatusPill tone="open">Expiring</StatusPill>
                  <span>{crm()?.quotes_expiring_7d} quotes expiring soon</span>
                  <span class="btn sm">Open quotes</span>
                </A>
              </Show>
            </div>
          </div>
        }
        secondary={
          <div class="card pad">
            <h3 class="sm">Recent</h3>
            <div class="rel">
              <A href="/app/crm/opportunities">
                <Icon name="mod-crm" size={16} />
                <span>
                  <b>Deals</b> pipeline
                </span>
                <StatusPill tone="open">Open</StatusPill>
              </A>
              <A href="/app/crm/leads">
                <Icon name="mod-crm" size={16} />
                <span>
                  <b>Leads</b> board
                </span>
                <StatusPill tone="open">{`${summary()?.open_lead_count ?? 0} open`}</StatusPill>
              </A>
            </div>
          </div>
        }
        tiles={
          <>
            <h3 style={{ "font-size": "15px", margin: "4px 0 10px" }}>Start something</h3>
            <div class="tiles">
              <StartTile href="/app/crm/leads" icon="mod-crm" name="New lead" why="From walk-in, referral or online" />
              <StartTile
                href="/app/crm/pipelines/quotations"
                icon="ui-document"
                name="Price quote"
                why="Send prices fast"
                count={crm()?.quotes_expiring_7d ? `${crm()!.quotes_expiring_7d} expiring` : undefined}
              />
              <StartTile
                href="/app/crm/follow-up-tasks"
                icon="act-calendar"
                name="Follow-ups"
                why="Calls and visits"
                count={followUpsToday() ? `${followUpsToday()} today` : undefined}
              />
              <StartTile href="/app/crm/leads/dashboard" icon="bi-funnel" name="Pipeline view" why="See stages at a glance" />
            </div>
          </>
        }
      />
    </div>
  );
}