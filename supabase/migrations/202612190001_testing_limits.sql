-- Apply after 202612150001_initial.sql. Changes limits without deleting history
-- or resetting today's counters. Safe to reapply with CREATE OR REPLACE.
begin;

create or replace function public.reserve_practice(p_job_text text, p_level text, p_skills jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_day date := (now() at time zone 'UTC')::date;
  v_id uuid;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_job_text is null or char_length(btrim(p_job_text)) not between 40 and 6000
    or p_level is null or p_level not in ('basic','intermediate','advanced')
    or p_skills is null or jsonb_typeof(p_skills) <> 'array'
    then raise exception 'INVALID_INPUT'; end if;
  if jsonb_array_length(p_skills) not between 1 and 8
    or octet_length(p_skills::text) > 4096
    or exists (
      select 1 from jsonb_array_elements(p_skills) as item(value)
      where jsonb_typeof(value) <> 'string'
        or char_length(btrim(value #>> '{}')) not between 2 and 60
    ) then raise exception 'INVALID_INPUT'; end if;

  -- Serialize global and per-user reservations across server instances.
  insert into public.global_usage(usage_day) values(v_day) on conflict do nothing;
  perform 1 from public.global_usage where usage_day = v_day for update;
  insert into public.daily_usage(user_id, usage_day) values(v_user, v_day) on conflict do nothing;
  if (select count from public.global_usage where usage_day = v_day) >= 5 then raise exception 'GLOBAL_QUOTA_EXHAUSTED'; end if;
  if (select count from public.daily_usage where user_id = v_user and usage_day = v_day) >= 3 then raise exception 'USER_QUOTA_EXHAUSTED'; end if;
  insert into public.practices(user_id,job_text,level,skills) values(v_user,p_job_text,p_level,p_skills) returning id into v_id;
  update public.global_usage set count = count + 1 where usage_day = v_day;
  update public.daily_usage set count = count + 1 where user_id = v_user and usage_day = v_day;
  return v_id;
end;
$$;

create or replace function public.reserve_live(p_practice_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_practice public.practices;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  perform 1 from public.live_lease where singleton = true for update;
  select * into v_practice from public.practices where id=p_practice_id and user_id=auth.uid() for update;
  if not found then raise exception 'PRACTICE_NOT_FOUND'; end if;
  if v_practice.status <> 'ready' then raise exception 'LIVE_ALREADY_STARTED_OR_NOT_READY'; end if;
  if exists(select 1 from public.live_lease where singleton=true and expires_at > now()) then raise exception 'LIVE_BUSY'; end if;
  update public.practices set status='live',updated_at=now() where id=p_practice_id;
  -- Five-minute credential plus 30 seconds of margin. Early browser disconnects
  -- must not release this lease while the provider token can still be valid.
  update public.live_lease set practice_id=p_practice_id,expires_at=now()+interval '330 seconds' where singleton=true;
  return true;
end;
$$;

revoke all on function public.reserve_practice(text,text,jsonb), public.reserve_live(uuid) from public,anon;
grant execute on function public.reserve_practice(text,text,jsonb), public.reserve_live(uuid) to authenticated;

commit;
