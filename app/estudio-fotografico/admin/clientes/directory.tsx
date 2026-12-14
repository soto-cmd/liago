"use client";
import { useState, useTransition } from "react";
import { commercialOrgIds,studioClientServices,type DirectoryCustomer,type Profile } from "@/components/aym-studio/client-services";
import { saveServiceProfile } from "./actions";

const input="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
const pageSize=10;
const key=(v:string)=>v.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("es").trim();
const orgLabel=(id:string)=>id===commercialOrgIds[0]?"A&M Estudio":"Adrián Soto · Servicios";
const dateLabel=(date:string)=>date.split("-").reverse().join("/");

function EditProfile({client,profile}:{client:DirectoryCustomer;profile:Profile|undefined}) {
  const [message,setMessage]=useState<{ok:boolean;message:string}|null>(null);
  const [busy,start]=useTransition();
  return <form action={data=>start(async()=>setMessage(await saveServiceProfile(data)))} className="grid gap-2 border-t border-slate-100 p-3 sm:grid-cols-2">
    <input type="hidden" name="id" value={client.id}/>
    <fieldset className="sm:col-span-2"><legend className="text-sm font-medium">Servicios</legend><div className="flex flex-wrap gap-3 text-sm">
      {Object.entries(studioClientServices).map(([id,label])=><label key={id}><input type="checkbox" name="services" value={id} defaultChecked={profile?.services.some(x=>x===id)} /> {label}</label>)}
    </div></fieldset>
    <label className="grid gap-1 text-sm">Cumpleaños confirmado del cliente<input name="birthday" type="date" className={input} defaultValue={profile?.birthday??""}/></label>
    <label className="grid gap-1 text-sm">Nombre(s) de hijos<input name="children" maxLength={500} className={input} defaultValue={profile?.children??""}/></label>
    {profile?.source_date?<p className="text-xs text-slate-600 sm:col-span-2">Fecha de Notion: {dateLabel(profile.source_date)} · {profile.source_date_kind==="evento"?"Fecha del evento":"Significado sin confirmar"}. No es el cumpleaños confirmado.</p>:null}
    <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
      <button type="submit" disabled={busy} className="rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy?"Guardando…":"Guardar ficha"}</button>
      {profile?.source_url?<a className="text-sm text-teal-800" href={profile.source_url} target="_blank" rel="noopener noreferrer">Fuente en Notion</a>:null}
      {message?<p role={message.ok?"status":"alert"} className={"text-sm "+(message.ok?"text-teal-800":"text-red-800")}>{message.message}</p>:null}
    </div>
  </form>;
}
export function ClientDirectory({customers,profiles}:{customers:DirectoryCustomer[];profiles:Profile[]}){
  const [query,setQuery]=useState(""),[category,setCategory]=useState(""),[org,setOrg]=useState(""),[page,setPage]=useState(0);
  const profileMap=new Map(profiles.map(x=>[x.customer_id,x]));
  const rows=customers.filter(c=>{
    const services=profileMap.get(c.id)?.services??[];
    return (!org||org===c.organization_id)&&key(c.name+" "+(c.customer_code??"")).includes(key(query))
      &&(!category||(category==="pending"?services.length===0:services.some(x=>x===category)));
  });
  const pageCount=Math.max(1, Math.ceil(rows.length/pageSize)), active=Math.min(page,pageCount-1);
  return <section className="space-y-2">
    <div className="flex flex-wrap gap-2">
      <input aria-label="Buscar cliente" type="search" placeholder="Nombre o código" className={input+" min-w-40 flex-1"} value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/>
      <select className={input} aria-label="Filtrar por servicio" value={category} onChange={e=>{setCategory(e.target.value);setPage(0);}}><option value="">Todos los servicios</option>{Object.entries(studioClientServices).map(([id,label])=><option key={id} value={id}>{label}</option>)}<option value="pending">Por clasificar</option></select>
      <select className={input} aria-label="Filtrar por empresa" value={org} onChange={e=>{setOrg(e.target.value);setPage(0);}}><option value="">Ambas empresas</option>{commercialOrgIds.map(id=><option value={id} key={id}>{orgLabel(id)}</option>)}</select>
    </div>
    <p className="text-xs text-slate-600" aria-live="polite">{rows.length} {rows.length===1?"ficha":"fichas"}{customers.length===1000?" · Se muestran hasta 1.000.":""}</p>
    {rows.slice(active*pageSize,(active+1)*pageSize).map(client=>{
      const p=profileMap.get(client.id);
      return <details key={client.id} className="rounded-lg border border-slate-200 bg-white">
        <summary className="cursor-pointer px-3 py-2 text-sm"><strong className="break-words">{client.name}</strong><span className="ml-2 text-xs text-slate-600">{orgLabel(client.organization_id)}</span>
          <span className="ml-2 inline-flex flex-wrap gap-1">{p?.services.length?p.services.map(service=><span key={service} className="rounded bg-teal-50 px-1.5 py-0.5 text-xs text-teal-900">{studioClientServices[service]}</span>):<span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">Por clasificar</span>}</span>
        </summary>
        <EditProfile client={client} profile={p}/>
      </details>;
    })}
    {!rows.length?<p className="text-sm text-slate-600">No hay clientes con esos filtros.</p>:null}
    {pageCount>1?<nav className="flex items-center gap-2 text-sm" aria-label="Páginas de clientes"><button type="button" className={input} disabled={active===0} onClick={()=>setPage(active-1)}>Anterior</button><span>{active+1} de {pageCount}</span><button type="button" className={input} disabled={active+1===pageCount} onClick={()=>setPage(active+1)}>Siguiente</button></nav>:null}
  </section>;
}
