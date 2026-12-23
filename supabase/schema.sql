create table profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  birth_date date not null,
  sex text not null check (sex in ('male','female')),
  height_cm numeric not null check (height_cm between 100 and 250),
  goal text not null check (goal in ('bulky','lean','thin')),
  level text not null, activity numeric not null, gym_days int not null,
  equipment text[] default '{}', injuries text, diet text,
  plan jsonb not null default '{}'
);
create table workouts (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  started_at timestamptz not null, ended_at timestamptz,
  met numeric, kcal int, gym_water_ml int default 0,
  unique (id, user_id)
);
create table sets (
  id uuid primary key,
  user_id uuid not null default auth.uid(),
  workout_id uuid not null, exercise_id text not null,
  set_no int not null, reps int not null, kg numeric not null default 0,
  foreign key (workout_id, user_id) references workouts (id, user_id) on delete cascade
);
create table weights (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kg numeric not null check (kg between 25 and 350),
  tag text not null check (tag in ('morning','before','after')),
  workout_id uuid, measured_at timestamptz not null default now(),
  foreign key (workout_id, user_id) references workouts (id, user_id) on delete cascade
);
create table meals (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null, kcal int not null, protein numeric, carbs numeric, fat numeric,
  eaten_at timestamptz not null default now()
);
create table water (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ml int not null check (ml > 0), logged_at timestamptz not null default now()
);
create table chats (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null, created_at timestamptz not null default now()
);
create table ai_usage (
  user_id uuid references auth.users on delete cascade,
  day date default current_date, calls int not null default 0,
  primary key (user_id, day)
);

do $$ declare t text; begin
  foreach t in array array['profiles','workouts','sets','weights','meals','water','chats'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy own on %I for all to authenticated
      using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
alter table ai_usage enable row level security; -- no policy: only the server can use it

create function use_ai(uid uuid) returns boolean language sql as $$
  insert into ai_usage as a (user_id, calls) values (uid, 1)
  on conflict (user_id, day) do update set calls = a.calls + 1 where a.calls < 50
  returning true
$$;
revoke execute on function use_ai from public, anon, authenticated;
grant execute on function use_ai to service_role;

create index on workouts (user_id, started_at);
create index on sets (user_id, workout_id);
create index on weights (user_id, measured_at);
create index on meals (user_id, eaten_at);
create index on water (user_id, logged_at);
create index on chats (user_id, created_at);

-- New Supabase projects do not grant table access automatically.
grant select, insert, update, delete on profiles, workouts, sets, weights, meals, water, chats to authenticated;
grant select, insert, update on ai_usage to service_role;
