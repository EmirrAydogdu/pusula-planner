begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  "fullName" text not null default '' check (length("fullName") <= 100),
  "timeZone" text not null default 'Europe/Istanbul',
  "weekStartsOn" integer not null default 1 check ("weekStartsOn" in (0, 1))
);
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 200),
  color text not null default '#22765c' check (color ~ '^#[0-9a-fA-F]{6}$'),
  icon text not null default 'target' check (length(icon) between 1 and 40),
  description text not null default '' check (length(description) <= 5000),
  "isArchived" boolean not null default false,
  "createdAt" timestamptz not null default now(),
  unique ("userId", id)
);
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  description text not null default '' check (length(description) <= 5000),
  "categoryId" uuid,
  "parentGoalId" uuid,
  "startsOn" date,
  "endsOn" date,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed', 'cancelled')),
  type text not null default 'completion' check (type in ('completion', 'numeric', 'tasks')),
  "startValue" double precision not null default 0,
  "currentValue" double precision not null default 0,
  "targetValue" double precision not null default 100,
  unit text not null default '' check (length(unit) <= 40),
  "createdAt" timestamptz not null default now(),
  unique ("userId", id),
  foreign key ("userId", "categoryId") references public.categories("userId", id) on delete set null ("categoryId"),
  foreign key ("userId", "parentGoalId") references public.goals("userId", id) on delete cascade,
  check ("parentGoalId" is distinct from id),
  check ("endsOn" is null or "startsOn" is null or "endsOn" >= "startsOn"),
  check ("startValue" > '-Infinity'::float8 and "startValue" < 'Infinity'::float8 and "currentValue" > '-Infinity'::float8 and "currentValue" < 'Infinity'::float8 and "targetValue" > '-Infinity'::float8 and "targetValue" < 'Infinity'::float8),
  check (type <> 'numeric' or ("targetValue" > "startValue" and "currentValue" >= "startValue"))
);
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  description text not null default '' check (length(description) <= 5000),
  "categoryId" uuid,
  "goalId" uuid,
  "parentTaskId" uuid,
  "startsAt" timestamptz,
  "endsAt" timestamptz,
  "allDay" boolean not null default false,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed', 'cancelled')),
  "targetValue" double precision,
  position integer not null default 0 check (position >= 0),
  "createdAt" timestamptz not null default now(),
  unique ("userId", id),
  foreign key ("userId", "categoryId") references public.categories("userId", id) on delete set null ("categoryId"),
  foreign key ("userId", "goalId") references public.goals("userId", id) on delete cascade,
  foreign key ("userId", "parentTaskId") references public.tasks("userId", id) on delete cascade,
  check ("parentTaskId" is distinct from id),
  check ("endsAt" is null or "startsAt" is null or "endsAt" >= "startsAt"),
  check ("targetValue" is null or ("targetValue" >= 0 and "targetValue" < 'Infinity'::float8))
);

create index categories_owner_idx on public.categories("userId");
create index goals_owner_idx on public.goals("userId");
create index goals_category_idx on public.goals("userId", "categoryId");
create index goals_parent_idx on public.goals("userId", "parentGoalId");
create index tasks_owner_date_idx on public.tasks("userId", "startsAt");
create index tasks_category_idx on public.tasks("userId", "categoryId");
create index tasks_goal_idx on public.tasks("userId", "goalId");
create index tasks_parent_idx on public.tasks("userId", "parentTaskId");

create function public.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, "fullName") values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.create_profile();
insert into public.profiles(id, "fullName") select id, left(coalesce(raw_user_meta_data ->> 'full_name', ''), 100) from auth.users on conflict (id) do nothing;

create function public.validate_profile() returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists(select 1 from pg_catalog.pg_timezone_names where name = new."timeZone") then
    raise exception 'Invalid time zone' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger validate_profile before insert or update on public.profiles for each row execute procedure public.validate_profile();

