-- Ensure the app DB login can SET ROLE bluearm_app and that bluearm_app can use public.
-- Safe to re-run. Does not enable SAMPLE_GUARD_ENABLED by itself.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'bluearm_app') then
    create role bluearm_app nologin nobypassrls;
  end if;
end $$;

grant usage on schema public to bluearm_app;
grant select, insert, update, delete on all tables in schema public to bluearm_app;
grant usage, select on all sequences in schema public to bluearm_app;
grant execute on all functions in schema public to bluearm_app;

alter default privileges in schema public grant select, insert, update, delete on tables to bluearm_app;
alter default privileges in schema public grant usage, select on sequences to bluearm_app;
alter default privileges in schema public grant execute on functions to bluearm_app;

-- Membership for common Supabase / pooler login names (ignore if role missing).
do $$
declare
  r text;
begin
  foreach r in array array['postgres', 'authenticator', current_user]
  loop
    begin
      execute format('grant bluearm_app to %I', r);
    exception when undefined_object then
      null;
    when others then
      null;
    end;
  end loop;
end $$;
