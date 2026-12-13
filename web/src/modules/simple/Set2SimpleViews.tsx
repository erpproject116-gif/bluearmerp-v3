/** Additive Simple Mode views for Set 2 phases P11, P13–P14, P16–P18 */
import {
  Button,
  DataTable,
  GuidedTransaction,
  Icon,
  KeyValue,
  KpiTile,
  LifecycleStatus,
  ModuleHub,
  NextAction,
  PageHeader,
  StartTile,
  StatusPill,
} from "../../ui";
import { useEmployees } from "../../shared/useHr";
import { useListState } from "../../shared/useListState";
import { SettingsGroup, SettingsLink, SimpleFirstUseEmpty } from "./SystemStates";

export function HrHubSimple() {
  return (
    <>
      <PageHeader why="Hiring, time off, pay and government remittances in one place." title="People and payroll" />
      <ModuleHub
        kpis={
          <div class="kgrid">
            <KpiTile label="Active employees" value="—" hint="Open the employee list" icon="mod-people" />
            <KpiTile label="Leave waiting" value="—" hint="Needs approval" icon="ui-warning" iconTone="warn" />
            <KpiTile label="Pay period" value="—" hint="Run payroll when ready" icon="mod-payroll" />
            <KpiTile label="Remittances" value="—" hint="SSS, PhilHealth, Pag-IBIG" icon="mod-money" />
          </div>
        }
        tiles={
          <div class="tiles">
            <StartTile href="/app/hr/employees" icon="mod-people" name="Employees" why="Add and update worker records" />
            <StartTile href="/app/hr/leave" icon="act-calendar" name="Leave" why="Approve time off" />
            <StartTile href="/app/hr/payroll-runs" icon="mod-payroll" name="Payroll run" why="Pay salaries for the period" />
            <StartTile href="/app/hr/special-runs" icon="mod-payroll" name="13th month and final pay" why="Special pay runs" />
            <StartTile href="/app/hr/requests" icon="ui-inbox" name="Loans and advances" why="Worker requests into payroll" />
            <StartTile href="/app/hr/attendance" icon="act-view" name="Time records" why="DTR and overtime" />
          </div>
        }
      />
    </>
  );
}

export function EmployeesListSimple(props: { onAdd: () => void; onOpen: (row: import("../../shared/useHr").Employee) => void }) {
  const { page, pageSize, q } = useListState("employee_name");
  const list = useEmployees(() => ({ page: page(), pageSize: pageSize(), q: q() || undefined, status: "active" }));

  return (
    <>
      <PageHeader
        why="Everyone on payroll — names, departments and status."
        acts={
          <Button variant="primary" onClick={props.onAdd}>
            <Icon name="act-new" size={20} />
            Add employee
          </Button>
        }
        title="Employees"
      />
      <DataTable
        columns={[
          { key: "employee_name", header: "Name" },
          { key: "department_name", header: "Department" },
          { key: "job_title", header: "Role" },
          {
            key: "status",
            header: "Status",
            render: (r) => <StatusPill tone={r.status === "active" ? "done" : "void"}>{r.status}</StatusPill>,
          },
        ]}
        rows={list.data?.rows ?? []}
        rowKey={(r) => r.id}
        loading={list.isFetching}
        onRowClick={(r) => props.onOpen(r)}
        emptyTitle="No employees yet"
        emptyMessage="Add your first employee to start payroll."
        emptyAction={
          <Button variant="primary" onClick={props.onAdd}>
            <Icon name="act-new" size={20} />
            Add employee
          </Button>
        }
      />
    </>
  );
}

export function GenericListSimple(props: {
  title: string;
  why: string;
  addLabel?: string;
  onAdd?: () => void;
  columns: { key: string; header: string }[];
  rows: Record<string, unknown>[];
  loading?: boolean;
  rowKey: (r: Record<string, unknown>) => string | number;
}) {
  return (
    <>
      <PageHeader
        why={props.why}
        title={props.title}
        acts={
          props.onAdd && props.addLabel ? (
            <Button variant="primary" onClick={props.onAdd}>
              <Icon name="act-new" size={20} />
              {props.addLabel}
            </Button>
          ) : undefined
        }
      />
      <DataTable
        columns={props.columns.map((c) => ({ ...c, header: c.header }))}
        rows={props.rows}
        rowKey={props.rowKey}
        loading={props.loading}
      />
    </>
  );
}

export function SettingsHomeSimple() {
  return (
    <>
      <PageHeader why="Company setup, users, and how selling and buying work." title="Settings" />
      <SettingsGroup title="People and access">
        <SettingsLink href="/app/user-management/users" title="Users and roles" why="Who can sign in and what they see" />
        <SettingsLink href="/app/user-management/tenant-modules" title="Modules and features" why="Turn modules on or off" />
        <SettingsLink href="/app/activity-logs" title="Activity log" why="Who changed what" />
      </SettingsGroup>
      <SettingsGroup title="Company">
        <SettingsLink href="/app/settings/branding" title="Business name and logo" why="What customers see on papers" />
        <SettingsLink href="/app/user-management/process-policies" title="Order of selling and buying" why="Quote before invoice, and similar rules" />
        <SettingsLink href="/app/setup" title="Getting started" why="Finish setup steps" />
      </SettingsGroup>
      <SettingsGroup title="Module setup">
        <SettingsLink href="/app/finance/setup" title="Money in and out setup" why="Accounts and posting habits" />
        <SettingsLink href="/app/inventory/setup" title="Stock setup" why="Locations and items" />
        <SettingsLink href="/app/sales/setup" title="Sales setup" why="Counters and customers" />
      </SettingsGroup>
    </>
  );
}

