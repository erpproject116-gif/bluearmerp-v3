/** Plain copy for the Sample data settings page and Remove dialog (vitest asserts this). */
export const SAMPLE_DATA_REMOVE_DIALOG = {
  title: "Remove sample data?",
  intro: "This will remove everything the sample store added:",
  ownRecords: "Your own records stay exactly as they are.",
  ownRecordsDetail: "Nothing of yours is changed or deleted.",
  sampleViewAdded:
    "Anything you added while viewing sample data will be removed too.",
  cancel: "Cancel",
  confirm: "Yes, remove sample data",
} as const;

export const SAMPLE_DATA_PAGE = {
  title: "Sample data",
  subtitle:
    "Practise with a ready-made store. It is kept apart from your real records, reports, exports and tax files.",
  loadLite: "Load sample data (Lite)",
  loadFull: "Load sample data (Full)",
  remove: "Remove sample data",
  manageNote: "Only owners and admins can do this. It is saved in the activity log.",
  realDataNote:
    "Sample data is kept apart. It never appears in your real reports, exports or tax files.",
  statusNone: "No sample data loaded.",
  statusLoading: "Loading sample data…",
  statusRemoving: "Removing sample data…",
  statusFailed: "Sample data load or remove failed.",
  checklistTrial: "Remove sample data before you go live",
} as const;