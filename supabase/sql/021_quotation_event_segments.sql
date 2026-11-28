-- Una cotización puede tener hasta diez partes/fechas.
-- Columna aditiva; todas las cotizaciones anteriores mantienen su información.
alter table public.quotations
  add column if not exists event_segments jsonb not null default '[]'::jsonb;

create or replace function public.validate_quotation_event_segments(
 p_segments jsonb, p_primary_date date
) returns jsonb
language plpgsql
stable
set search_path=''
as $$
declare v jsonb; v_date text; v_desc text; v_count int;
begin
 if p_segments is null or jsonb_typeof(p_segments)<>'array' or jsonb_array_length(p_segments)>10
 then raise exception 'Agenda inválida'; end if;
 v_count:=jsonb_array_length(p_segments);
 if v_count>0 and p_primary_date is null then raise exception 'Falta fecha principal'; end if;
 if v_count>0 and p_segments->0->>'date'<>to_char(p_primary_date,'YYYY-MM-DD')
 then raise exception 'Fecha principal no coincide'; end if;
 for v in select value from jsonb_array_elements(p_segments) loop
   if jsonb_typeof(v)<>'object' then raise exception 'Parte inválida'; end if;
   v_date:=v->>'date'; v_desc:=v->>'description';
   if v_date is null or v_date !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     or to_char(to_date(v_date,'YYYY-MM-DD'),'YYYY-MM-DD')<>v_date
     or coalesce(length(v_desc),0)>180 or jsonb_typeof(v->'description') is distinct from 'string'
   then raise exception 'Fecha o descripción inválida'; end if;
 end loop;
 return p_segments;
end;
$$;

revoke all on function public.validate_quotation_event_segments(jsonb,date) from public,anon;
grant execute on function public.validate_quotation_event_segments(jsonb,date) to authenticated;

create or replace function public.create_quotation_with_schedule(
 p_organization_id uuid, p_customer_id uuid, p_items jsonb,
 p_event_name text, p_event_date date, p_event_location text,
 p_notes text, p_deposit numeric, p_event_time text,
 p_included_services text, p_payment_terms text, p_payment_methods text,
 p_bank_details text, p_event_segments jsonb
) returns uuid
language plpgsql security definer set search_path=''
as $$
declare v_id uuid; v_segments jsonb;
begin
 v_segments:=public.validate_quotation_event_segments(p_event_segments,p_event_date);
 -- Reutiliza íntegramente el alta y sus validaciones existentes.
 v_id:=public.create_quotation_detailed(p_organization_id,p_customer_id,p_items,
    p_event_name,p_event_date,p_event_location,p_notes,p_deposit,
    p_event_time,p_included_services,p_payment_terms,p_payment_methods,p_bank_details);
 update public.quotations set event_segments=v_segments
 where id=v_id and organization_id=p_organization_id;
 return v_id;
end;
$$;
revoke all on function public.create_quotation_with_schedule(uuid,uuid,jsonb,text,date,text,text,numeric,text,text,text,text,text,jsonb) from public,anon;
grant execute on function public.create_quotation_with_schedule(uuid,uuid,jsonb,text,date,text,text,numeric,text,text,text,text,text,jsonb) to authenticated;

create or replace function public.update_quotation_with_schedule(
 p_organization_id uuid, p_quotation_id uuid, p_customer_id uuid,
 p_items jsonb, p_event_name text, p_event_date date, p_event_location text,
 p_notes text, p_deposit numeric, p_event_time text, p_included_services text,
 p_payment_terms text, p_payment_methods text, p_bank_details text, p_event_segments jsonb
) returns uuid
language plpgsql security definer set search_path=''
as $$
declare v_id uuid; v_segments jsonb;
begin
 v_segments:=public.validate_quotation_event_segments(p_event_segments,p_event_date);
 -- La función anterior comprueba pertenencia a empresa y estado editable.
 v_id:=public.update_quotation_detailed(p_organization_id,p_quotation_id,p_customer_id,p_items,
    p_event_name,p_event_date,p_event_location,p_notes,p_deposit,
    p_event_time,p_included_services,p_payment_terms,p_payment_methods,p_bank_details);
 update public.quotations set event_segments=v_segments
 where id=v_id and organization_id=p_organization_id;
 return v_id;
