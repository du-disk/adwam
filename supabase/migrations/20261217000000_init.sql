-- Adwam initial schema
-- Roles: user, ustadz (content reviewer), admin.
-- Religious content: draft -> reviewed (ustadz) -> published (admin). Enforced by RLS + triggers.

create type public.app_role as enum ('user', 'ustadz', 'admin');
create type public.content_status as enum ('draft', 'reviewed', 'published');

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  avatar_url text,
  role public.app_role not null default 'user',
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.current_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'user'::public.app_role)
$$;

create policy "read own profile, staff read all" on public.profiles for select
  using (id = auth.uid() or public.current_role() in ('ustadz', 'admin'));
create policy "update own name" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
create policy "admin manages roles" on public.profiles for update
  using (public.current_role() = 'admin');

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, avatar_url)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'), new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- content
create table public.content_items (
  id text primary key,
  kind text not null check (kind in ('hadith','ayat','dzikir','sunnah','tajwid','tafsir','lesson','reference')),
  "group" text,
  sort int not null default 0,
  title text not null,
  arabic text,
  latin text,
  translation text,
  body text,
  data jsonb,
  sources jsonb not null default '[]'::jsonb,
  status public.content_status not null default 'draft',
  author_id uuid references auth.users,
  reviewed_by uuid references auth.users,
  reviewer_name text,
  reviewed_at timestamptz,
  review_note text,
  updated_at timestamptz not null default now()
);
create index on public.content_items (status, updated_at);
alter table public.content_items enable row level security;

create policy "everyone reads published" on public.content_items for select
  using (status = 'published' or public.current_role() in ('ustadz', 'admin'));
create policy "admin writes drafts" on public.content_items for insert
  with check (public.current_role() = 'admin' and status = 'draft');
create policy "staff update" on public.content_items for update
  using (public.current_role() in ('ustadz', 'admin'));
create policy "admin deletes" on public.content_items for delete
  using (public.current_role() = 'admin');

-- Guard the workflow no matter which client writes.
create or replace function public.content_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.app_role := public.current_role();
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' then
    -- editing the text sends it back to draft
    if (new.title, new.arabic, new.latin, new.translation, new.body, new.data, new.sources)
       is distinct from (old.title, old.arabic, old.latin, old.translation, old.body, old.data, old.sources) then
      if r <> 'admin' then raise exception 'Hanya admin yang boleh mengubah teks'; end if;
      new.status := 'draft'; new.reviewed_by := null; new.reviewer_name := null; new.reviewed_at := null;
    end if;
    if new.status = 'reviewed' and old.status = 'draft' then
      if r <> 'ustadz' then raise exception 'Hanya ustadz yang boleh menyetujui konten'; end if;
      if jsonb_array_length(new.sources) = 0 then raise exception 'Konten tanpa sumber tidak bisa disetujui'; end if;
      new.reviewed_by := auth.uid();
      new.reviewer_name := (select name from public.profiles where id = auth.uid());
      new.reviewed_at := now();
    end if;
    if new.status = 'published' and old.status <> 'published' then
      if r <> 'admin' then raise exception 'Hanya admin yang boleh menerbitkan'; end if;
      if old.status <> 'reviewed' or new.reviewed_by is null then raise exception 'Konten harus direview ustadz dulu'; end if;
    end if;
    if new.status = 'draft' and old.status <> 'draft' and r not in ('ustadz', 'admin') then
      raise exception 'Tidak diizinkan';
    end if;
  else
    new.status := 'draft';
    new.author_id := auth.uid();
  end if;
  return new;
end $$;
create trigger content_guard before insert or update on public.content_items
  for each row execute function public.content_guard();

-- ---------------------------------------------------------------- app config
create table public.app_config (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);
alter table public.app_config enable row level security;
create policy "anyone reads config" on public.app_config for select using (true);
create policy "admin writes config" on public.app_config for all
  using (public.current_role() = 'admin') with check (public.current_role() = 'admin');
insert into public.app_config (key, value) values ('coffee_url', null), ('coffee_label', null);

-- ---------------------------------------------------------------- personal data (synced from the device)
-- All rows: id text, user_id, updated_at, deleted. Only the owner can see them.

create table public.prayer_log (
  id text not null, user_id uuid not null references auth.users on delete cascade,
  date date not null, key text not null, done boolean not null default false,
  deleted boolean not null default false, updated_at timestamptz not null,
  primary key (user_id, id)
);
create table public.lesson_progress (
  id text not null, user_id uuid not null references auth.users on delete cascade,
  lesson_id text not null, done boolean not null default false, score int not null default 0,
  completed_at timestamptz, deleted boolean not null default false, updated_at timestamptz not null,
  primary key (user_id, id)
);
create table public.activity (
  id text not null, user_id uuid not null references auth.users on delete cascade,
  date date not null, learn_minutes int not null default 0, lessons int not null default 0, ayat int not null default 0,
  dzikir_bada int not null default 0, dzikir_pagi boolean not null default false, dzikir_petang boolean not null default false,
  deleted boolean not null default false, updated_at timestamptz not null,
  primary key (user_id, id)
);
create table public.sedekah (
  id text not null, user_id uuid not null references auth.users on delete cascade,
  date date not null, amount bigint not null check (amount >= 0), category text not null, note text not null default '',
  deleted boolean not null default false, updated_at timestamptz not null,
  primary key (user_id, id)
);
create table public.kurban_plan (
  id text not null, user_id uuid not null references auth.users on delete cascade,
  animal text not null, target bigint not null, eid_date date not null,
  deleted boolean not null default false, updated_at timestamptz not null,
  primary key (user_id, id)
);
create table public.kurban_deposit (
  id text not null, user_id uuid not null references auth.users on delete cascade,
  date date not null, amount bigint not null check (amount >= 0), note text not null default '',
  deleted boolean not null default false, updated_at timestamptz not null,
  primary key (user_id, id)
);

do $$
declare t text;
begin
  foreach t in array array['prayer_log','lesson_progress','activity','sedekah','kurban_plan','kurban_deposit'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows" on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('create index on public.%I (user_id, updated_at)', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- reminders
create table public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users on delete cascade,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
create policy "own subscriptions" on public.push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.reminder_prefs (
  user_id uuid primary key references auth.users on delete cascade,
  lat double precision not null,
  lng double precision not null,
  place_name text,
  tz text not null default 'Asia/Jakarta',
  notify jsonb not null default '{"subuh":true,"dzuhur":true,"ashar":true,"maghrib":true,"isya":true,"ngaji":true}',
  ngaji_time text not null default '20:00',
  next_lesson text,
  updated_at timestamptz not null default now()
);
alter table public.reminder_prefs enable row level security;
create policy "own prefs" on public.reminder_prefs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Log of sent reminders so a retry in the same minute never double-sends.
create table public.reminder_sent (
  user_id uuid not null references auth.users on delete cascade,
  key text not null, -- e.g. 2026-12-17:subuh
  sent_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.reminder_sent enable row level security;
