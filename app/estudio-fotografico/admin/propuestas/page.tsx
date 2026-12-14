import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { STUDIO_ADMIN, dateLabel, clockLabel } from "@/components/aym-studio/calendar-time";
import { studioSession } from "../access";
import { reviewEventProposal } from "./actions";
import { ProposalForm } from "./form";

export const dynamic="force-dynamic";
export const metadata: Metadata={title:"Propuestas de eventos | A&M",robots:{index:false,follow:false}};
const statuses={pending:"Pendiente",confirmed:"Confirmada · Falta cargar",registered:"Cargada",declined:"No aprobada"} as const;
const notices={confirmed:"Propuesta confirmada. Cargá el evento en Google Calendar.",registered:"Marcada como cargada.",declined:"Propuesta no aprobada.",error:"No se pudo cambiar el estado de la propuesta."} as const;
const button="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-teal-900 hover:bg-teal-50";

type Proposal={id:string;title:string;starts_at:string;ends_at:string|null;location:string;notes:string;status:keyof typeof statuses};
export default async function ProposalsPage({ searchParams }:{ searchParams:Promise<{resultado?:string}> }) {
  const {role,supabase}=await studioSession(), owner=role==="owner";
  if (role==="none") notFound();
  if (!owner) {
    const {data,error}=await supabase.from("aym_studio_calendar_connection").select("singleton").maybeSingle();
    if (error || !data) notFound();
  }
  const [{resultado}, result]=await Promise.all([searchParams,supabase.from("aym_studio_event_proposals")
    .select("id,title,starts_at,ends_at,location,notes,status").order("created_at",{ascending:false}).limit(150)]);
  const entries=(result.data??[]) as Proposal[];
  const open=entries.filter(row=>row.status==="pending" || row.status==="confirmed"), closed=entries.filter(row=>row.status==="registered" || row.status==="declined");
  const cards=(rows:Proposal[]) => rows.map(r=><li key={r.id} className="rounded-xl border border-slate-200 bg-white p-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{r.title}</h3><span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{statuses[r.status]}</span></div>
    <p className="mt-1 text-sm text-slate-600 capitalize">{dateLabel(r.starts_at)} · {clockLabel(r.starts_at)}{r.ends_at?" a "+(r.ends_at.slice(0,10)!==r.starts_at.slice(0,10)?dateLabel(r.ends_at)+" ":"")+clockLabel(r.ends_at):""}{r.location?" · "+r.location:""}</p>
    {r.notes ? <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{r.notes}</p>:null}
    {owner && r.status==="pending" ? <form action={reviewEventProposal} className="mt-2 flex flex-wrap gap-2"><input type="hidden" name="id" value={r.id}/><button className={button} name="status" value="confirmed">Confirmar propuesta</button><button className={button} name="status" value="declined">No aprobar</button></form> : null}
    {owner && r.status==="confirmed" ? <form action={reviewEventProposal} className="mt-2 flex flex-wrap gap-2"><input type="hidden" name="id" value={r.id}/><a className={button} href="https://calendar.google.com/calendar/u/0/r" target="_blank" rel="noopener noreferrer">Abrir Google Calendar</a><button className={button} name="status" value="registered">Marcar como cargada</button></form> : null}
  </li>);
  return <main className="mx-auto max-w-4xl space-y-3 px-3 py-4 text-slate-900 sm:px-6">
    <header className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold text-teal-800">A&amp;M Producciones</p><h1 className="text-xl font-bold">Propuestas de eventos</h1></div><Link className={button} href={STUDIO_ADMIN+"?vista=calendario"}>Volver al calendario</Link></header>
    {resultado && Object.hasOwn(notices,resultado)?<p className="text-sm" role="status">{notices[resultado as keyof typeof notices]}</p>:null}
    {!owner?<ProposalForm/>:null}
    {result.error?<p role="alert" className="text-sm text-red-800">No se pudieron cargar las propuestas.</p>:<>
      <section className="space-y-2"><h2 className="font-bold">{owner?"Por revisar o cargar":"Mis propuestas activas"}</h2>{open.length?<ul className="grid gap-2">{cards(open)}</ul>:<p className="text-sm text-slate-600">No hay propuestas activas.</p>}</section>
      {closed.length?<details className="rounded-lg border border-slate-200 bg-white p-3"><summary className="cursor-pointer text-sm font-semibold">Historial ({closed.length})</summary><ul className="mt-2 grid gap-2">{cards(closed)}</ul></details>:null}
    </>}
  </main>;
}
