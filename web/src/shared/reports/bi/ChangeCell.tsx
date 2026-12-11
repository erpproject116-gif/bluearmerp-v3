import { formatAmount } from "../../money";
import "../reports.css";

/** Percent only when the base is not zero. */
export function formatChange(current: number, base: number): { text: string; direction: "up" | "down" | "flat" } {
  const delta = current - base;
  const direction = delta > 0 ? "up" : delta < 0 ? "down" : "flat";
  const amount = formatAmount(Math.abs(delta));
  const arrow = direction === "up" ? "▲" : direction === "down" ? "▼" : "";
  const pct = base !== 0 ? ` ${Math.abs((delta / base) * 100).toFixed(1)}%` : "";
  return { text: `${arrow} ${amount}${pct}`.trim(), direction };
}

export function ChangeCell(props: { current: number; base: number }) {
  const change = () => formatChange(props.current, props.base);
  return <span class={`rpt-num rpt-${change().direction}`}>{change().text}</span>;
}
