-- Accord Perdu : schéma initial, rôles et règles RLS
-- Rôles : user (grand public avec compte), advisor (conseillère validée par l'admin), admin.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('user', 'advisor', 'admin');
create type public.advisor_status as enum ('none', 'pending', 'approved', 'rejected');
create type public.contribution_status as enum ('pending', 'approved', 'rejected');
create type public.alternative_source as enum ('advisor', 'ai');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'user',
  display_name text check (char_length(display_name) <= 80),
  advisor_status public.advisor_status not null default 'none',
  -- Candidature conseillère : boutique, ville, type d'enseigne, spécialités, expérience, message
  advisor_application jsonb,
  consent_at timestamptz,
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
  status public.contribution_status not null default 'pending',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.alternatives (
  id uuid primary key default gen_random_uuid(),
  -- null pour une suggestion IA issue d'une recherche par souvenir ou questionnaire
  discontinued_perfume_id uuid references public.discontinued_perfumes (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  brand text not null check (char_length(brand) between 1 and 120),
  similarity_percent int not null check (similarity_percent between 0 and 100),
  explanation text not null check (char_length(explanation) <= 600),
  common_notes text[] not null default '{}',
  brand_url text check (brand_url is null or brand_url ~* '^https?://'),
  image_url text,
  price_min numeric(7, 2) check (price_min is null or price_min >= 0),
  price_max numeric(7, 2) check (price_max is null or price_max >= coalesce(price_min, 0)),
  where_to_buy text[] not null default '{}',
  source public.alternative_source not null default 'advisor',
  status public.contribution_status not null default 'pending',
  contributor_id uuid references auth.users (id) on delete set null,
  contributor_name text check (char_length(contributor_name) <= 80),
  endorsement_count int not null default 0,
  uncertain boolean not null default false,
  created_at timestamptz not null default now()
);

-- Une conseillère "confirme" une alternative proposée par une autre (indice de confiance)
create table public.endorsements (
  alternative_id uuid not null references public.alternatives (id) on delete cascade,
  advisor_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (alternative_id, advisor_id)
);

-- Proposition de modification d'une fiche existante, validée par l'admin
create table public.perfume_edits (
  id uuid primary key default gen_random_uuid(),
  perfume_id uuid not null references public.discontinued_perfumes (id) on delete cascade,
  changes jsonb not null,
  proposed_by uuid references auth.users (id) on delete set null,
  proposed_by_name text check (char_length(proposed_by_name) <= 80),
  status public.contribution_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  query jsonb not null,
  label text not null check (char_length(label) <= 200),
  created_at timestamptz not null default now()
);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  alternative_id uuid not null references public.alternatives (id) on delete cascade,
  helpful boolean not null,
  created_at timestamptz not null default now()
);

-- Mesure d'audience anonyme (aucune donnée personnelle)
create table public.searches (
  id uuid primary key default gen_random_uuid(),
  query_type text not null check (query_type in ('name', 'memory', 'guided')),
  query_text text not null check (char_length(query_text) <= 500),
  perfume_id uuid references public.discontinued_perfumes (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.brand_clicks (
  id uuid primary key default gen_random_uuid(),
  alternative_id uuid not null references public.alternatives (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index on public.alternatives (discontinued_perfume_id) where status = 'approved';
create index on public.alternatives (status, source, created_at desc);
create index on public.alternatives (contributor_id);
create index on public.discontinued_perfumes (status);
create index on public.feedback (alternative_id);
create index on public.searches (created_at);
create index on public.brand_clicks (created_at);
create index on public.saved_searches (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Fonctions utilitaires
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

-- Création du profil à l'inscription. Une candidature conseillère part en attente de validation.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, role, display_name, advisor_status, advisor_application, consent_at)
  values (
    new.id,
    'user',
    left(coalesce(meta ->> 'display_name', split_part(new.email, '@', 1)), 80),
    case when meta ? 'advisor_application' then 'pending'::public.advisor_status else 'none'::public.advisor_status end,
    meta -> 'advisor_application',
    case when (meta ->> 'consent')::boolean then now() else null end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Candidature conseillère depuis un compte existant
create or replace function public.apply_as_advisor(application jsonb)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  update public.profiles
     set advisor_application = application, advisor_status = 'pending'
   where id = auth.uid() and role = 'user';
end;
$$;

-- Validation d'une conseillère par l'admin
create or replace function public.set_advisor_status(target uuid, new_status public.advisor_status)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Réservé à l''admin'; end if;
  update public.profiles
     set advisor_status = new_status,
         role = case when role = 'admin' then role
                     when new_status = 'approved' then 'advisor'::public.app_role
                     else 'user'::public.app_role end
   where id = target;
end;
$$;

-- Application d'une modification de fiche validée
create or replace function public.resolve_perfume_edit(edit_id uuid, approve boolean)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  e public.perfume_edits;
begin
  if not public.is_admin() then raise exception 'Réservé à l''admin'; end if;
  select * into e from public.perfume_edits where id = edit_id for update;
  if not found then raise exception 'Proposition introuvable'; end if;
  update public.perfume_edits set status = case when approve then 'approved'::public.contribution_status else 'rejected'::public.contribution_status end where id = edit_id;
  if approve then
    update public.discontinued_perfumes p set
      name = coalesce(e.changes ->> 'name', p.name),
      brand = coalesce(e.changes ->> 'brand', p.brand),
      year_discontinued = case when e.changes ? 'year_discontinued' then (e.changes ->> 'year_discontinued')::int else p.year_discontinued end,
      description = coalesce(e.changes ->> 'description', p.description),
      notes_top = case when e.changes ? 'notes_top' then array(select jsonb_array_elements_text(e.changes -> 'notes_top')) else p.notes_top end,
      notes_heart = case when e.changes ? 'notes_heart' then array(select jsonb_array_elements_text(e.changes -> 'notes_heart')) else p.notes_heart end,
      notes_base = case when e.changes ? 'notes_base' then array(select jsonb_array_elements_text(e.changes -> 'notes_base')) else p.notes_base end
    where p.id = e.perfume_id;
  end if;
end;
$$;

-- Compteur de confirmations
create or replace function public.sync_endorsement_count()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  update public.alternatives a
     set endorsement_count = (select count(*) from public.endorsements e where e.alternative_id = a.id)
   where a.id = coalesce(new.alternative_id, old.alternative_id);
  return null;
end;
$$;

create trigger endorsements_count
  after insert or delete on public.endorsements
  for each row execute function public.sync_endorsement_count();

-- Une conseillère qui modifie sa contribution la renvoie en relecture
create or replace function public.alternatives_back_to_review()
returns trigger
language plpgsql
as $$
begin
  if not public.is_admin() then
    new.status := 'pending';
    new.source := old.source;
    new.contributor_id := old.contributor_id;
    new.endorsement_count := old.endorsement_count;
  end if;
  return new;
end;
$$;

create trigger alternatives_review
  before update on public.alternatives
  for each row execute function public.alternatives_back_to_review();

-- RGPD : suppression du compte par la personne elle-même
create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = public, auth
as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  -- Les contributions publiées restent, anonymisées (contributor_id passe à null par la contrainte)
  update public.alternatives set contributor_name = null where contributor_id = auth.uid() and status <> 'approved';
  delete from auth.users where id = auth.uid();
end;
$$;

-- Statistiques du tableau de bord admin
create or replace function public.admin_stats()
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.is_admin() then raise exception 'Réservé à l''admin'; end if;
  select jsonb_build_object(
    'searches', jsonb_build_object(
      'total', (select count(*) from searches),
      'last7', (select count(*) from searches where created_at > now() - interval '7 days'),
      'last30', (select count(*) from searches where created_at > now() - interval '30 days'),
      'byMode', coalesce((select jsonb_object_agg(query_type, n) from (select query_type, count(*) n from searches group by 1) m), '{}'::jsonb),
      'perDay', (select jsonb_agg(jsonb_build_object('day', d::date, 'count', (select count(*) from searches s where s.created_at::date = d::date)) order by d)
                 from generate_series(current_date - 13, current_date, interval '1 day') d)
    ),
    'accounts', jsonb_build_object(
      'users', (select count(*) from profiles where role <> 'admin'),
      'advisors', (select count(*) from profiles where role = 'advisor'),
      'advisorsPending', (select count(*) from profiles where advisor_status = 'pending'),
      'last30', (select count(*) from profiles where created_at > now() - interval '30 days')
    ),
    'clicks', jsonb_build_object(
      'total', (select count(*) from brand_clicks),
      'last30', (select count(*) from brand_clicks where created_at > now() - interval '30 days')
    ),
    'feedback', jsonb_build_object(
      'helpful', (select count(*) from feedback where helpful),
      'notHelpful', (select count(*) from feedback where not helpful)
    ),
    'topPerfumes', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'count', n))
                     from (select p.name, count(*) n from searches s join discontinued_perfumes p on p.id = s.perfume_id
                           group by p.name order by n desc limit 5) t), '[]'::jsonb),
    'pending', jsonb_build_object(
      'alternatives', (select count(*) from alternatives where status = 'pending' and source = 'advisor'),
      'perfumes', (select count(*) from discontinued_perfumes where status = 'pending'),
      'edits', (select count(*) from perfume_edits where status = 'pending'),
      'advisors', (select count(*) from profiles where advisor_status = 'pending')
    )
  ) into result;
  return result;
end;
$$;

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
alter table public.endorsements enable row level security;
alter table public.perfume_edits enable row level security;
alter table public.saved_searches enable row level security;
alter table public.feedback enable row level security;
alter table public.searches enable row level security;
alter table public.brand_clicks enable row level security;

-- profiles : chacun lit son profil, l'admin lit tout. Seul le nom affiché est modifiable directement.
create policy "profil: lecture" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profil: mise à jour soi-même" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant update (display_name) on public.profiles to authenticated;

-- discontinued_perfumes
create policy "parfums: lecture" on public.discontinued_perfumes for select
  using (status = 'approved' or created_by = auth.uid() or public.is_admin());
create policy "parfums: création conseillère" on public.discontinued_perfumes for insert to authenticated
  with check (public.is_advisor() and created_by = auth.uid() and status = 'pending');
create policy "parfums: modification de ma fiche en attente" on public.discontinued_perfumes for update to authenticated
  using (created_by = auth.uid() and status = 'pending') with check (created_by = auth.uid() and status = 'pending');
create policy "parfums: admin" on public.discontinued_perfumes for update using (public.is_admin()) with check (public.is_admin());
create policy "parfums: suppression admin" on public.discontinued_perfumes for delete using (public.is_admin());

-- alternatives
create policy "alternatives: lecture" on public.alternatives for select
  using (status = 'approved' or contributor_id = auth.uid() or public.is_admin());
create policy "alternatives: contribution conseillère" on public.alternatives for insert to authenticated
  with check (public.is_advisor() and contributor_id = auth.uid() and source = 'advisor' and status = 'pending' and discontinued_perfume_id is not null);
create policy "alternatives: modification de mes contributions" on public.alternatives for update to authenticated
  using (public.is_advisor() and contributor_id = auth.uid()) with check (contributor_id = auth.uid());
create policy "alternatives: admin" on public.alternatives for update using (public.is_admin()) with check (public.is_admin());
create policy "alternatives: suppression admin" on public.alternatives for delete using (public.is_admin());
-- Les suggestions IA sont insérées par l'edge function avec la clé service (qui contourne la RLS).

-- endorsements
create policy "confirmations: lecture des miennes" on public.endorsements for select using (advisor_id = auth.uid() or public.is_admin());
create policy "confirmations: ajout" on public.endorsements for insert to authenticated with check (public.is_advisor() and advisor_id = auth.uid());
create policy "confirmations: retrait" on public.endorsements for delete using (advisor_id = auth.uid());

-- perfume_edits
create policy "modifs: lecture" on public.perfume_edits for select using (proposed_by = auth.uid() or public.is_admin());
create policy "modifs: proposition" on public.perfume_edits for insert to authenticated
  with check (public.is_advisor() and proposed_by = auth.uid() and status = 'pending');

-- saved_searches : historique privé
create policy "historique: le mien" on public.saved_searches for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Mesures anonymes : tout le monde peut écrire, seul l'admin lit
create policy "feedback: vote" on public.feedback for insert to anon, authenticated with check (true);
create policy "feedback: lecture admin" on public.feedback for select using (public.is_admin());
create policy "recherches: journal" on public.searches for insert to anon, authenticated with check (true);
create policy "recherches: lecture admin" on public.searches for select using (public.is_admin());
create policy "clics: journal" on public.brand_clicks for insert to anon, authenticated with check (true);
create policy "clics: lecture admin" on public.brand_clicks for select using (public.is_admin());

grant select on public.feedback_stats to authenticated;
grant execute on function public.apply_as_advisor(jsonb) to authenticated;
grant execute on function public.set_advisor_status(uuid, public.advisor_status) to authenticated;
grant execute on function public.resolve_perfume_edit(uuid, boolean) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.admin_stats() to authenticated;
revoke execute on function public.delete_my_account() from anon;
revoke execute on function public.admin_stats() from anon;
