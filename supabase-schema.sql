create table if not exists public.feel_monaco_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.feel_monaco_state enable row level security;

drop policy if exists "Feel Monaco state read" on public.feel_monaco_state;
drop policy if exists "Feel Monaco state insert" on public.feel_monaco_state;
drop policy if exists "Feel Monaco state update" on public.feel_monaco_state;

create policy "Feel Monaco state read"
on public.feel_monaco_state
for select
to anon, authenticated
using (id = 'main');

create policy "Feel Monaco state insert"
on public.feel_monaco_state
for insert
to anon, authenticated
with check (id = 'main');

create policy "Feel Monaco state update"
on public.feel_monaco_state
for update
to anon, authenticated
using (id = 'main')
with check (id = 'main');

insert into public.feel_monaco_state (id, data)
values ('main', '{"theme":"light","products":[],"orders":[],"movements":[]}'::jsonb)
on conflict (id) do nothing;
