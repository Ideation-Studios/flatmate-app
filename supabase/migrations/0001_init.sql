-- FlatMate initial schema (draft, not yet applied).
-- Supabase Postgres with PostGIS for "near me" and pgvector for AI matching.
-- Apply with: supabase db push   (after supabase init / link)

create extension if not exists postgis;
create extension if not exists vector;

-- Profiles ---------------------------------------------------------------
create type user_role as enum ('seeker', 'lister');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  headline text,
  phone text unique,                 -- from phone OTP sign-in
  role user_role not null default 'seeker',
  budget int,                        -- monthly, rupees
  radius_km int not null default 5,
  area text,
  location geography(point, 4326),   -- seeker's preferred centre
  habits jsonb not null default '{}', -- {sleep, food, smoke, pets, work}
  work_email_verified boolean not null default false,
  embedding vector(768),             -- recomputed only when profile changes
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Listings ---------------------------------------------------------------
create type furnishing as enum ('Unfurnished', 'Semi furnished', 'Fully furnished');

create table listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles on delete cascade,
  household_id uuid,                 -- set when posted from a household vacancy
  title text not null,
  area text not null,
  location geography(point, 4326) not null,
  rent int not null,
  deposit int,
  rooms_free int not null default 1,
  furnishing furnishing,
  house_rules text[] not null default '{}',
  habits jsonb not null default '{}',
  costs_per_head jsonb,              -- {eb, wifi, groceries} from household records
  photos text[] not null default '{}', -- Supabase Storage paths
  is_active boolean not null default true,
  embedding vector(768),
  created_at timestamptz not null default now()
);
create index listings_location_idx on listings using gist (location);
create index listings_active_idx on listings (is_active);

-- Swipes and matches -----------------------------------------------------
create table swipes (
  swiper_id uuid not null references profiles on delete cascade,
  target_kind text not null check (target_kind in ('listing', 'profile')),
  target_id uuid not null,
  liked boolean not null,
  created_at timestamptz not null default now(),
  primary key (swiper_id, target_kind, target_id)
);

create table matches (
  id uuid primary key default gen_random_uuid(),
  seeker_id uuid not null references profiles on delete cascade,
  listing_id uuid not null references listings on delete cascade,
  score int,
  reason text,                       -- one-line AI explanation
  created_at timestamptz not null default now(),
  unique (seeker_id, listing_id)
);

-- Weekly AI quota (free tier 10 per week, unlimited on Plus)
create table ai_usage (
  profile_id uuid not null references profiles on delete cascade,
  week_start date not null,
  used int not null default 0,
  primary key (profile_id, week_start)
);

-- Households and expenses ------------------------------------------------
create table households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  area text,
  created_by uuid not null references profiles,
  created_at timestamptz not null default now()
);

alter table listings add constraint listings_household_fk
  foreign key (household_id) references households on delete set null;

create table members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households on delete cascade,
  profile_id uuid references profiles,  -- null until they install and sign in
  name text not null,
  phone text not null,
  upi_vpa text,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  unique (household_id, phone)
);

create type expense_category as enum ('rent', 'eb', 'wifi', 'groceries', 'gas', 'repairs', 'food_out', 'other');

create table expenses (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households on delete cascade,
  title text not null,
  amount numeric(12, 2) not null check (amount > 0),
  category expense_category not null default 'other',
  paid_by uuid not null references members,
  spent_on date not null default current_date,
  is_recurring boolean not null default false,
  created_by uuid references profiles,
  created_at timestamptz not null default now()
);
create index expenses_household_month_idx on expenses (household_id, spent_on);

-- One row per member who shares the expense. Equal splits are written out too,
-- so the month-end maths is a plain sum.
create table expense_splits (
  expense_id uuid not null references expenses on delete cascade,
  member_id uuid not null references members on delete cascade,
  share numeric(12, 2) not null check (share >= 0),
  primary key (expense_id, member_id)
);

-- Month-end paid / pending status per member
create table settlements (
  household_id uuid not null references households on delete cascade,
  month date not null,               -- first day of the month
  member_id uuid not null references members on delete cascade,
  amount numeric(12, 2) not null,
  paid_at timestamptz,
  primary key (household_id, month, member_id)
);

-- Row level security -----------------------------------------------------
alter table profiles enable row level security;
alter table listings enable row level security;
alter table swipes enable row level security;
alter table matches enable row level security;
alter table ai_usage enable row level security;
alter table households enable row level security;
alter table members enable row level security;
alter table expenses enable row level security;
alter table expense_splits enable row level security;
alter table settlements enable row level security;

create or replace function is_member(h uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where household_id = h and profile_id = auth.uid() and left_at is null);
$$;

create policy "profiles readable by signed-in users" on profiles for select to authenticated using (true);
create policy "own profile" on profiles for all to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "active listings readable" on listings for select to authenticated using (is_active or owner_id = auth.uid());
create policy "own listings" on listings for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "own swipes" on swipes for all to authenticated using (swiper_id = auth.uid()) with check (swiper_id = auth.uid());
create policy "own matches" on matches for select to authenticated
  using (seeker_id = auth.uid() or exists (select 1 from listings l where l.id = listing_id and l.owner_id = auth.uid()));
create policy "own ai usage" on ai_usage for select to authenticated using (profile_id = auth.uid());

create policy "household members" on households for all to authenticated using (is_member(id) or created_by = auth.uid()) with check (created_by = auth.uid() or is_member(id));
create policy "member rows" on members for all to authenticated using (is_member(household_id)) with check (is_member(household_id));
create policy "expense rows" on expenses for all to authenticated using (is_member(household_id)) with check (is_member(household_id));
create policy "split rows" on expense_splits for all to authenticated
  using (exists (select 1 from expenses e where e.id = expense_id and is_member(e.household_id)))
  with check (exists (select 1 from expenses e where e.id = expense_id and is_member(e.household_id)));
create policy "settlement rows" on settlements for all to authenticated using (is_member(household_id)) with check (is_member(household_id));

-- Nearby listings for the swipe feed ------------------------------------
create or replace function nearby_listings(lat double precision, lng double precision, radius_km int)
returns setof listings language sql stable as $$
  select * from listings
  where is_active
    and st_dwithin(location, st_makepoint(lng, lat)::geography, radius_km * 1000)
  order by location <-> st_makepoint(lng, lat)::geography;
$$;
