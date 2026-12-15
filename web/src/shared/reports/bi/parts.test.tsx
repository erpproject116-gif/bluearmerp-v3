import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@solidjs/testing-library";
import type { MeData } from "../../auth-context";

vi.mock("../../api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../api")>();
  return {
    ...actual,
    apiFetch: vi.fn(async () => ({
      ok: true,
      status: 200,
      success: true,
      data: { simple_view_enabled: false, simple_reports_enabled: true },
    })),
    getSupabase: vi.fn(async () => ({
      auth: {
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      },
    })),
  };
});

vi.mock("@solidjs/router", () => ({
  A: (props: { href: string; class?: string; children?: unknown }) => (
    <a href={props.href} class={props.class}>
      {props.children as never}
    </a>
  ),
}));

vi.mock("../../auth-context", async () => {
  const actual = await vi.importActual<typeof import("../../auth-context")>("../../auth-context");
  return {
    ...actual,
    useAuth: () => ({ me: { tenant: { company_name: "Demo Books" }, user: { id: 1 } } }),
  };
});

vi.mock("../../branding/uiLabel", () => ({
  uiLabel: (_key: string, fallback?: string) => fallback ?? _key,
}));

vi.mock("../../branding/PrintBrandingHeader", () => ({ PrintBrandingHeader: () => null }));
vi.mock("../../branding/PrintBrandingFooter", () => ({ PrintBrandingFooter: () => null }));
vi.mock("../../gridExport", () => ({ GridExportButtons: () => null }));
vi.mock("../../CollapsibleFilterPanel", () => ({
  CollapsibleFilterPanel: (props: { title: string; actions?: unknown; children?: unknown }) => (
    <section>
      <h2>{props.title}</h2>
      {props.actions as never}
      {props.children as never}
    </section>
  ),
}));
vi.mock("../../activeContext", () => ({ getActiveBranchIdCurrent: () => null }));

vi.mock("chart.js", () => {
  const defaults = {
    color: "",
    borderColor: "",
    backgroundColor: "",
    font: { family: "" },
    plugins: {
      legend: { labels: { color: "" } },
      tooltip: { backgroundColor: "", titleColor: "", bodyColor: "", borderColor: "", borderWidth: 0 },
    },
  };
  class Chart {
    static register() {}
    static defaults = defaults;
    config = { data: {}, options: {} };
    destroy() {}
    update() {}
  }
  const piece = {};
  return {
    Chart,
    ArcElement: piece,
    BarController: piece,
    BarElement: piece,
    CategoryScale: piece,
    DoughnutController: piece,
    Legend: piece,
    LinearScale: piece,
    Title: piece,
    Tooltip: piece,
  };
});

import { canDrill } from "./drillLinks";
import { DrillNumber } from "./DrillNumber";
import { formatChange } from "./ChangeCell";
import { NotYetAvailable } from "./ReportStates";
import { ReportPageLayout } from "../ReportPageLayout";
import { ReportDatePresets } from "../ReportDatePresets";
import { ReportDateRangePicker } from "../ReportDateRangePicker";
import { ReportLoadingOverlay } from "../ReportLoadingOverlay";
import { ReportEmptyMessage } from "../ReportTableStates";
import { ReportTypeTabs } from "../ReportTypeTabs";
import { DeptReportsHub } from "../DeptReportsHub";
import { BiChart } from "../../charts/BiChart";
import { biPalette, limitBiSeries } from "../../charts/biChartDefaults";
import { registerBiCharts } from "../../charts/registerBiCharts";
import { apiFetch } from "../../api";
import {
  clearUiModeSignal,
  setSimpleReportsEnabled,
  simpleReportsEnabled,
} from "../../uiMode";

const fetchMock = apiFetch as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  clearUiModeSignal();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    success: true,
    data: { simple_view_enabled: false, simple_reports_enabled: true },
  });
});

function member(level: "read" | "deny"): MeData {
  return {
    user: {
      id: 7,
      email: "reader@example.com",
      full_name: "Reader",
      permissions: { "finance.statutory_read": level },
    },
    tenant: { id: 1, company_name: "Demo Books", company_code: "DEMO", status: "active" },
    enabled_module_codes: [],
  };
}

describe("canDrill", () => {
  const href = "/app/finance/statutory/vat/sales";

  it("renders plain text when the user cannot read the target", () => {
    const { container } = render(() => (
      <div class="rpt-root">
        <DrillNumber me={member("deny")} href={href}>
          120.00
        </DrillNumber>
      </div>
    ));
    expect(canDrill(member("deny"), href)).toBe(false);
    expect(container.querySelector("a")).toBeNull();
    expect(container.textContent).toContain("120.00");
  });

  it("links when the user can read the target", () => {
    const { container } = render(() => (
      <div class="rpt-root">
        <DrillNumber me={member("read")} href={href}>
          120.00
        </DrillNumber>
      </div>
    ));
    expect(container.querySelector("a")?.getAttribute("href")).toBe(href);
  });

  it("does not link a path with no permission code", () => {
    expect(canDrill(member("read"), "/app/not-a-registered-screen")).toBe(false);
  });
});

