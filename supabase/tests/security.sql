-- Execute with a postgres/admin connection against an ISOLATED test project.
-- Example: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/security.sql
-- This test creates fictitious auth users, switches roles and rolls back every change.
-- Apply every migration, including 202612190001_testing_limits.sql, first.
-- It has not been executed automatically. Never run against a project serving users.
begin;

do $$
begin
  if exists(select 1 from public.global_usage where usage_day=(now() at time zone 'UTC')::date and count>0)
    or exists(select 1 from public.live_lease where expires_at>now()) then
    raise exception 'Use an isolated project with no reservations today and no active lease';
  end if;
end;
$$;

create function pg_temp.assert_true(actual boolean, explanation text)
returns void language plpgsql as $$
begin
  if actual is distinct from true then raise exception 'ASSERTION FAILED: %', explanation; end if;
end;
$$;
create function pg_temp.expect_error(statement text, expected text)
returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when others then
    if sqlstate=expected or position(expected in sqlerrm)>0 then return; end if;
    raise exception 'Expected %, received %: %', expected,sqlstate,sqlerrm;
  end;
  raise exception 'Expected failure %, but statement succeeded: %', expected,statement;
end;
$$;
grant usage on schema pg_temp to authenticated,anon;
grant execute on function pg_temp.assert_true(boolean,text),pg_temp.expect_error(text,text) to authenticated,anon;

