# Spec: reports complete

## Requirement: OFF shows classic
WHEN `simpleReportsEnabled()` is false, report routes MUST NOT show `.rpt-root` new chrome and MUST keep classic filters/Run behaviour where classic waited for Run.

## Requirement: ON shows v1.3
WHEN enabled, allowlisted report routes MAY use shared `bi/` parts under `.rpt-root`.

## Requirement: scheduled export
WHEN a due schedule ticks, the system MUST enqueue `report.scheduled_export`, advance next run by frequency, email the creator with an attached export (or size-cap failure), and MUST NOT drain unrelated outbox types.

## Requirement: light builder
WHEN a user saves builder choices, they MUST persist under `filters.builder` on their saved view; open MUST enforce report read permission.