create function public.validate_hierarchy() returns trigger language plpgsql set search_path = '' as $$
declare cycle_found boolean; parent_goal uuid;
begin
  -- Serialize hierarchy edits for this owner to prevent concurrent cycles.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new."userId"::text, 0));
  if tg_table_name = 'goals' then
    if new."parentGoalId" is not null then
      with recursive ancestors as (
      select id, "parentGoalId" from public.goals where id = new."parentGoalId" and "userId" = new."userId"
      union
      select g.id, g."parentGoalId" from public.goals g join ancestors a on g.id = a."parentGoalId" where g."userId" = new."userId"
    ) select exists(select 1 from ancestors where id = new.id) into cycle_found;
      if cycle_found then raise exception 'Goal cycle' using errcode = '23514'; end if;
    end if;
  elsif tg_table_name = 'tasks' then
    if new."parentTaskId" is not null then
      select "goalId" into parent_goal from public.tasks where id = new."parentTaskId" and "userId" = new."userId";
      if parent_goal is distinct from new."goalId" then raise exception 'Parent goal mismatch' using errcode = '23514'; end if;
      with recursive ancestors as (
        select id, "parentTaskId" from public.tasks where id = new."parentTaskId" and "userId" = new."userId"
        union
        select t.id, t."parentTaskId" from public.tasks t join ancestors a on t.id = a."parentTaskId" where t."userId" = new."userId"
      ) select exists(select 1 from ancestors where id = new.id) into cycle_found;
      if cycle_found then raise exception 'Task cycle' using errcode = '23514'; end if;
    end if;
    if tg_op = 'UPDATE' and old."goalId" is distinct from new."goalId" and exists(select 1 from public.tasks where "parentTaskId" = new.id and "userId" = new."userId") then
      raise exception 'Move child tasks before changing goal' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
create trigger validate_goal_hierarchy before insert or update on public.goals for each row execute procedure public.validate_hierarchy();
create trigger validate_task_hierarchy before insert or update on public.tasks for each row execute procedure public.validate_hierarchy();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.goals enable row level security;
alter table public.tasks enable row level security;

revoke all on public.profiles, public.categories, public.goals, public.tasks from anon, authenticated;
grant select, insert, update, delete on public.profiles, public.categories, public.goals, public.tasks to authenticated;
create policy profiles_select on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy profiles_insert on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy profiles_update on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
-- Profile deletion is performed only through account administration, not the client.
create policy categories_select on public.categories for select to authenticated using ((select auth.uid()) = "userId");
create policy categories_insert on public.categories for insert to authenticated with check ((select auth.uid()) = "userId");
create policy categories_update on public.categories for update to authenticated using ((select auth.uid()) = "userId") with check ((select auth.uid()) = "userId");
create policy categories_delete on public.categories for delete to authenticated using ((select auth.uid()) = "userId");
create policy goals_select on public.goals for select to authenticated using ((select auth.uid()) = "userId");
create policy goals_insert on public.goals for insert to authenticated with check ((select auth.uid()) = "userId");
create policy goals_update on public.goals for update to authenticated using ((select auth.uid()) = "userId") with check ((select auth.uid()) = "userId");
create policy goals_delete on public.goals for delete to authenticated using ((select auth.uid()) = "userId");
create policy tasks_select on public.tasks for select to authenticated using ((select auth.uid()) = "userId");
create policy tasks_insert on public.tasks for insert to authenticated with check ((select auth.uid()) = "userId");
create policy tasks_update on public.tasks for update to authenticated using ((select auth.uid()) = "userId") with check ((select auth.uid()) = "userId");
create policy tasks_delete on public.tasks for delete to authenticated using ((select auth.uid()) = "userId");

create function public.reorder_tasks(task_ids uuid[]) returns void language plpgsql security invoker set search_path = '' as $$
declare owner_id uuid := auth.uid(); expected_goal uuid; expected_parent uuid;
begin
  if owner_id is null then raise exception 'Not authenticated' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner_id::text, 0));
  if coalesce(cardinality(task_ids), 0) = 0 then return; end if;
  if cardinality(task_ids) <> (select count(distinct id) from unnest(task_ids) id) then raise exception 'Duplicate tasks' using errcode = '23514'; end if;
  if (select count(*) from public.tasks where "userId" = owner_id and id = any(task_ids)) <> cardinality(task_ids) then raise exception 'Invalid tasks' using errcode = '42501'; end if;
  select "goalId", "parentTaskId" into expected_goal, expected_parent from public.tasks where id = task_ids[1] and "userId" = owner_id;
  if exists(select 1 from public.tasks where id = any(task_ids) and ("goalId" is distinct from expected_goal or "parentTaskId" is distinct from expected_parent)) then raise exception 'Tasks must be siblings' using errcode = '23514'; end if;
  update public.tasks t set position = ordered.ordinality::integer - 1 from unnest(task_ids) with ordinality as ordered(id, ordinality) where t.id = ordered.id and t."userId" = owner_id;
end;
$$;
revoke all on function public.create_profile(), public.validate_profile(), public.validate_hierarchy() from public, anon, authenticated;
revoke all on function public.reorder_tasks(uuid[]) from public, anon;
grant execute on function public.reorder_tasks(uuid[]) to authenticated;
commit;
