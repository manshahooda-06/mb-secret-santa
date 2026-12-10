-- Run in Supabase: SQL editor > New query > paste > Run.
create table groups (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  exchange_date date,
  price_cap int,
  admin_hash text not null,                 -- sha256 of the admin token
  status text not null default 'open' check (status in ('open','drawn')),
  exclusions jsonb not null default '[]',   -- [["memberIdA","memberIdB"], ...] never paired
  created_at timestamptz not null default now()
);
create table members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  name text not null,
  color text not null,
  pin_hash text not null,                   -- bcrypt; the admin can never read it
  pin_changed boolean not null default false,
  pin_reset boolean not null default false,
  fails int not null default 0,
  locked_until timestamptz,
  revealed boolean not null default false,
  unique (group_id, name)
);
create table questions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  position int not null,
  prompt text not null,
  required boolean not null default false,
  options jsonb not null default '[]',
  allow_other boolean not null default false
);
create table answers (
  member_id uuid not null references members on delete cascade,
  question_id uuid not null references questions on delete cascade,
  body text not null default '',
  updated_at timestamptz not null default now(),
  primary key (member_id, question_id)
);
create table assignments (
  giver_id uuid primary key references members on delete cascade,
  receiver_id uuid not null references members on delete cascade
);
create index on members (group_id);
create index on questions (group_id);

-- No policies on purpose: with RLS on and no policy, the public anon key can read
-- nothing. Only the Node server (service role key) touches the data, and it never
-- returns assignments to anyone except the giver.
alter table groups enable row level security;
alter table members enable row level security;
alter table questions enable row level security;
alter table answers enable row level security;
alter table assignments enable row level security;
