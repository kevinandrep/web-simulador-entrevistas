-- Run once in Supabase SQL Editor or through supabase db push.
create table public.practices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft','ready','live','completed','interrupted')),
  job_text text not null check (char_length(job_text) between 40 and 6000),
  level text not null check (level in ('basic','intermediate','advanced')),
  skills jsonb not null default '[]'::jsonb,
  plan jsonb,
  transcript jsonb not null default '[]'::jsonb,
  feedback jsonb,
  feedback_status text not null default 'pending' check (feedback_status in ('pending','generating','completed','failed')),
  feedback_attempts integer not null default 0 check (feedback_attempts between 0 and 2),
  feedback_started_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index practices_owner_created on public.practices(user_id, created_at desc);

-- Independent counters deliberately survive deletion of an individual practice.
create table public.daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_day date not null,
  count integer not null default 0,
  primary key (user_id, usage_day)
);
create table public.global_usage (
  usage_day date primary key,
  count integer not null default 0
);
create table public.live_lease (
  singleton boolean primary key default true check (singleton),
  practice_id uuid references public.practices(id) on delete set null,
  expires_at timestamptz not null default '-infinity'
);
insert into public.live_lease(singleton) values (true);

alter table public.practices enable row level security;
alter table public.daily_usage enable row level security;
alter table public.global_usage enable row level security;
alter table public.live_lease enable row level security;
create policy "Owners read practices" on public.practices for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners delete finished practices" on public.practices for delete to authenticated using ((select auth.uid()) = user_id and status not in ('live'));
revoke all on public.practices, public.daily_usage, public.global_usage, public.live_lease from anon, authenticated;
grant select, delete on public.practices to authenticated;
grant all on public.practices, public.daily_usage, public.global_usage, public.live_lease to service_role;

create function public.reserve_practice(p_job_text text, p_level text, p_skills jsonb)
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
  -- RPCs are callable directly through PostgREST, outside the Next.js validators.
  if jsonb_array_length(p_skills) not between 1 and 8
    or octet_length(p_skills::text) > 4096
    or exists (
      select 1 from jsonb_array_elements(p_skills) as item(value)
      where jsonb_typeof(value) <> 'string'
        or char_length(btrim(value #>> '{}')) not between 2 and 60
    ) then raise exception 'INVALID_INPUT'; end if;
  -- The global lock serializes reservations across users and server instances.
  insert into public.global_usage(usage_day) values(v_day) on conflict do nothing;
  perform 1 from public.global_usage where usage_day = v_day for update;
  insert into public.daily_usage(user_id, usage_day) values(v_user, v_day) on conflict do nothing;
  if (select count from public.global_usage where usage_day = v_day) >= 5 then raise exception 'GLOBAL_QUOTA_EXHAUSTED'; end if;
  if (select count from public.daily_usage where user_id = v_user and usage_day = v_day) >= 1 then raise exception 'USER_QUOTA_EXHAUSTED'; end if;
  insert into public.practices(user_id,job_text,level,skills) values(v_user,p_job_text,p_level,p_skills) returning id into v_id;
  update public.global_usage set count = count + 1 where usage_day = v_day;
  update public.daily_usage set count = count + 1 where user_id = v_user and usage_day = v_day;
  return v_id;
end;
$$;

create function public.reserve_live(p_practice_id uuid)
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
  -- Includes handshake time; provider credential must expire within this lease.
  update public.live_lease set practice_id=p_practice_id,expires_at=now()+interval '200 seconds' where singleton=true;
  return true;
end;
$$;

create function public.confirm_practice(p_practice_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  update public.practices set status='ready',updated_at=now()
    where id=p_practice_id and user_id=auth.uid() and status='draft'
      and plan is not null and jsonb_typeof(plan)='object';
  if not found then raise exception 'PRACTICE_NOT_READY'; end if;
  return true;
end;
$$;

create function public.release_live(p_practice_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists(select 1 from public.practices where id=p_practice_id and user_id=auth.uid()) then raise exception 'PRACTICE_NOT_FOUND'; end if;
  -- Keep the lease until the provider credential has expired, including when
  -- the browser claims to have disconnected. The browser is not trusted.
  update public.practices set status='interrupted',updated_at=now() where id=p_practice_id and status='live';
end;
$$;

-- Server-only feedback claim; its caller verifies ownership before invocation.
create function public.begin_finish(p_practice_id uuid, p_user_id uuid, p_transcript jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_practice public.practices;
begin
  select * into v_practice from public.practices where id=p_practice_id and user_id=p_user_id for update;
  if not found then raise exception 'PRACTICE_NOT_FOUND'; end if;
  if v_practice.status not in ('live','interrupted','completed') then raise exception 'INTERVIEW_NOT_STARTED'; end if;
  if v_practice.feedback_status='completed' then return false; end if;
  if v_practice.feedback_status='generating' and v_practice.feedback_started_at > now()-interval '90 seconds' then raise exception 'FEEDBACK_BUSY'; end if;
  if v_practice.feedback_attempts >= 2 then raise exception 'FEEDBACK_LIMIT'; end if;
  if jsonb_typeof(p_transcript) <> 'array' or octet_length(p_transcript::text)>65536 then raise exception 'INVALID_TRANSCRIPT'; end if;
  update public.practices set transcript=case when feedback_attempts=0 then p_transcript else transcript end,
    feedback_status='generating',feedback_attempts=feedback_attempts+1,feedback_started_at=now(),status='interrupted',updated_at=now() where id=p_practice_id;
  -- Leave the lease until its original expiry. Releasing it early could admit another
  -- session while an untrusted client is still connected with a valid credential.
  return true;
end;
$$;

revoke all on function public.reserve_practice(text,text,jsonb) from public,anon;
revoke all on function public.reserve_live(uuid) from public,anon;
revoke all on function public.confirm_practice(uuid) from public,anon;
revoke all on function public.release_live(uuid) from public,anon;
revoke all on function public.begin_finish(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.reserve_practice(text,text,jsonb),public.reserve_live(uuid),public.release_live(uuid),public.confirm_practice(uuid) to authenticated;
grant execute on function public.begin_finish(uuid,uuid,jsonb) to service_role;
