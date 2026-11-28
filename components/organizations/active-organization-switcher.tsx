"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { setActiveOrganizationAction } from "@/app/app/organizations/actions";

type OrganizationOption = { id:string; name:string };
export function ActiveOrganizationSwitcher({
  activeId, organizations, destination, compact=false
}:{
  activeId:string; organizations:OrganizationOption[]; destination?:"receipt"|"sales"|"current"; compact?:boolean
}){
  const path=usePathname();
  const [selected,setSelected]=useState(activeId);
  const [pending,setPending]=useState(false);
  if(organizations.length<2)return compact
    ?<span className="truncate text-xs font-semibold text-slate-700">{organizations[0]?.name||"Empresa"}</span>
    :null;
  const returnTo=destination==="receipt"?"/app/sales?new=1":
    destination==="sales"?"/app/sales?new=1":
    (path==="/app/quotations"?"/app/quotations?new=1":
     path==="/app/sales"?"/app/sales?new=1":
     path.startsWith("/app/payments")?"/app/payments":
     path.startsWith("/app/customers")?"/app/customers":
     path.startsWith("/app/services")?"/app/services":
     path.startsWith("/app/products")?"/app/products":"/app");
  return <form action={setActiveOrganizationAction} className={compact?"min-w-0":"min-w-0 rounded-xl border border-blue-100 bg-blue-50/50 p-3"}>
    {!compact?<label htmlFor="organization-switcher-context" className="mb-1 block text-xs font-semibold text-slate-600">Empresa que emite el documento</label>:null}
    <input type="hidden" name="returnTo" value={returnTo}/>
    <select id={compact?undefined:"organization-switcher-context"} name="organizationId"
      aria-label="Empresa activa" value={selected} disabled={pending}
      className={"liago-input w-full max-w-full text-sm "+(compact?"min-w-0 max-w-56 truncate":"")}
      onChange={e=>{
        const next=e.target.value;
        if(next===activeId)return;
        if(!window.confirm("¿Cambiar de empresa? Los datos sin guardar en esta pantalla se perderán.")){setSelected(activeId);return;}
        setSelected(next);setPending(true);
        e.currentTarget.form?.requestSubmit();
      }}>
      {organizations.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}
    </select>
    {!compact?<p className="mt-1.5 text-xs text-slate-600">Clientes, numeración y comprobantes corresponden únicamente a la empresa seleccionada.</p>:null}
  </form>;
}