describe("formatChange", () => {
  it("hides the percent when the base is zero", () => {
    expect(formatChange(10, 0).text).not.toContain("%");
  });
});

describe("honest states", () => {
  it("says government generators are not yet available", () => {
    render(() => (
      <div class="rpt-root">
        <NotYetAvailable what="BIR 2550." meanwhile="File from the government form for now." />
      </div>
    ));
    expect(screen.getByText("Not yet available")).toBeTruthy();
  });
});

describe("shared report parts keep today's output", () => {
  it("ReportPageLayout still shows Run Report and does not auto-run", () => {
    const onSearch = vi.fn();
    const { container } = render(() => (
      <ReportPageLayout title="Statutory books" onSearch={onSearch} onReset={() => {}} submitted={false}>
        <p>rows</p>
      </ReportPageLayout>
    ));
    expect(screen.getByRole("button", { name: "Run Report" })).toBeTruthy();
    expect(onSearch).not.toHaveBeenCalled();
    expect(container.querySelector(".rpt-root")).toBeNull();
    expect(container.textContent).not.toContain("rows");
  });

  it("ReportPageLayout hides KPIs and skips autoRun when New Report Pages is OFF", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      success: true,
      data: { simple_view_enabled: false, simple_reports_enabled: false },
    });
    const saved = await setSimpleReportsEnabled(false);
    expect(saved.ok).toBe(true);
    expect(simpleReportsEnabled()).toBe(false);

    const onSearch = vi.fn();
    const { container } = render(() => (
      <ReportPageLayout
        title="Books"
        simple
        autoRun
        kpis={<p>KPI answer</p>}
        onSearch={onSearch}
        onReset={() => {}}
        submitted={false}
      >
        <p>rows</p>
      </ReportPageLayout>
    ));
    expect(screen.getByRole("button", { name: "Run Report" })).toBeTruthy();
    expect(container.querySelector(".rpt-root")).toBeNull();
    expect(container.textContent).not.toContain("KPI answer");
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("ReportPageLayout shows KPIs when New Report Pages is ON", async () => {
    expect(simpleReportsEnabled()).toBe(true);
    const onSearch = vi.fn();
    const { container } = render(() => (
      <ReportPageLayout
        title="Books"
        simple
        kpis={<p>KPI answer</p>}
        onSearch={onSearch}
        onReset={() => {}}
        submitted={false}
      >
        <p>rows</p>
      </ReportPageLayout>
    ));
    expect(container.querySelector(".rpt-root")).toBeTruthy();
    expect(container.textContent).toContain("KPI answer");
    expect(screen.getByRole("button", { name: "Run Report" })).toBeTruthy();
  });

  it("ReportDatePresets keeps the period label", () => {
    const { container } = render(() => <ReportDatePresets value="this_month" onChange={() => {}} />);
    expect(screen.getByLabelText("Date period")).toBeTruthy();
    expect(container.querySelector(".rpt-root")).toBeNull();
  });

  it("ReportDateRangePicker keeps the date range control", () => {
    const { container } = render(() => (
      <ReportDateRangePicker from="2026-08-01" to="2026-08-20" preset="this_month" onApply={() => {}} />
    ));
    expect(container.textContent).toContain("Date Range");
    expect(container.querySelector(".rpt-root")).toBeNull();
  });

  it("ReportLoadingOverlay keeps the loading sentence", () => {
    const { container } = render(() => (
      <ReportLoadingOverlay loading={true}>
        <p>grid</p>
      </ReportLoadingOverlay>
    ));
    expect(container.textContent).toContain("Loading report");
    expect(container.querySelector(".rpt-root")).toBeNull();
  });

  it("ReportEmptyMessage keeps the default sentence", () => {
    const { container } = render(() => <ReportEmptyMessage />);
    expect(container.textContent).toContain("reports.no_filter_match");
    expect(container.querySelector(".rpt-root")).toBeNull();
  });

  it("ReportTypeTabs keeps Details", () => {
    const { container } = render(() => <ReportTypeTabs value={() => "details"} onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "Details" })).toBeTruthy();
    expect(container.querySelector(".rpt-root")).toBeNull();
  });

  it("DeptReportsHub keeps the hub title for a non-report caller", () => {
    const { container } = render(() => (
      <DeptReportsHub title="Stock workspace" description="Books for the floor." links={[{ label: "On hand", href: "/app/inventory" }]} />
    ));
    expect(screen.getByText("Stock workspace")).toBeTruthy();
    expect(container.querySelector(".rpt-root")).toBeNull();
  });

  it("BiChart keeps the default canvas box", () => {
    const { container } = render(() => (
      <BiChart type="bar" labels={["A"]} datasets={[{ label: "A", data: [1] }]} />
    ));
    expect(container.querySelector("canvas")).toBeTruthy();
    expect(container.querySelector(".rpt-root")).toBeNull();
  });

  it("biPalette and limitBiSeries leave a full series alone", () => {
    expect(biPalette(2)).toHaveLength(2);
    expect(limitBiSeries(["a", "b"])).toEqual(["a", "b"]);
  });

  it("registerBiCharts stays callable with no options", () => {
    expect(() => registerBiCharts()).not.toThrow();
    expect(() => registerBiCharts()).not.toThrow();
  });
});
