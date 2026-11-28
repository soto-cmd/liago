"use client";
import {useState} from "react";
import {Plus,Trash2} from "lucide-react";

export type EventSegment={date:string;description:string};
export function QuotationEventSchedule({initialDate="",initialSegments=[]}:{
 initialDate?:string;initialSegments?:EventSegment[]
}){
 const [segments,setSegments]=useState<EventSegment[]>(()=>{
  const available=Array.isArray(initialSegments)?initialSegments.filter(x=>x&&typeof x.date==="string"&&typeof x.description==="string"):[];
  return available.length?available:[{date:initialDate,description:""}];
 });
 const update=(i:number,patch:Partial<EventSegment>)=>setSegments(old=>old.map((s,j)=>i===j?{...s,...patch}:s));
 const first=segments[0]||{date:"",description:""};
 const extrasValid=segments.slice(1).every(s=>Boolean(s.date)&&s.description.trim().length<=180);
 return <div className="md:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
   <div className="flex flex-wrap items-center justify-between gap-2">
     <div><h4 className="text-sm font-bold text-slate-800">Fechas y partes del evento</h4>
       <p className="mt-0.5 text-xs font-normal text-slate-500">Para bodas u otros servicios que se realizan en dos o más días.</p></div>
     <button type="button" onClick={()=>setSegments(v=>v.length<10?[...v,{date:"",description:""}]:v)}
       disabled={segments.length>=10} className="liago-btn-secondary text-xs disabled:opacity-50"><Plus className="h-4 w-4"/> Agregar otra fecha</button>
   </div>
   <div className="mt-3 space-y-2">
     {segments.map((segment,i)=><div key={i} className="grid items-end gap-2 rounded-lg border border-slate-200 bg-white p-2 sm:grid-cols-[170px_minmax(0,1fr)_auto]">
       <label className="text-xs font-semibold text-slate-700">Fecha {i+1}
        <input type="date" required={i>0} value={segment.date} onChange={e=>update(i,{date:e.target.value})} className="liago-input mt-1 w-full"/>
       </label>
       <label className="text-xs font-semibold text-slate-700">Descripción de la parte {i+1}
        <input value={segment.description} maxLength={180} onChange={e=>update(i,{description:e.target.value})}
          placeholder={i===0?"Ej. Ceremonia religiosa":"Ej. Celebración y recepción"} className="liago-input mt-1 w-full"/>
       </label>
       {i>0?<button type="button" aria-label={"Quitar fecha "+(i+1)} onClick={()=>setSegments(old=>old.filter((_,j)=>j!==i))}
         className="rounded-lg p-2 text-red-700 hover:bg-red-50"><Trash2 className="h-4 w-4"/></button>:
         <span className="hidden w-8 sm:block"/>}
     </div>)}
   </div>
   {!extrasValid?<p role="alert" className="mt-2 text-xs text-red-700">Completá las fechas adicionales antes de guardar.</p>:null}
   <input type="hidden" name="event_date" value={first.date}/>
   <input type="hidden" name="event_segments" value={JSON.stringify(segments.filter(s=>Boolean(s.date)).map(s=>({date:s.date,description:s.description.trim()})))}/>
 </div>;
}
