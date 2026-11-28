-- Editar exclusivamente la fecha de emisión de una cotización no aceptada.
-- No altera el número, cliente, conceptos, cobros ni el instante de creación.
create or replace function public.update_quotation_issue_date(
  p_organization_id uuid,
  p_quotation_id uuid,
  p_issued_date date
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_quote public.quotations%rowtype;
  v_time time;
begin
  if auth.uid() is null or not exists (
    select 1 from public.organization_members m
    where m.organization_id = p_organization_id
      and m.user_id = auth.uid()
      and m.status = 'ACTIVE'
      and m.deleted_at is null
      and m.role in ('OWNER','ADMIN','MANAGER','SELLER','CASHIER')
  ) then
    raise exception 'Sin permisos';
  end if;
  if p_issued_date is null or p_issued_date < date '2000-01-01'
      or p_issued_date > date '2100-12-31' then
    raise exception 'Fecha inválida';
  end if;
  select * into v_quote from public.quotations
    where id=p_quotation_id and organization_id=p_organization_id
    for update;
  if not found then raise exception 'Cotización inexistente'; end if;
  if v_quote.sale_id is not null or v_quote.status not in ('DRAFT','SENT')
  then raise exception 'Cotización cerrada para edición'; end if;

  v_time := (v_quote.issued_at at time zone 'America/Asuncion')::time;
  update public.quotations
  set issued_at = (p_issued_date::timestamp + v_time) at time zone 'America/Asuncion'
  where id = p_quotation_id and organization_id = p_organization_id;
end;
$$;
revoke all on function public.update_quotation_issue_date(uuid,uuid,date) from public, anon;
grant execute on function public.update_quotation_issue_date(uuid,uuid,date) to authenticated;
