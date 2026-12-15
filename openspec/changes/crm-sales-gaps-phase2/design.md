# Design — crm-sales-gaps-phase2

## Schema

`crm_pipeline_stages`: tenant_id, entity_kind (`lead`|`opportunity`), stage_key, label, sort_order, is_system, is_active, is_lost, is_converted (lead converted / opp won uses is_converted or is_won — use `is_won` for opportunity won and lead converted display bucket, `is_lost` for lost).

Unique (tenant_id, entity_kind, stage_key).

## Validation

On lead/opportunity create/patch: status/stage must match an active stage for that entity_kind. Empty defaults to first active non-lost stage by sort_order, preferring key `new` / `prospect` if present.

## Settings host

Compose `PipelineStagesSettingsPanel` into `AlertRulesSettingsPage` at `/app/crm/settings/alert-rules` (already routed). Managers use `canManageCrmRules`.

## Sample guard

Enable RLS / sample policy pattern consistent with `crm_leads` if required by migration 349 helpers; add sample_link only if FKs point at stages (leads keep varchar keys, no FK).
