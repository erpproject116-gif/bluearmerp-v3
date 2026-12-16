/** Phone starter chips (4–6) — subset of workspace tiles; desktop keeps full grid. */

import { COPILOT_WORKFLOW_TILES, type CopilotWorkflowTile } from "./copilotWorkflows";

const PHONE_IDS = [
  "financial_health",
  "overdue_ar",
  "find_stock",
  "crm_follow_ups",
  "open_quotation",
  "smart_notifications",
] as const;

export function phoneStarterChips(_roleCode?: string): CopilotWorkflowTile[] {
  // Role-aware filtering can deepen in P1; for now prefer high-value queues for everyone.
  const byId = new Map(COPILOT_WORKFLOW_TILES.map((t) => [t.id, t]));
  return PHONE_IDS.map((id) => byId.get(id)).filter(Boolean) as CopilotWorkflowTile[];
}
