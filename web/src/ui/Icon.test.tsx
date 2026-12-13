import { describe, it, expect } from "vitest";
import { render } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { Icon } from "./Icon";

describe("Icon", () => {
  it("is decorative by default and sized by the ladder", () => {
    const { container } = render(() => <Icon name="act-save" size={16} />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("width")).toBe("16");
    expect(svg.getAttribute("stroke-width")).toBe("2");
    expect(svg.querySelectorAll("path").length).toBeGreaterThan(0);
  });
  it("has an accessible name only when labelled", () => {
    const { container } = render(() => <Icon name="st-offline" label="Offline" />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe("Offline");
  });
  it("plays one-shots only when `play` changes, never on mount", () => {
    const [n, setN] = createSignal(0);
    const { container } = render(() => <Icon name="act-save" animate="draw" play={n()} />);
    const svg = container.querySelector("svg")!;
    expect(svg.hasAttribute("data-animate")).toBe(false);
    setN(1);
    expect(svg.getAttribute("data-animate")).toBe("draw");
  });
  it("spins loaders while mounted", () => {
    const { container } = render(() => <Icon name="ui-loading" animate="spin" />);
    expect(container.querySelector("svg")!.getAttribute("data-animate")).toBe("spin");
  });
});