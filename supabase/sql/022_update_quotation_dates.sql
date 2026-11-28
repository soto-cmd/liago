-- Permite corregir fechas de cotizaciones sin modificar importes, numeración o aceptación.
-- Las aceptadas solo pueden ser corregidas por OWNER, ADMIN o MANAGER.
create or replace function public.update_quotation_dates(
 p_organization_id uuid,
 p_quotation_id uuid,
 p_event_date date,
 p_issued_date date
) returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
 v_quote public.quotations%rowtype;
 v_role text;
 v_local_time time;
 v_segments jsonb;
begin
 select m.role into v_role
 from public.organization_members m
 where m.organization_id=p_organization_id and m.user_id=auth.uid()
 and m.status='ACTIVE' and m.deleted_at is null;
 if v_role is null or v_role not in ('OWNER','ADMIN','MANAGER','SELLER','CASHIER') then
   raise exception 'Sin permisos';
 end if;
 if p_issued_date is null or p_issued_date not between date '2000-01-01' and date '2100-12-31'
   or (p_event_date is not null and p_event_date not between date '2000-01-01' and date '2100-12-31')
 then raise exception 'Fecha inválida'; end if;
 select * into v_quote from public.quotations
 where id=p_quotation_id and organization_id=p_organization_id for update;
 if not found then raise exception 'Cotización inexistente'; end if;
 if v_quote.sale_id is not null or v_quote.status not in ('DRAFT','SENT','ACCEPTED') then
   raise exception 'Cotización cerrada para cambios de fecha';
 end if;
 if v_quote.status='ACCEPTED' and v_role not in ('OWNER','ADMIN','MANAGER') then
   raise exception 'Solo un administrador puede corregir fechas aceptadas';
 end if;

 v_segments:=v_quote.event_segments;
 if jsonb_array_length(v_segments)>0 then
   if p_event_date is null then raise exception 'Una agenda existente requiere fecha principal'; end if;
   v_segments:=jsonb_set(v_segments,'{0,date}',to_jsonb(to_char(p_event_date,'YYYY-MM-DD')),false);
 end if;
 v_local_time:=(v_quote.issued_at at time zone 'America/Asuncion')::time;
 if v_quote.event_date is distinct from p_event_date
    or (v_quote.issued_at at time zone 'America/Asuncion')::date is distinct from p_issued_date then
  update public.quotations
  set event_date=p_event_date,
      event_segments=v_segments,
      issued_at=(p_issued_date::timestamp+v_local_time) at time zone 'America/Asuncion'
  where id=p_quotation_id and organization_id=p_organization_id;
  insert into public.audit_logs(organization_id,actor_user_id,action,module,record_id,old_data,new_data)
  values (p_organization_id,auth.uid(),'UPDATE_DATES','quotations',p_quotation_id::text,
   jsonb_build_object('event_date',v_quote.event_date,'issued_date',(v_quote.issued_at at time zone 'America/Asuncion')::date),
   jsonb_build_object('event_date',p_event_date,'issued_date',p_issued_date));
 end if;
end;
$fn$;
revoke all on function public.update_quotation_dates(uuid,uuid,date,date) from public, anon;
grant execute on function public.update_quotation_dates(uuid,uuid,date,date) to authenticated;
