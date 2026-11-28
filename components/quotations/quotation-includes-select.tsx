"use client";

import { useMemo, useState } from "react";
import { Check, Pencil, Plus, X } from "lucide-react";

type Props={previousValues:string[];photographyOnly?:boolean;initialValue?:string};
const photographyOptions=[
 "Cobertura fotográfica del evento",
 "Fotografías editadas",
 "Fotos digitales por WhatsApp",
 "Fotos digitales por Google Drive",
 "Sesión fotográfica previa",
 "Sesión fotográfica posterior",
 "Tomas aéreas con dron",
 "Video resumen del evento",
 "Impresiones fotográficas",
];
const normalize=(value:string)=>value.trim().replace(/\s+/g," ").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("es");
const canonical=(value:string)=>normalize(value)==="video del evento"?"Video resumen del evento":value.trim().replace(/\s+/g," ");
function unique(values:string[]){
 const seen=new Set<string>();
 return values.map(canonical).filter(value=>{
  const key=normalize(value);
  if(!key||seen.has(key))return false;
  seen.add(key);return true;
 });
}
export function QuotationIncludesSelect({previousValues,photographyOnly=false,initialValue=""}:Props){
 const [selected,setSelected]=useState<string[]>(()=>unique(initialValue.split(/\r?\n/)));
 const [customOptions,setCustomOptions]=useState<string[]>([]);
 const [search,setSearch]=useState("");
 const [newValue,setNewValue]=useState("");
 const [showNew,setShowNew]=useState(false);
 const [editing,setEditing]=useState<string|null>(null);
 const [editValue,setEditValue]=useState("");
 const [error,setError]=useState("");
 const options=useMemo(()=>{
  const historical=[...previousValues,initialValue].flatMap(v=>v.split(/\r?\n/));
  const seeds=photographyOnly?photographyOptions:["Fotos digitales por WhatsApp","Fotos digitales por Google Drive"];
  return unique([...seeds,...historical,...customOptions]).sort((a,b)=>a.localeCompare(b,"es"));
 },[previousValues,photographyOnly,initialValue,customOptions]);
 const current=selected.join("\n");
 const filtered=options.filter(value=>normalize(value).includes(normalize(search)));
 const has=(value:string)=>selected.some(s=>normalize(s)===normalize(value));
 function toggle(value:string){
  const key=normalize(value);
  setSelected(old=>old.some(s=>normalize(s)===key)
   ?old.filter(s=>normalize(s)!==key)
   :old.join("\n").length+value.length+1<=2500?[...old,value]:old);
 }
 function addNew(){
  const value=canonical(newValue.replace(/[\r\n]+/g," "));
  if(!value||value.length>250||current.length+value.length+1>2500)return;
  const existing=options.find(s=>normalize(s)===normalize(value));
  const chosen=existing||value;
  if(!existing)setCustomOptions(old=>unique([...old,chosen]));
  setSelected(old=>unique([...old,chosen]));
  setNewValue("");setShowNew(false);setSearch("");setError("");
 }
 function saveEdit(){
  if(editing===null)return;
  const value=canonical(editValue.replace(/[\r\n]+/g," "));
  if(!value||value.length>250){setError("Ingresá una descripción válida de hasta 250 caracteres.");return;}
  if(selected.some(s=>s!==editing&&normalize(s)===normalize(value))){
    setError("Este elemento ya está incluido.");return;
  }
  const updated=selected.map(s=>s===editing?value:s);
  if(updated.join("\n").length>2500){setError("La lista supera el límite de 2500 caracteres.");return;}
  setSelected(updated);setCustomOptions(old=>unique([...old,value]));
  setEditing(null);setEditValue("");setError("");
 }
 return <div className="space-y-2 text-sm">
  <div className="flex flex-wrap items-center justify-between gap-2">
   <label htmlFor="included-search" className="font-semibold text-slate-800">El servicio incluye</label>
   <span className="text-xs text-slate-500">{selected.length} seleccionados</span>
  </div>
  <p className="text-xs text-slate-600">Seleccioná solo los entregables acordados. Podés editar la descripción de cada uno o quitarlo antes de guardar.</p>
  <div className="rounded-xl border border-slate-200 bg-white p-3">
   <input id="included-search" value={search} onChange={e=>setSearch(e.target.value)}
     placeholder="Buscar entregables" className="liago-input mb-3"/>
   <div className="grid max-h-48 gap-1 overflow-y-auto sm:grid-cols-2">
    {filtered.map(value=><label key={value} className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-2 text-sm hover:bg-slate-50">
      <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-blue-700"
        checked={has(value)} onChange={()=>toggle(value)}/>
      <span>{value}</span>
     </label>)}
    {!filtered.length?<p className="px-2 py-3 text-sm text-slate-500">No se encontraron opciones. Podés agregar una nueva.</p>:null}
   </div>
   <button type="button" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue-700"
      onClick={()=>setShowNew(v=>!v)}><Plus className="h-4 w-4"/> Agregar entregable personalizado</button>
   {showNew?<div className="mt-2 flex flex-wrap gap-2">
    <input aria-label="Nuevo elemento incluido" maxLength={250} value={newValue}
      onChange={e=>setNewValue(e.target.value)}
      onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();addNew();}}}
      className="liago-input min-w-0 flex-1" placeholder="Ej. Álbum de 30 fotografías"/>
    <button type="button" onClick={addNew} disabled={!newValue.trim()} className="liago-btn-secondary disabled:opacity-40">Añadir</button>
   </div>:null}
  </div>
  {selected.length>0?<div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
   <div className="mb-2 flex items-center justify-between gap-2">
    <strong className="text-xs text-slate-700">Incluidos en esta cotización</strong>
    <span className="text-xs text-slate-500">Se imprimirán en el PDF</span>
   </div>
   <div className="space-y-1.5" aria-label="Elementos incluidos seleccionados">
   {selected.map(value=><div key={value} className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5">
      <Check className="h-3.5 w-3.5 shrink-0 text-blue-700"/>
      {editing===value?<input aria-label="Editar descripción del incluido" autoFocus maxLength={250} value={editValue} onChange={e=>setEditValue(e.target.value)}
        onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();saveEdit();}if(e.key==="Escape")setEditing(null);}}
        className="liago-input min-w-0 flex-1"/>:<span className="min-w-0 flex-1 text-xs text-slate-800">{value}</span>}
      {editing===value?<button type="button" onClick={saveEdit} className="text-xs font-semibold text-blue-700">Guardar</button>:
       <button type="button" aria-label={"Editar "+value} onClick={()=>{setEditing(value);setEditValue(value);setError("");}} className="rounded p-1 text-slate-600 hover:bg-slate-100"><Pencil className="h-3.5 w-3.5"/></button>}
      <button type="button" aria-label={editing===value?"Cancelar edición":"Quitar "+value}
       onClick={()=>editing===value?setEditing(null):toggle(value)} className="rounded p-1 text-red-600 hover:bg-red-50"><X className="h-3.5 w-3.5"/></button>
    </div>)}
   </div>
  </div>:<p className="text-xs text-slate-500">Sin entregables seleccionados. Marcá únicamente lo que corresponda.</p>}
  {error?<p role="alert" className="text-xs text-red-700">{error}</p>:null}
  <input type="hidden" name="included_services" value={current}/>
 </div>;
}
