begin;
create table public.lab_report_documents (
 demand_id uuid primary key references public.lab_report_demands(id) on delete cascade,
 content jsonb not null check (jsonb_typeof(content)='object' and octet_length(content::text)<=220000),
 submitted boolean not null default false,
 updated_at timestamptz not null default now(),
 submitted_at timestamptz,
 check(submitted=(submitted_at is not null))
);
alter table public.lab_report_documents enable row level security;
revoke all on public.lab_report_documents from public,anon,authenticated;
grant select on public.lab_report_documents to authenticated;
grant insert(demand_id,content,submitted), update(content,submitted) on public.lab_report_documents to authenticated;
create policy document_read on public.lab_report_documents for select to authenticated
 using (exists(select 1 from public.lab_report_demands d where d.id=demand_id and (d.user_id=(select auth.uid()) or (submitted and nutrivita_private.owns_room(d.room_id)))));
create policy document_create on public.lab_report_documents for insert to authenticated
 with check (exists(select 1 from public.lab_report_demands d where d.id=demand_id and d.user_id=(select auth.uid()) and nutrivita_private.room_open(d.room_id)));
create policy document_edit on public.lab_report_documents for update to authenticated
 using (not submitted and exists(select 1 from public.lab_report_demands d where d.id=demand_id and d.user_id=(select auth.uid()) and nutrivita_private.room_open(d.room_id)))
 with check (exists(select 1 from public.lab_report_demands d where d.id=demand_id and d.user_id=(select auth.uid()) and nutrivita_private.room_open(d.room_id)));
create function nutrivita_private.document_stamp() returns trigger language plpgsql set search_path='' as $$
declare k text; item jsonb; required_metrics text[]; covered text[]:='{}'; lim int;
begin
 new.updated_at=now();
 select metrics into required_metrics from public.lab_report_demands where id=new.demand_id;
  if required_metrics is null then raise exception 'Demanda inválida.'; end if;
  foreach k in array array['title','objective','methodology','analysis','recommendations','message'] loop
   lim=case k when 'title' then 160 when 'objective' then 2000 when 'methodology' then 4000 when 'message' then 2000 else 6000 end;
   if jsonb_typeof(new.content->k) is distinct from 'string' or char_length(new.content->>k)>lim or (new.submitted and coalesce(char_length(btrim(new.content->>k)),0)=0) then raise exception 'Seção obrigatória inválida: %',k; end if;
  end loop;
  if jsonb_typeof(new.content->'rows') is distinct from 'array' then raise exception 'Tabela de resultados obrigatória.';end if;
  if jsonb_array_length(new.content->'rows')>160 or (new.submitted and jsonb_array_length(new.content->'rows')=0) then raise exception 'Tabela de resultados inválida.';end if;
  for item in select value from jsonb_array_elements(new.content->'rows') loop
   if coalesce(item->>'metric','')<>all(required_metrics) then raise exception 'Indicador fora do escopo.';end if;
   covered=array_append(covered,item->>'metric');
   foreach k in array array['material','value','unit','evidence'] loop
    lim=case k when 'material' then 100 when 'value' then 250 when 'unit' then 40 else 800 end;
    if jsonb_typeof(item->k) is distinct from 'string' or char_length(item->>k)>lim or (new.submitted and coalesce(char_length(btrim(item->>k)),0)=0) then raise exception 'Resultado incompleto: %',k;end if;
   end loop;
  end loop;
  if jsonb_typeof(new.content->'chart') is distinct from 'object' then raise exception 'Configuração de gráfico inválida.';end if;
  foreach k in array array['metric','unit','title'] loop
    lim=case k when 'metric' then 40 when 'unit' then 40 else 160 end;
    if jsonb_typeof(new.content->'chart'->k) is distinct from 'string' or char_length(new.content->'chart'->>k)>lim then raise exception 'Configuração de gráfico inválida.';end if;
  end loop;
  if new.submitted then
    if not required_metrics <@ covered then raise exception 'Faltam indicadores solicitados.';end if;
    if new.content->'chart'->>'metric'<>'' then
     if (new.content->'chart'->>'metric')<>all(required_metrics) or new.content->'chart'->>'metric' in ('abc','pqr','criticality') or btrim(new.content->'chart'->>'title')='' or btrim(new.content->'chart'->>'unit')='' then raise exception 'Gráfico inválido.';end if;
     if (select count(*) from jsonb_array_elements(new.content->'rows') r where r->>'metric'=new.content->'chart'->>'metric' and btrim(r->>'unit')=new.content->'chart'->>'unit' and btrim(r->>'value') ~ '^[+]?[0-9]+([.,][0-9]+)?$')<2 then raise exception 'Gráfico precisa de dois resultados comparáveis.';end if;
    end if;
    new.submitted_at=now();
  end if;
 return new;
end;
$$;
revoke execute on function nutrivita_private.document_stamp() from public,anon,authenticated;
create trigger document_stamp before insert or update on public.lab_report_documents for each row execute function nutrivita_private.document_stamp();
commit;
