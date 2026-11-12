-- Sillage : schéma initial, rôles et règles RLS
-- Rôles : user (grand public, n'a pas besoin de compte), advisor (conseillère), admin.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('user', 'advisor', 'admin');
create type public.contribution_status as enum ('pending', 'approved', 'rejected');
create type public.alternative_source as enum ('advisor', 'ai');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'advisor',
  display_name text check (char_length(display_name) <= 80),
  created_at timestamptz not null default now()
);

create table public.discontinued_perfumes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  brand text not null check (char_length(brand) between 1 and 120),
  year_discontinued int check (year_discontinued between 1800 and 2100),
  description text not null default '' check (char_length(description) <= 2000),
  notes_top text[] not null default '{}',
  notes_heart text[] not null default '{}',
  notes_base text[] not null default '{}',
  image_url text,
  -- Ajouts au schéma demandé : une fiche créée par une conseillère est elle aussi modérée.
  status public.contribution_status not null default 'pending',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.alternatives (
  id uuid primary key default gen_random_uuid(),
  -- null pour une suggestion IA issue d'une recherche par notes / souvenir
  discontinued_perfume_id uuid references public.discontinued_perfumes (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  brand text not null check (char_length(brand) between 1 and 120),
  similarity_percent int not null check (similarity_percent between 0 and 100),
  explanation text not null check (char_length(explanation) <= 600),
  common_notes text[] not null default '{}',
  brand_url text check (brand_url is null or brand_url ~* '^https?://'),
  image_url text,
  source public.alternative_source not null default 'advisor',
  status public.contribution_status not null default 'pending',
  contributor_id uuid references auth.users (id) on delete set null,
  contributor_name text check (char_length(contributor_name) <= 80),
  uncertain boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  alternative_id uuid not null references public.alternatives (id) on delete cascade,
  helpful boolean not null,
  created_at timestamptz not null default now()
);

create table public.searches (
  id uuid primary key default gen_random_uuid(),
  query_type text not null check (query_type in ('name', 'notes', 'memory')),
  query_text text not null check (char_length(query_text) <= 500),
  created_at timestamptz not null default now()
);

create index on public.alternatives (discontinued_perfume_id) where status = 'approved';
create index on public.alternatives (status, source, created_at desc);
create index on public.alternatives (contributor_id);
create index on public.discontinued_perfumes (status);
create index on public.feedback (alternative_id);

-- ---------------------------------------------------------------------------
-- Fonctions utilitaires (security definer : lisent profiles sans passer par la RLS)
-- ---------------------------------------------------------------------------
create or replace function public.current_role_is(roles public.app_role[])
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = any (roles));
$$;

create or replace function public.is_admin() returns boolean
language sql stable as $$ select public.current_role_is(array['admin']::public.app_role[]) $$;

create or replace function public.is_advisor() returns boolean
language sql stable as $$ select public.current_role_is(array['advisor', 'admin']::public.app_role[]) $$;

-- Toute inscription crée un profil "advisor" : seules les conseillères ont un compte.
-- Le rôle "admin" s'attribue uniquement en SQL (voir README).
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role, display_name)
  values (new.id, 'advisor', left(coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)), 80));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Statistiques de retours (lecture admin uniquement)
create view public.feedback_stats with (security_invoker = true) as
  select alternative_id,
         count(*) filter (where helpful) as helpful_count,
         count(*) filter (where not helpful) as not_helpful_count
  from public.feedback
  group by alternative_id;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.discontinued_perfumes enable row level security;
alter table public.alternatives enable row level security;
alter table public.feedback enable row level security;
alter table public.searches enable row level security;

-- profiles : chacun lit son profil, l'admin lit tout. Seul le nom affiché est modifiable.
create policy "profil: lecture soi-même" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profil: mise à jour soi-même" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant update (display_name) on public.profiles to authenticated;

-- discontinued_perfumes : lecture publique des fiches validées ; la conseillère voit ses fiches en attente.
create policy "parfums: lecture publique validés" on public.discontinued_perfumes for select
  using (status = 'approved' or created_by = auth.uid() or public.is_admin());
create policy "parfums: création conseillère" on public.discontinued_perfumes for insert to authenticated
  with check (public.is_advisor() and created_by = auth.uid() and status = 'pending');
create policy "parfums: modification admin" on public.discontinued_perfumes for update using (public.is_admin()) with check (public.is_admin());
create policy "parfums: suppression admin" on public.discontinued_perfumes for delete using (public.is_admin());

-- alternatives : lecture publique des validées ; la conseillère voit les siennes ; l'admin voit tout.
create policy "alternatives: lecture publique validées" on public.alternatives for select
  using (status = 'approved' or contributor_id = auth.uid() or public.is_admin());
create policy "alternatives: contribution conseillère" on public.alternatives for insert to authenticated
  with check (
    public.is_advisor()
    and contributor_id = auth.uid()
    and source = 'advisor'
    and status = 'pending'
    and discontinued_perfume_id is not null
  );
create policy "alternatives: validation admin" on public.alternatives for update using (public.is_admin()) with check (public.is_admin());
create policy "alternatives: suppression admin" on public.alternatives for delete using (public.is_admin());
-- Les suggestions IA sont insérées par l'edge function avec la clé service (qui contourne la RLS).

-- feedback : tout le monde peut voter, seul l'admin lit.
create policy "feedback: vote public" on public.feedback for insert to anon, authenticated with check (true);
create policy "feedback: lecture admin" on public.feedback for select using (public.is_admin());

-- searches : journal anonyme, lecture admin.
create policy "recherches: journal public" on public.searches for insert to anon, authenticated with check (true);
create policy "recherches: lecture admin" on public.searches for select using (public.is_admin());

grant select on public.feedback_stats to authenticated;
