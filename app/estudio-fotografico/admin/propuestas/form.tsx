"use client";
import { useActionState, useEffect, useState } from "react";
import { proposeEvent } from "./actions";

const empty={title:"",starts:"",ends:"",location:"",notes:""};
const field="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm";
export function ProposalForm() {
  const [values,setValues]=useState(empty);
  const [state,action,pending]=useActionState(proposeEvent,{ok:false,text:""});
  useEffect(()=>{if(state.ok)setValues(empty);},[state]);
  return <form action={action} className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-2">
    <div className="sm:col-span-2"><h2 className="font-bold">Proponer un evento</h2><p className="text-sm text-slate-600">Adrián lo revisará. Enviarlo no reserva la fecha ni crea una cita.</p></div>
    {([
      ["title","Nombre del evento","text",160,true],
      ["location","Lugar","text",180,false],
      ["starts","Inicio · Hora de Paraguay","datetime-local",undefined,true],
      ["ends","Fin (opcional)","datetime-local",undefined,false],
    ] as const).map(([key,label,type,maxLength,required])=><label key={key} className="text-sm">{label}
      <input className={field} name={key} type={type} maxLength={maxLength} required={required} value={values[key]}
        onChange={e=>setValues(old=>({...old,[key]:e.target.value}))}/>
    </label>)}
    <label className="text-sm sm:col-span-2">Notas<textarea name="notes" rows={2} maxLength={2000} className={field} value={values.notes}
      onChange={e=>setValues(old=>({...old,notes:e.target.value}))}/></label>
    <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
      <button type="submit" disabled={pending} className="rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending?"Enviando…":"Enviar a Adrián"}</button>
      {state.text ? <p className={state.ok?"text-sm text-teal-800":"text-sm text-red-800"} role={state.ok?"status":"alert"}>{state.text}</p> : null}
    </div>
  </form>;
}
