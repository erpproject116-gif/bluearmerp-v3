## ADDED Requirements

### Requirement: Phone sheet modals
WHEN viewport width is below 640px and a shared Modal or WideEntityModal is open, the dialog SHALL present as a bottom sheet using full dynamic viewport height with a sticky action area.

### Requirement: Save visible
WHEN a transaction modal is open at 360px width, the primary Save/Cancel controls SHALL remain visible without scrolling the page chrome and SHALL be at least 44px tall on phones.

### Requirement: No iOS input zoom
WHEN a standard ERP text input receives focus on iOS, the computed font size SHALL be at least 16px on viewports below 640px.

### Requirement: Line editors on phone
WHEN an editable line grid is shown below 640px, each line SHALL render as a stacked card using the same data handlers as the desktop grid; the spreadsheet layout SHALL remain at ≥640px.
