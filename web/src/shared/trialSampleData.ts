/** P06: trial welcome + sample settings UI (off unless flag is true). */
export function trialSampleDataEnabled(): boolean {
  return import.meta.env.VITE_TRIAL_SAMPLE_DATA_ENABLED === "true";
}

export function sampleDataEngineEnabled(): boolean {
  return import.meta.env.VITE_SAMPLE_DATA_ENGINE_ENABLED === "true";
}