import { createEffect } from "solid-js";
import { simpleReportsEnabled } from "../../uiMode";
import { useBindReportPagesUi } from "./ReportPagesGate";

/**
 * Runs `onRun` once when New Report Pages is ON (after binding UI prefs).
 * Classic OFF waits for the user to click Run / Search.
 */
export function useReportAutoRun(onRun: () => void) {
  useBindReportPagesUi();
  let done = false;
  createEffect(() => {
    if (!done && simpleReportsEnabled()) {
      done = true;
      onRun();
    }
  });
}
