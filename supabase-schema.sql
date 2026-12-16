-- NextTask — schéma Supabase (à exécuter dans SQL Editor)
create extension if not exists pgcrypto;

create table if not exists public.nexttask_spaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Ma famille',
  invite_code text not null unique,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.nexttask_space_members (
  space_id uuid not null references public.nexttask_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'Membre',
  role text not null default 'member' check (role in ('admin','member')),
  joined_at timestamptz not null default now(),
  primary key (space_id, user_id)
);

alter table public.nexttask_spaces enable row level security;
alter table public.nexttask_space_members enable row level security;

create or replace function public.is_nexttask_space_member(p_space_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.nexttask_space_members m where m.space_id = p_space_id and m.user_id = auth.uid());
$$;
grant execute on function public.is_nexttask_space_member(uuid) to authenticated;

drop policy if exists "members can read their spaces" on public.nexttask_spaces;
drop policy if exists "members can update their spaces" on public.nexttask_spaces;
drop policy if exists "members can read their group members" on public.nexttask_space_members;
drop policy if exists "members can update their own display name" on public.nexttask_space_members;

create policy "members can read their spaces" on public.nexttask_spaces
for select to authenticated using (public.is_nexttask_space_member(id));
create policy "members can update their spaces" on public.nexttask_spaces
for update to authenticated using (public.is_nexttask_space_member(id)) with check (public.is_nexttask_space_member(id));
create policy "members can read their group members" on public.nexttask_space_members
for select to authenticated using (public.is_nexttask_space_member(space_id));
create policy "members can update their own display name" on public.nexttask_space_members
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.create_nexttask_space(p_name text, p_display_name text, p_initial_data jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid; new_code text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  new_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.nexttask_spaces(owner_id, name, invite_code, data)
  values (auth.uid(), coalesce(nullif(trim(p_name),''),'Ma famille'), new_code, coalesce(p_initial_data,'{}'::jsonb)) returning id into new_id;
  insert into public.nexttask_space_members(space_id,user_id,display_name,role)
  values (new_id,auth.uid(),coalesce(nullif(trim(p_display_name),''),'Admin'),'admin');
  return new_id;
end; $$;

create or replace function public.join_nexttask_space(p_invite_code text, p_display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare target_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select id into target_id from public.nexttask_spaces where invite_code = upper(trim(p_invite_code));
  if target_id is null then raise exception 'Code de famille introuvable'; end if;
  -- Un compte appartient à une seule famille active dans l’interface NextTask.
  delete from public.nexttask_space_members where user_id = auth.uid() and space_id <> target_id;
  insert into public.nexttask_space_members(space_id,user_id,display_name,role)
  values (target_id,auth.uid(),coalesce(nullif(trim(p_display_name),''),'Membre'),'member')
  on conflict (space_id,user_id) do update set display_name=excluded.display_name;
  return target_id;
end; $$;

grant execute on function public.create_nexttask_space(text,text,jsonb) to authenticated;
grant execute on function public.join_nexttask_space(text,text) to authenticated;
grant select, update on public.nexttask_spaces to authenticated;
grant select, update on public.nexttask_space_members to authenticated;

-- Activer Realtime sur la table si elle n'est pas déjà publiée :
-- alter publication supabase_realtime add table public.nexttask_spaces;

-- Empêche un membre de modifier son rôle, son identité ou son appartenance depuis le client.
create or replace function public.protect_nexttask_member_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.space_id is distinct from old.space_id
     or new.user_id is distinct from old.user_id
     or new.role is distinct from old.role
     or new.joined_at is distinct from old.joined_at then
    raise exception 'Les champs de sécurité du membre ne peuvent pas être modifiés.';
  end if;
  return new;
end; $$;
drop trigger if exists nexttask_member_fields_guard on public.nexttask_space_members;
create trigger nexttask_member_fields_guard before update on public.nexttask_space_members
for each row execute function public.protect_nexttask_member_fields();

-- Les membres peuvent modifier le planning partagé, mais pas le propriétaire, l'identifiant ou le code d'invitation.
create or replace function public.protect_nexttask_space_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.id is distinct from old.id
     or new.owner_id is distinct from old.owner_id
     or new.invite_code is distinct from old.invite_code
     or new.created_at is distinct from old.created_at then
    raise exception 'Les champs de sécurité du groupe ne peuvent pas être modifiés.';
  end if;
  return new;
end; $$;
drop trigger if exists nexttask_space_fields_guard on public.nexttask_spaces;
create trigger nexttask_space_fields_guard before update on public.nexttask_spaces
for each row execute function public.protect_nexttask_space_fields();


-- Retrait sécurisé d'un membre par un administrateur du même groupe.
-- Le compte d'authentification de la personne n'est pas supprimé.
create or replace function public.remove_nexttask_space_member(p_user_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  caller_space_id uuid;
  caller_role text;
  removed_count integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select space_id, role into caller_space_id, caller_role
  from public.nexttask_space_members where user_id = auth.uid() limit 1;
  if caller_space_id is null then raise exception 'Aucun groupe familial actif.'; end if;
  if caller_role <> 'admin' then raise exception 'Seul un administrateur peut retirer un membre.'; end if;
  if p_user_id = auth.uid() then raise exception 'Tu ne peux pas te retirer toi-même depuis cet écran.'; end if;
  if exists (select 1 from public.nexttask_spaces where id = caller_space_id and owner_id = p_user_id) then
    raise exception 'Le propriétaire du groupe ne peut pas être retiré.';
  end if;
  delete from public.nexttask_space_members where space_id = caller_space_id and user_id = p_user_id;
  get diagnostics removed_count = row_count;
  return removed_count > 0;
end; $$;
grant execute on function public.remove_nexttask_space_member(uuid) to authenticated;
