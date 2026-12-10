alter table questions add column if not exists options jsonb not null default '[]';
alter table questions add column if not exists allow_other boolean not null default false;
