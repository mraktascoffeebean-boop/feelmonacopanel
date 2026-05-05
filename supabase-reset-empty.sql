insert into public.feel_monaco_state (id, data, updated_at)
values (
  'main',
  '{"theme":"light","products":[],"orders":[],"movements":[]}'::jsonb,
  now()
)
on conflict (id) do update
set
  data = excluded.data,
  updated_at = now();