insert into auth.users(id,aud,role,email,created_at,updated_at)
select ('10000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,
  'authenticated','authenticated','security-fixture-'||n||'@example.test',now(),now()
from generate_series(1,6) as n;

insert into public.practices(id,user_id,job_text,level,skills,plan)
values
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001',repeat('Fictional public job description. ',3),'basic','["Communication"]','{"title":"Fixture one","competencies":["Communication"],"questions":["Explain a fictional scenario.","How would you verify the result?"]}'),
 ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002',repeat('Fictional public job description. ',3),'basic','["Communication"]','{"title":"Fixture two","competencies":["Communication"],"questions":["Explain a fictional scenario.","How would you verify the result?"]}');

set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
select pg_temp.assert_true((select count(*)=1 from public.practices),'Owner sees only the own fixture');
select pg_temp.assert_true(not exists(select 1 from public.practices where id='20000000-0000-4000-8000-000000000002'),'Other owner is hidden');
do $$
declare affected integer;
begin
  delete from public.practices where id='20000000-0000-4000-8000-000000000002';
  get diagnostics affected=row_count;
  perform pg_temp.assert_true(affected=0,'Cannot delete another owner practice');
end;
$$;
select pg_temp.expect_error('select * from public.daily_usage','42501');
select pg_temp.expect_error('select * from public.global_usage','42501');
select pg_temp.expect_error('select * from public.live_lease','42501');
select pg_temp.expect_error($q$update public.practices set status='ready'$q$,'42501');
select pg_temp.expect_error($q$select public.begin_finish('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','[]')$q$,'42501');
select pg_temp.expect_error($q$select public.confirm_practice('20000000-0000-4000-8000-000000000002')$q$,'PRACTICE_NOT_READY');
select pg_temp.expect_error($q$select public.reserve_live('20000000-0000-4000-8000-000000000002')$q$,'PRACTICE_NOT_FOUND');

-- Direct PostgREST callers cannot bypass the application's validation.
select pg_temp.expect_error($q$select public.reserve_practice(repeat('Fictional public job description. ',3),'basic','{"nested":"object"}')$q$,'INVALID_INPUT');
select pg_temp.expect_error($q$select public.reserve_practice(repeat('Fictional public job description. ',3),'basic','[{"nested":"object"}]')$q$,'INVALID_INPUT');
select pg_temp.expect_error($q$select public.reserve_practice(repeat('Fictional public job description. ',3),'basic',jsonb_build_array(repeat('x',61)))$q$,'INVALID_INPUT');
select pg_temp.expect_error($q$select public.reserve_practice(repeat('Fictional public job description. ',3),'basic','[]')$q$,'INVALID_INPUT');
select pg_temp.expect_error($q$select public.reserve_practice('short','basic','["SQL"]')$q$,'INVALID_INPUT');
select pg_temp.expect_error($q$select public.reserve_practice(repeat('Fictional public job description. ',3),'unknown','["SQL"]')$q$,'INVALID_INPUT');

select set_config('test.deleted_practice',public.reserve_practice(repeat('Fictional public job description. ',3),'basic','["SQL"]')::text,true);
delete from public.practices where id=current_setting('test.deleted_practice')::uuid;
select pg_temp.assert_true(not exists(select 1 from public.practices where id=current_setting('test.deleted_practice')::uuid),'Owner can delete own draft');
select public.reserve_practice(repeat('Fictional public job description. ',3),'basic','["SQL"]');
select public.reserve_practice(repeat('Fictional public job description. ',3),'basic','["SQL"]');
select pg_temp.expect_error($q$select public.reserve_practice(repeat('Fictional public job description. ',3),'basic','["SQL"]')$q$,'USER_QUOTA_EXHAUSTED');

reset role;
select pg_temp.assert_true((select count=3 from public.daily_usage where user_id='10000000-0000-4000-8000-000000000001' and usage_day=(now() at time zone 'UTC')::date),'Three reservations are allowed; deletion does not refund the user quota');
select pg_temp.assert_true((select count=3 from public.global_usage where usage_day=(now() at time zone 'UTC')::date),'Invalid attempts do not consume global quota');
select pg_temp.assert_true(exists(select 1 from public.practices where id='20000000-0000-4000-8000-000000000002'),'Other fixture survived attempted deletion');

set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
select set_config('test.live_practice',public.reserve_practice(repeat('Fictional public job description. ',3),'intermediate','["Communication"]')::text,true);
select pg_temp.expect_error($q$select public.confirm_practice(current_setting('test.live_practice')::uuid)$q$,'PRACTICE_NOT_READY');
reset role;
update public.practices set plan='{"title":"Fictional interview","competencies":["Communication"],"questions":["Explain a fictional scenario.","How would you verify the result?"]}' where id=current_setting('test.live_practice')::uuid;

set local role authenticated;
select pg_temp.assert_true(public.confirm_practice(current_setting('test.live_practice')::uuid),'Confirm a prepared draft');
select pg_temp.expect_error($q$select public.confirm_practice(current_setting('test.live_practice')::uuid)$q$,'PRACTICE_NOT_READY');
select pg_temp.assert_true(public.reserve_live(current_setting('test.live_practice')::uuid),'Reserve the first live connection');
select pg_temp.expect_error($q$select public.reserve_live(current_setting('test.live_practice')::uuid)$q$,'LIVE_ALREADY_STARTED_OR_NOT_READY');
do $$
declare affected integer;
begin
  delete from public.practices where id=current_setting('test.live_practice')::uuid;
  get diagnostics affected=row_count;
  perform pg_temp.assert_true(affected=0,'An active practice cannot be deleted');
end;
$$;
select public.release_live(current_setting('test.live_practice')::uuid);
select pg_temp.expect_error($q$select public.confirm_practice(current_setting('test.live_practice')::uuid)$q$,'PRACTICE_NOT_READY');
select pg_temp.expect_error($q$select public.reserve_live(current_setting('test.live_practice')::uuid)$q$,'LIVE_ALREADY_STARTED_OR_NOT_READY');
reset role;
select pg_temp.assert_true((select expires_at>now() from public.live_lease where singleton),'Early release preserves the provider credential lease');
select pg_temp.assert_true((select expires_at=now()+interval '330 seconds' from public.live_lease where singleton),'Lease covers a five-minute token with thirty seconds of margin');

set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
select set_config('test.waiting_practice',public.reserve_practice(repeat('Fictional public job description. ',3),'basic','["Communication"]')::text,true);
reset role;
update public.practices set plan='{"title":"Waiting fixture"}',status='ready' where id=current_setting('test.waiting_practice')::uuid;
set local role authenticated;
select pg_temp.expect_error($q$select public.reserve_live(current_setting('test.waiting_practice')::uuid)$q$,'LIVE_BUSY');

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000006',true);
select pg_temp.expect_error($q$select public.reserve_practice(repeat('Fictional public job description. ',3),'basic','["Communication"]')$q$,'GLOBAL_QUOTA_EXHAUSTED');
reset role;
select pg_temp.assert_true((select count=5 from public.global_usage where usage_day=(now() at time zone 'UTC')::date),'Global quota remains five after rejected sixth reservation');

set local role anon;
select set_config('request.jwt.claim.sub','',true);
select pg_temp.expect_error('select * from public.practices','42501');
select pg_temp.expect_error($q$select public.reserve_practice(repeat('Fictional public job description. ',3),'basic','["Communication"]')$q$,'42501');
select pg_temp.expect_error($q$select public.confirm_practice('20000000-0000-4000-8000-000000000001')$q$,'42501');
select pg_temp.expect_error($q$select public.reserve_live('20000000-0000-4000-8000-000000000001')$q$,'42501');
reset role;

-- This script is sequential. Separately exercise two parallel connections to
-- reserve_practice and reserve_live and verify that the second request is rejected.
-- OAuth, Gemini token expiration and browser disconnects require integration tests.
select 'Security assertions passed; rolling back fixtures and counters.' as result;
rollback;