export function UsersRolesSimple() {
  return (
    <>
      <PageHeader why="Who can sign in and what each role may do." title="Users and roles" />
      <div class="banner info">
        <Icon name="ui-info" size={20} />
        <span>Open the lists below to add users or edit roles. Simple view shows shortcuts only.</span>
      </div>
      <div class="tiles">
        <StartTile href="/app/user-management/users" icon="mod-people" name="Users" why="Invite and deactivate sign-ins" />
        <StartTile href="/app/user-management/roles" icon="ui-lock" name="Roles" why="Permission bundles" />
        <StartTile href="/app/user-management/user-permissions" icon="act-view" name="User permissions" why="Fine-tune access" />
        <StartTile href="/app/activity-logs" icon="bi-table" name="Activity log" why="Audit trail" />
      </div>
    </>
  );
}

export function ServiceHubSimple() {
  return (
    <>
      <PageHeader why="Repairs, warranty and day-to-day service jobs." title="Service and repairs" />
      <ModuleHub
        tiles={
          <div class="tiles">
            <StartTile href="/app/after-sales/repair-orders" icon="mod-service" name="Repair jobs" why="Track customer repairs" />
            <StartTile href="/app/after-sales/repair-orders/status" icon="bi-gauge" name="Job status" why="See what is waiting" />
            <StartTile href="/app/booking/bookings" icon="act-calendar" name="Bookings" why="Appointments and resources" />
            <StartTile href="/app/after-sales/warranty" icon="ui-document" name="Warranty lookup" why="Check coverage" />
          </div>
        }
      />
    </>
  );
}

export function MakeHubSimple() {
  return (
    <>
      <PageHeader why="Recipes, work orders, materials and finished goods." title="Make (production)" />
      <ModuleHub
        tiles={
          <div class="tiles">
            <StartTile href="/app/production" icon="mod-production" name="Production home" why="Today’s jobs" />
            <StartTile href="/app/production/assembly/recipes" icon="ui-document" name="Recipes (BOM)" why="What goes into each product" />
            <StartTile href="/app/production/assembly/jobs" icon="mod-production" name="Work orders" why="Release and complete jobs" />
            <StartTile href="/app/quality/qc-requests" icon="st-approved" name="Quality checks" why="Inspect before you stock in" />
          </div>
        }
      />
    </>
  );
}

export function GuidedStub(props: { title: string; why: string; steps: string[]; next: string; onPrimary?: () => void }) {
  const current = () => 0;
  return (
    <GuidedTransaction
      main={
        <>
          <PageHeader title={props.title} why={props.why} />
          <LifecycleStatus
            steps={props.steps.map((label, i) => ({
              id: String(i),
              label,
              state: i < current() ? "done" : i === current() ? "now" : "todo",
            }))}
          />
          <NextAction
            title={props.next}
            why="Same data and permissions as Full view — only the layout is simpler."
            primary={
              props.onPrimary ? (
                <Button variant="primary" onClick={props.onPrimary}>
                  <Icon name="act-edit" size={20} />
                  Continue in form
                </Button>
              ) : undefined
            }
          />
        </>
      }
      rail={
        <div class="card pad">
          <h3 class="sm">Summary</h3>
          <KeyValue items={[{ label: "Status", value: props.steps[current()] ?? "—" }]} />
        </div>
      }
    />
  );
}

export function PortalDashboardSimple() {
  return (
    <>
      <PageHeader why="Workforce summary for your client account." title="Client portal" />
      <div class="kgrid">
        <KpiTile label="Deployed staff" value="—" hint="People on your sites" icon="mod-people" />
        <KpiTile label="Open requests" value="—" hint="Manpower and leave" icon="ui-inbox" />
      </div>
      <div class="tiles">
        <StartTile href="/app/hr/client-portal/employees" icon="mod-people" name="Deployed employees" />
        <StartTile href="/app/hr/client-portal/approvals" icon="act-approve" name="Leave approvals" />
        <StartTile href="/app/hr/client-portal/manpower-requests" icon="act-new" name="Manpower requests" />
      </div>
    </>
  );
}

export function RepairJobsListSimple(props: { onAdd: () => void }) {
  return (
    <>
      <PageHeader
        why="Customer repairs from intake to pickup."
        title="Repair jobs"
        acts={
          <Button variant="primary" onClick={props.onAdd}>
            <Icon name="act-new" size={20} />
            New repair job
          </Button>
        }
      />
      <SimpleFirstUseEmpty
        title="No repair jobs yet"
        message="Register a device or open the full list with filters."
        actionLabel="New repair job"
        onAction={props.onAdd}
      />
    </>
  );
}

export function ProjectsAssetsBirSimple(props: { variant: "projects" | "assets" | "close" | "bir" }) {
  const copy = () => {
    switch (props.variant) {
      case "projects":
        return { title: "Projects", why: "Track costs and billing by project.", href: "/app/inventory/projects" };
      case "assets":
        return { title: "Fixed assets", why: "Depreciate equipment and vehicles.", href: "/app/fixed-assets" };
      case "close":
        return { title: "Month-end close", why: "Lock periods and finish books.", href: "/app/finance/bookkeeping" };
      default:
        return { title: "BIR forms and files", why: "Tax reports and attachments.", href: "/app/finance/statutory" };
    }
  };
  const c = copy();
  return (
    <>
      <PageHeader title={c.title} why={c.why} />
      <div class="tiles">
        <StartTile href={c.href} icon="ui-document" name={`Open ${c.title.toLowerCase()}`} why="Full list and forms stay in Full view" />
      </div>
    </>
  );
}