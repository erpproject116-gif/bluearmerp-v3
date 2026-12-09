/** Per-tab sample view mode sent as X-Sample-View (defaults to real on each sign-in). */
export type SampleViewMode = "real" | "sample";

const STORAGE_KEY = "bluearm.sampleView.mode";

export function getSampleViewMode(): SampleViewMode {
  try {
    const v = sessionStorage.getItem(STORAGE_KEY);
    return v === "sample" ? "sample" : "real";
  } catch {
    return "real";
  }
}

export function setSampleViewMode(mode: SampleViewMode): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, mode);
  } catch {
    /* ignore */
  }
}

export function resetSampleViewMode(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function syncSampleViewFromMe(isDemo: boolean, serverMode?: string): void {
  if (isDemo) {
    setSampleViewMode("sample");
    return;
  }
  if (serverMode === "sample" || serverMode === "real") {
    setSampleViewMode(serverMode);
  }
}