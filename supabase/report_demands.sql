-- Fase 3: tabela adicional, sem alterar tabelas existentes.
begin;
create table public.lab_report_demands (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null,
 room_id uuid not null,
 user_id uuid not null,
 subject text not null check (char_length(btrim(subject)) between 1 and 160),
 sender text not null check (sender in ('Gerência de Logística','Coordenação de Almoxarifado','Planejamento e Controle da Produção','Controladoria')),
 start_month smallint not null check (start_month between 1 and 12),
 end_month smallint not null check (end_month between start_month and 12),
 category text not null check (char_length(category) between 1 and 120),
 metrics text[] not null check (cardinality(metrics) between 1 and 8 and metrics <@ array['abc','pqr','turnover','coverage','consumption','losses','ruptures','criticality']::text[] and array_position(metrics,null) is null),
 context text not null check (char_length(btrim(context)) between 1 and 2500),
 origin text not null check (origin in ('manual','automatic')),
 distribution text not null check (distribution in ('all','individual','selected')),
 due_at timestamptz not null,
 created_at timestamptz not null default now(),
 read_at timestamptz,
 reply text not null default '' check (char_length(reply)<=4000),
 replied_at timestamptz,
 foreign key(room_id,user_id) references public.lab_members(room_id,user_id) on delete cascade,
 unique(group_id,user_id),
 check (due_at>created_at and due_at<=created_at+interval '31 days')
);
create index lab_report_demands_room_recipient on public.lab_report_demands(room_id,user_id,created_at desc);
alter table public.lab_report_demands enable row level security;
revoke all on public.lab_report_demands from public,anon,authenticated;
grant select on public.lab_report_demands to authenticated;
grant insert(group_id,room_id,user_id,subject,sender,start_month,end_month,category,metrics,context,origin,distribution,due_at) on public.lab_report_demands to authenticated;
grant update(read_at,reply) on public.lab_report_demands to authenticated;
create policy report_read on public.lab_report_demands for select to authenticated
 using (user_id=(select auth.uid()) or nutrivita_private.owns_room(room_id));
create policy report_send on public.lab_report_demands for insert to authenticated
 with check (nutrivita_private.owns_room(room_id) and nutrivita_private.room_open(room_id));
create policy report_recipient_update on public.lab_report_demands for update to authenticated
 using (user_id=(select auth.uid()) and replied_at is null and nutrivita_private.room_open(room_id))
 with check (user_id=(select auth.uid()) and nutrivita_private.room_open(room_id));
create function nutrivita_private.report_stamp() returns trigger language plpgsql set search_path='' as $$
begin
 new.read_at=coalesce(old.read_at,now());
 new.reply=btrim(new.reply);
 if new.reply<>'' then new.replied_at=now(); end if;
 return new;
end;
$$;
revoke execute on function nutrivita_private.report_stamp() from public,anon,authenticated;
create trigger report_stamp before update on public.lab_report_demands for each row execute function nutrivita_private.report_stamp();
commit;
