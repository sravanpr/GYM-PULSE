-- ============================================================================
-- GymPulse Multi-Gym Admin PWA — Complete Supabase Schema & RLS Security
-- Paste this entire script into Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. GYMS (1 account = 1 gym, isolated via owner_id = auth.uid())
create table if not exists public.gyms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null,
  phone text default '',
  currency text not null default '₹',
  logo_url text,
  theme_color text not null default '#10B981',
  dark_mode boolean not null default false,
  whatsapp_template text not null default 'Hi {member_name}, your membership at {gym_name} expires on {expiry_date}. Balance due: {balance_due}. Reply or visit the desk to renew!',
  created_at timestamptz not null default now()
);

-- 2. BATCHES (Simple recurring workout slots / schedules)
create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  name text not null,
  start_time text not null default '06:00',
  end_time text not null default '08:00',
  trainer_name text default '',
  capacity integer not null default 30,
  created_at timestamptz not null default now()
);

-- 3. PLANS (Membership packages)
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  name text not null,
  duration_days integer not null check (duration_days > 0),
  price numeric(12,2) not null check (price >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. MEMBERS
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  batch_id uuid references public.batches(id) on delete set null,
  full_name text not null,
  phone text not null,
  photo_url text,
  join_date date not null default current_date,
  notes text default '',
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. SUBSCRIPTIONS (Membership cycles & expiry tracking)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  plan_id uuid references public.plans(id) on delete set null,
  plan_name text not null,
  start_date date not null,
  end_date date not null,
  plan_price numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  amount_paid numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

-- 6. TRANSACTIONS (Unified Income & Expense Ledger)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  type text not null check (type in ('INCOME', 'EXPENSE')),
  category text not null,
  amount numeric(12,2) not null check (amount >= 0),
  payment_mode text not null default 'UPI',
  transaction_date date not null default current_date,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  member_id uuid references public.members(id) on delete set null,
  notes text default '',
  created_at timestamptz not null default now()
);

-- Indexes for fast multi-gym filtering
create index if not exists idx_batches_gym on public.batches(gym_id);
create index if not exists idx_plans_gym on public.plans(gym_id);
create index if not exists idx_members_gym on public.members(gym_id);
create index if not exists idx_subscriptions_gym_member on public.subscriptions(gym_id, member_id, end_date desc);
create index if not exists idx_transactions_gym_date on public.transactions(gym_id, transaction_date desc);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — Multi-Gym Isolation
-- ============================================================================
alter table public.gyms enable row level security;
alter table public.batches enable row level security;
alter table public.plans enable row level security;
alter table public.members enable row level security;
alter table public.subscriptions enable row level security;
alter table public.transactions enable row level security;

-- Helper function to look up the current logged-in user's gym_id
create or replace function public.my_gym_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.gyms where owner_id = auth.uid() limit 1;
$$;

-- Policies for gyms
drop policy if exists "Owners manage own gym" on public.gyms;
create policy "Owners manage own gym" on public.gyms
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Policies for batches
drop policy if exists "Owners manage own batches" on public.batches;
create policy "Owners manage own batches" on public.batches
  for all using (gym_id = public.my_gym_id()) with check (gym_id = public.my_gym_id());

-- Policies for plans
drop policy if exists "Owners manage own plans" on public.plans;
create policy "Owners manage own plans" on public.plans
  for all using (gym_id = public.my_gym_id()) with check (gym_id = public.my_gym_id());

-- Policies for members
drop policy if exists "Owners manage own members" on public.members;
create policy "Owners manage own members" on public.members
  for all using (gym_id = public.my_gym_id()) with check (gym_id = public.my_gym_id());

-- Policies for subscriptions
drop policy if exists "Owners manage own subscriptions" on public.subscriptions;
create policy "Owners manage own subscriptions" on public.subscriptions
  for all using (gym_id = public.my_gym_id()) with check (gym_id = public.my_gym_id());

-- Policies for transactions
drop policy if exists "Owners manage own transactions" on public.transactions;
create policy "Owners manage own transactions" on public.transactions
  for all using (gym_id = public.my_gym_id()) with check (gym_id = public.my_gym_id());

-- ============================================================================
-- STORAGE BUCKET FOR GYM LOGOS & MEMBER PHOTOS
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('gym-assets', 'gym-assets', true)
on conflict (id) do nothing;

drop policy if exists "Public can read gym assets" on storage.objects;
create policy "Public can read gym assets" on storage.objects
  for select using (bucket_id = 'gym-assets');

drop policy if exists "Gym owners upload to own folder" on storage.objects;
create policy "Gym owners upload to own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'gym-assets'
    and (storage.foldername(name))[1] = (public.my_gym_id())::text
  );

drop policy if exists "Gym owners update own folder" on storage.objects;
create policy "Gym owners update own folder" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'gym-assets'
    and (storage.foldername(name))[1] = (public.my_gym_id())::text
  );

drop policy if exists "Gym owners delete own folder" on storage.objects;
create policy "Gym owners delete own folder" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'gym-assets'
    and (storage.foldername(name))[1] = (public.my_gym_id())::text
  );
