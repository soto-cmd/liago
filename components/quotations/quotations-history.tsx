"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

type QuotationRow = {
  id: string;
  number: number;
  issued_at: string;
  total: number;
  status: string;
  customers: { name: string } | null;
};
const statuses: Record<string, string> = {
  DRAFT: "Preparada", SENT: "Enviada", ACCEPTED: "Aceptada",
  REJECTED: "Rechazada", CANCELED: "Anulada",
};
const statusColors: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700", SENT: "bg-blue-50 text-blue-700",
  ACCEPTED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-rose-50 text-rose-700", CANCELED: "bg-amber-50 text-amber-800",
};
const PAGE_SIZE = 10;
const norm = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");

export function QuotationsHistory({quotes, currency}:{quotes:QuotationRow[];currency:string}) {
  const [search,setSearch] = useState("");
  const [status,setStatus] = useState("ALL");
  const [page,setPage] = useState(1);
  const stats = useMemo(()=>({
    total:quotes.length,
    pending:quotes.filter(q=>q.status==="DRAFT"||q.status==="SENT").length,
    accepted:quotes.filter(q=>q.status==="ACCEPTED").length,
  }),[quotes]);
  const results = useMemo(()=>{
    const term=norm(search.trim());
    return quotes.filter(q=>(status==="ALL"||q.status===status)&&
      (!term||norm([q.number,String(q.number).padStart(4,"0"),q.customers?.name||"",statuses[q.status]||q.status].join(" ")).includes(term)));
  },[quotes,search,status]);
  const pages=Math.max(1,Math.ceil(results.length/PAGE_SIZE));
  const current=Math.min(page,pages);
  const visible=results.slice((current-1)*PAGE_SIZE,current*PAGE_SIZE);
  const changeSearch=(value:string)=>{setSearch(value);setPage(1);};
  const changeStatus=(value:string)=>{setStatus(value);setPage(1);};
  return <section className="liago-card overflow-hidden">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 md:px-5">
      <div><h2 className="font-bold text-slate-950">Historial de cotizaciones</h2>
        <p className="text-xs text-slate-500">Últimas {quotes.length} cotizaciones cargadas</p></div>
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-md bg-slate-100 px-2.5 py-1.5 text-slate-700">Total: <strong>{stats.total}</strong></span>
        <span className="rounded-md bg-blue-50 px-2.5 py-1.5 text-blue-800">Por gestionar: <strong>{stats.pending}</strong></span>
        <span className="rounded-md bg-emerald-50 px-2.5 py-1.5 text-emerald-800">Aceptadas: <strong>{stats.accepted}</strong></span>
      </div>
    </div>
    <div className="grid gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_190px] md:px-5">
      <label className="relative block">
        <span className="sr-only">Buscar cotización</span>
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/>
        <input type="search" className="liago-input w-full pl-9" value={search} onChange={e=>changeSearch(e.target.value)} placeholder="Buscar por número o cliente"/>
      </label>
      <label><span className="sr-only">Filtrar por estado</span><select className="liago-input w-full" value={status} onChange={e=>changeStatus(e.target.value)}>
        <option value="ALL">Todos los estados</option>
        {Object.entries(statuses).map(([value,name])=><option value={value} key={value}>{name}</option>)}
      </select></label>
    </div>
    {results.length ? <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600"><tr>
            <th className="px-4 py-2.5 md:px-5">N.º</th><th className="px-4 py-2.5">Cliente</th>
            <th className="px-4 py-2.5">Fecha</th><th className="px-4 py-2.5 text-right">Total</th>
            <th className="px-4 py-2.5">Estado</th><th className="px-4 py-2.5 text-right md:px-5">Acción</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">{visible.map(q=><tr key={q.id} className="hover:bg-slate-50/70">
            <td className="px-4 py-3 font-semibold tabular-nums md:px-5">{String(q.number).padStart(4,"0")}</td>
            <td className="px-4 py-3 font-medium">{q.customers?.name||"Cliente no disponible"}</td>
            <td className="whitespace-nowrap px-4 py-3 text-slate-600">{new Date(q.issued_at).toLocaleDateString("es-PY",{timeZone:"America/Asuncion"})}</td>
            <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">{Number(q.total).toLocaleString("es-PY",{maximumFractionDigits:2})} {currency}</td>
            <td className="px-4 py-3"><span className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${statusColors[q.status]||"bg-slate-100 text-slate-700"}`}>{statuses[q.status]||q.status}</span></td>
            <td className="px-4 py-3 text-right md:px-5"><Link href={"/app/quotations/"+q.id} className="font-semibold text-blue-700 hover:underline">Abrir</Link></td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs text-slate-600 md:px-5">
        <span>Mostrando {(current-1)*PAGE_SIZE+1}–{Math.min(current*PAGE_SIZE,results.length)} de {results.length}</span>
        <div className="flex items-center gap-2"><button type="button" aria-label="Página anterior" disabled={current===1} onClick={()=>setPage(current-1)} className="rounded-md border p-1.5 disabled:opacity-35"><ChevronLeft className="h-4 w-4"/></button>
          <span>Página {current} de {pages}</span>
          <button type="button" aria-label="Página siguiente" disabled={current===pages} onClick={()=>setPage(current+1)} className="rounded-md border p-1.5 disabled:opacity-35"><ChevronRight className="h-4 w-4"/></button></div>
      </div>
    </> : <div className="p-6 text-center text-sm text-slate-500">{quotes.length?"No hay cotizaciones que coincidan con los filtros.":"Todavía no hay cotizaciones registradas en esta empresa."}</div>}
  </section>;
}
