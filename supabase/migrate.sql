-- Replaces the previous Secret Santa tables with the Claude app schema.
drop function if exists assign_secret_santa(uuid);
drop table if exists answers cascade;
drop table if exists options cascade;
drop table if exists questions cascade;
drop table if exists participants cascade;
drop table if exists assignments cascade;
drop table if exists members cascade;
drop table if exists groups cascade;

create table groups (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  exchange_date date,
  price_cap int,
  admin_hash text not null,
  status text not null default 'open' check (status in ('open','drawn')),
  exclusions jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create table members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  name text not null,
  color text not null,
  pin_hash text not null,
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
  required boolean not null default false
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

alter table groups enable row level security;
alter table members enable row level security;
alter table questions enable row level security;
alter table answers enable row level security;
alter table assignments enable row level security;
