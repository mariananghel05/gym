-- Nanometer schema: profiles, exercises, workouts, workout_items, sessions, set_logs.
-- Every table is protected by Row Level Security so a user only ever sees their own rows.

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  units text not null default 'kg' check (units in ('kg', 'lb')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- exercises (the user's exercise library)
-- ---------------------------------------------------------------------------
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  default_reps int not null default 10 check (default_reps >= 0),
  default_tempo_ms int not null default 2000 check (default_tempo_ms > 0),
  default_split_pct numeric not null default 0.5
    check (default_split_pct > 0 and default_split_pct < 1),
  default_weight numeric not null default 0 check (default_weight >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists exercises_user_idx on public.exercises (user_id);

-- ---------------------------------------------------------------------------
-- workouts + ordered items
-- ---------------------------------------------------------------------------
create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists workouts_user_idx on public.workouts (user_id);

create table if not exists public.workout_items (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  position int not null default 0,
  target_reps int not null default 10 check (target_reps >= 0),
  target_tempo_ms int not null default 2000 check (target_tempo_ms > 0),
  target_split_pct numeric not null default 0.5
    check (target_split_pct > 0 and target_split_pct < 1),
  target_weight numeric not null default 0 check (target_weight >= 0)
);
create index if not exists workout_items_workout_idx
  on public.workout_items (workout_id, position);

-- ---------------------------------------------------------------------------
-- sessions (a performed workout on a given day) + the performed sets
-- ---------------------------------------------------------------------------
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workout_id uuid references public.workouts (id) on delete set null,
  workout_name text,                 -- snapshot, survives workout rename/delete
  performed_at date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_date_idx
  on public.sessions (user_id, performed_at);

create table if not exists public.set_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id uuid references public.exercises (id) on delete set null,
  exercise_name text not null,       -- snapshot, survives exercise rename/delete
  reps int not null default 0 check (reps >= 0),
  tempo_ms int not null default 2000 check (tempo_ms > 0),
  split_pct numeric not null default 0.5,
  weight numeric not null default 0 check (weight >= 0),
  rating numeric not null default 0,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists set_logs_user_exercise_idx
  on public.set_logs (user_id, exercise_id);
create index if not exists set_logs_session_idx on public.set_logs (session_id);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.exercises enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_items enable row level security;
alter table public.sessions enable row level security;
alter table public.set_logs enable row level security;

create policy "own profile" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

create policy "own exercises" on public.exercises
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own workouts" on public.workouts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- workout_items inherit ownership from their parent workout
create policy "own workout_items" on public.workout_items
  for all
  using (
    exists (
      select 1 from public.workouts w
      where w.id = workout_id and w.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workouts w
      where w.id = workout_id and w.user_id = auth.uid()
    )
  );

create policy "own sessions" on public.sessions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own set_logs" on public.set_logs
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Auto-create a profile row when a new auth user signs up
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
