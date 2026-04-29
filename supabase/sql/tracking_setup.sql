create extension if not exists pgcrypto;

create table if not exists public.tracking (
  order_id text primary key,
  current_location jsonb not null,
  path jsonb not null default '[]'::jsonb,
  destination jsonb not null,
  updated_at timestamptz not null default timezone('utc', now()),
  constraint tracking_path_is_array check (jsonb_typeof(path) = 'array'),
  constraint tracking_path_limit check (jsonb_array_length(path) <= 5)
);

create index if not exists tracking_updated_at_idx on public.tracking (updated_at desc);

create table if not exists public.order_assignments (
  order_id text primary key,
  customer_user_id uuid not null,
  delivery_user_id uuid not null,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.tracking enable row level security;
alter table public.order_assignments enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update on public.tracking to authenticated;
grant select on public.order_assignments to authenticated;

drop policy if exists "customer_can_read_tracking" on public.tracking;
create policy "customer_can_read_tracking"
on public.tracking
for select
to authenticated
using (
  exists (
    select 1
    from public.order_assignments assignment
    where assignment.order_id = tracking.order_id
      and assignment.customer_user_id = auth.uid()
  )
);

drop policy if exists "delivery_can_insert_tracking" on public.tracking;
create policy "delivery_can_insert_tracking"
on public.tracking
for insert
to authenticated
with check (
  exists (
    select 1
    from public.order_assignments assignment
    where assignment.order_id = tracking.order_id
      and assignment.delivery_user_id = auth.uid()
  )
);

drop policy if exists "delivery_can_update_tracking" on public.tracking;
create policy "delivery_can_update_tracking"
on public.tracking
for update
to authenticated
using (
  exists (
    select 1
    from public.order_assignments assignment
    where assignment.order_id = tracking.order_id
      and assignment.delivery_user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.order_assignments assignment
    where assignment.order_id = tracking.order_id
      and assignment.delivery_user_id = auth.uid()
  )
);

drop policy if exists "assigned_users_can_read_assignments" on public.order_assignments;
create policy "assigned_users_can_read_assignments"
on public.order_assignments
for select
to authenticated
using (
  customer_user_id = auth.uid() or delivery_user_id = auth.uid()
);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'tracking'
  ) then
    alter publication supabase_realtime add table public.tracking;
  end if;
end
$$;

comment on table public.tracking is 'Live delivery snapshot per order. Keeps only the latest rider position plus a 5-point path buffer.';
comment on table public.order_assignments is 'Security helper table used by RLS to map each order to its customer and delivery user.';
