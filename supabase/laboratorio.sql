-- NutriVita ERP: modo laboratório. Executar em um projeto dedicado.
begin;
create schema if not exists nutrivita_private;
revoke all on schema nutrivita_private from public;
grant usage on schema nutrivita_private to authenticated;

create table nutrivita_private.teacher_emails (
  email text primary key check (email = lower(email))
);
revoke all on nutrivita_private.teacher_emails from public, anon, authenticated;

create table public.lab_rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id),
  title text not null check (char_length(title) between 1 and 120),
  code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),
  active boolean not null default true,
  demands jsonb not null default '[]'::jsonb check (jsonb_typeof(demands) = 'array' and jsonb_array_length(demands) <= 200),
  inbound_stage integer not null default 1 check (inbound_stage between 1 and 5),
  auto_transit boolean not null default false,
  next_stage_at timestamptz,
  usd_rate numeric(7,3) not null default 5.10 check (usd_rate between 0.01 and 100),
  eur_rate numeric(7,3) not null default 6.00 check (eur_rate between 0.01 and 100),
  revision integer not null default 0,
  created_at timestamptz not null default now()
);
create index lab_rooms_owner on public.lab_rooms(owner_id, created_at desc);
create table public.lab_members (
  room_id uuid not null references public.lab_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  display_name text not null check (char_length(display_name) between 1 and 80),
  snapshot jsonb not null default '{}'::jsonb check (jsonb_typeof(snapshot) = 'object' and octet_length(snapshot::text) <= 300000),
  updated_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index lab_members_user on public.lab_members(user_id);
create table public.lab_evaluations (
  room_id uuid not null,
  user_id uuid not null,
  score integer check (score between 0 and 100),
  notes text not null default '' check (char_length(notes)<=3000),
  updated_at timestamptz not null default now(),
  primary key (room_id, user_id),
  foreign key (room_id,user_id) references public.lab_members(room_id,user_id) on delete cascade
);

-- The private helpers avoid recursion in RLS. Authorization comes from
-- auth.users and the server-side allowlist, not editable user metadata.
create function nutrivita_private.is_teacher()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from auth.users u
    join nutrivita_private.teacher_emails a on a.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null and not u.is_anonymous)
$$;
create function nutrivita_private.owns_room(p_room uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select nutrivita_private.is_teacher() and exists(select 1 from public.lab_rooms r where r.id=p_room and r.owner_id=auth.uid())
$$;
create function nutrivita_private.member_of(p_room uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from public.lab_members m where m.room_id=p_room and m.user_id=auth.uid())
$$;
create function nutrivita_private.room_open(p_room uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from public.lab_rooms r where r.id=p_room and r.active)
$$;

alter table public.lab_rooms enable row level security;
alter table public.lab_members enable row level security;
alter table public.lab_evaluations enable row level security;

revoke all on public.lab_rooms, public.lab_members, public.lab_evaluations from public, anon, authenticated;
grant select on public.lab_rooms, public.lab_members, public.lab_evaluations to authenticated;
grant insert (owner_id,title) on public.lab_rooms to authenticated;
grant update (active,demands,inbound_stage,auto_transit,next_stage_at,usd_rate,eur_rate,revision) on public.lab_rooms to authenticated;
grant update (snapshot) on public.lab_members to authenticated;
grant insert(room_id,user_id,score,notes), update(score,notes) on public.lab_evaluations to authenticated;

create policy room_read on public.lab_rooms for select to authenticated
using ((owner_id=(select auth.uid()) and (select nutrivita_private.is_teacher())) or nutrivita_private.member_of(id));
create policy teacher_create on public.lab_rooms for insert to authenticated
with check (owner_id=(select auth.uid()) and (select nutrivita_private.is_teacher()));
create policy teacher_update on public.lab_rooms for update to authenticated
using (nutrivita_private.owns_room(id)) with check (nutrivita_private.owns_room(id));
create policy member_read on public.lab_members for select to authenticated
using (user_id=(select auth.uid()) or nutrivita_private.owns_room(room_id));
create policy member_save on public.lab_members for update to authenticated
using (user_id=(select auth.uid()) and nutrivita_private.room_open(room_id))
with check (user_id=(select auth.uid()) and nutrivita_private.room_open(room_id));
create policy evaluation_read on public.lab_evaluations for select to authenticated
using (user_id=(select auth.uid()) or nutrivita_private.owns_room(room_id));
create policy evaluation_insert on public.lab_evaluations for insert to authenticated
with check (nutrivita_private.owns_room(room_id));
create policy evaluation_update on public.lab_evaluations for update to authenticated
using (nutrivita_private.owns_room(room_id)) with check (nutrivita_private.owns_room(room_id));

create function nutrivita_private.stamp_update() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); return new; end;
$$;
create trigger member_stamp before update on public.lab_members for each row execute function nutrivita_private.stamp_update();
create trigger evaluation_stamp before update on public.lab_evaluations for each row execute function nutrivita_private.stamp_update();

-- Join by code: one narrowly scoped privileged lookup; no table access by anonymous API users.
create function nutrivita_private.join_room(p_code text,p_name text)
returns uuid language plpgsql security definer set search_path='' as $$
declare rid uuid;
begin
  if auth.uid() is null then raise exception 'Entre antes de acessar a turma.'; end if;
  if coalesce(char_length(btrim(p_name)),0) not between 1 and 80 then raise exception 'Nome inválido.'; end if;
  select id into rid from public.lab_rooms where code=upper(btrim(p_code)) and active for share;
  if rid is null then raise exception 'Código inválido ou turma encerrada.'; end if;
  insert into public.lab_members(room_id,user_id,display_name)
    values(rid,auth.uid(),btrim(p_name))
    on conflict(room_id,user_id) do nothing;
  return rid;
end;
$$;
-- Public invoker wrappers are the only exposed RPC endpoints.
create function public.lab_join(p_code text,p_name text) returns uuid
language sql security invoker set search_path='' as $$
 select nutrivita_private.join_room(p_code,p_name)
$$;
create function public.lab_is_teacher() returns boolean
language sql security invoker set search_path='' as $$
 select nutrivita_private.is_teacher()
$$;

revoke execute on all functions in schema nutrivita_private from public, anon;
grant execute on function nutrivita_private.is_teacher(), nutrivita_private.owns_room(uuid),
  nutrivita_private.member_of(uuid), nutrivita_private.room_open(uuid),
  nutrivita_private.join_room(text,text) to authenticated;
revoke execute on function public.lab_join(text,text), public.lab_is_teacher() from public, anon;
grant execute on function public.lab_join(text,text), public.lab_is_teacher() to authenticated;

alter publication supabase_realtime add table public.lab_rooms, public.lab_members, public.lab_evaluations;
commit;
