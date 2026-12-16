-- Manual rollback for 359_copilot_use_permission.sql
begin;
set local lock_timeout = '5s';

delete from public.tenant_role_permissions where permission_code = 'copilot.use';
delete from public.permission_registry where permission_code = 'copilot.use';

commit;
