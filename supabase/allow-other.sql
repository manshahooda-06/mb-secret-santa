alter table options add column if not exists allow_custom boolean not null default false;
alter table answers add column if not exists custom_text text;