end;
$$;
revoke all on function public.update_quotation_with_schedule(uuid,uuid,uuid,jsonb,text,date,text,text,numeric,text,text,text,text,text,jsonb) from public,anon;
grant execute on function public.update_quotation_with_schedule(uuid,uuid,uuid,jsonb,text,date,text,text,numeric,text,text,text,text,text,jsonb) to authenticated;

     or to_char(to_date(v_date,'YYYY-MM-DD'),'YYYY-MM-DD')<>v_date
     or coalesce(length(v_desc),0)>180 or jsonb_typeof(v->'description') is distinct from 'string'
   then raise exception 'Fecha o descripción inválida'; end if;
 end loop;
 return p_segments;
end;
$$;

revoke all on function public.validate_quotation_event_segments(jsonb,date) from public,anon;
grant execute on function public.validate_quotation_event_segments(jsonb,date) to authenticated;

create or replace function public.create_quotation_with_schedule(
 p_organization_id uuid, p_customer_id uuid, p_items jsonb,
 p_event_name text, p_event_date date, p_event_location text,
 p_notes text, p_deposit numeric, p_event_time text,
 p_included_services text, p_payment_terms text, p_payment_methods text,
 p_bank_details text, p_event_segments jsonb
) returns uuid
language plpgsql security definer set search_path=''
as $$
declare v_id uuid; v_segments jsonb;
begin
 v_segments:=public.validate_quotation_event_segments(p_event_segments,p_event_date);
 -- Reutiliza íntegramente el alta y sus validaciones existentes.
 v_id:=public.create_quotation_detailed(p_organization_id,p_customer_id,p_items,
    p_event_name,p_event_date,p_event_location,p_notes,p_deposit,
    p_event_time,p_included_services,p_payment_terms,p_payment_methods,p_bank_details);
 update public.quotations set event_segments=v_segments
 where id=v_id and organization_id=p_organization_id;
 return v_id;
end;
$$;
revoke all on function public.create_quotation_with_schedule(uuid,uuid,jsonb,text,date,text,text,numeric,text,text,text,text,text,jsonb) from public,anon;
grant execute on function public.create_quotation_with_schedule(uuid,uuid,jsonb,text,date,text,text,numeric,text,text,text,text,text,jsonb) to authenticated;

create or replace function public.update_quotation_with_schedule(
 p_organization_id uuid, p_quotation_id uuid, p_customer_id uuid,
 p_items jsonb, p_event_name text, p_event_date date, p_event_location text,
 p_notes text, p_deposit numeric, p_event_time text, p_included_services text,
 p_payment_terms text, p_payment_methods text, p_bank_details text, p_event_segments jsonb
) returns uuid
language plpgsql security definer set search_path=''
as $$
declare v_id uuid; v_segments jsonb;
begin
 v_segments:=public.validate_quotation_event_segments(p_event_segments,p_event_date);
 -- La función anterior comprueba pertenencia a empresa y estado editable.
 v_id:=public.update_quotation_detailed(p_organization_id,p_quotation_id,p_customer_id,p_items,
    p_event_name,p_event_date,p_event_location,p_notes,p_deposit,
    p_event_time,p_included_services,p_payment_terms,p_payment_methods,p_bank_details);
 update public.quotations set event_segments=v_segments
 where id=v_id and organization_id=p_organization_id;
 return v_id;
end;
$$;
revoke all on function public.update_quotation_with_schedule(uuid,uuid,uuid,jsonb,text,date,text,text,numeric,text,text,text,text,text,jsonb) from public,anon;
grant execute on function public.update_quotation_with_schedule(uuid,uuid,uuid,jsonb,text,date,text,text,numeric,text,text,text,text,text,jsonb) to authenticated;
