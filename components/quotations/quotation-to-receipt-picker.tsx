"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FileText } from "lucide-react";

type QuoteOption = {
  id: string;
  number: number;
  status: string;
  total: number;
  customerName: string;
  eventName: string | null;
};

export function QuotationToReceiptPicker({quotations,currency}:{
  quotations:QuoteOption[];
  currency:string;
}){
  const [selected,setSelected]=useState("");
  const quotation=useMemo(()=>quotations.find(q=>q.id===selected),[quotations,selected]);
  return <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 md:p-4">
    <div className="mb-2 flex items-start gap-2">
      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-blue-700"/>
      <div>
        <h3 className="text-sm font-bold text-slate-900">Generar recibo desde una cotización</h3>
        <p className="mt-0.5 text-xs text-slate-600">
          Reutilizá el cliente, los conceptos y los importes ya cotizados. No se duplicará la venta.
        </p>
      </div>
    </div>
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <label className="min-w-0 flex-1">
        <span className="sr-only">Cotización existente</span>
        <select className="liago-input w-full" value={selected} onChange={e=>setSelected(e.target.value)}>
          <option value="">Seleccionar cotización existente</option>
          {quotations.map(q=><option key={q.id} value={q.id}>
            COT-{String(q.number).padStart(4,"0")} · {q.customerName}{q.eventName?" · "+q.eventName:""} · {Number(q.total).toLocaleString("es-PY")} {currency} · {q.status==="ACCEPTED"?"Aceptada":q.status==="SENT"?"Enviada":"Preparada"}
          </option>)}
        </select>
      </label>
      {quotation?<Link className="liago-btn-primary justify-center whitespace-nowrap" href={"/app/quotations/"+quotation.id}>
        {quotation.status==="ACCEPTED"?"Continuar al cobro":"Revisar / aceptar"}
      </Link>:<span className="liago-btn-primary cursor-not-allowed justify-center opacity-50" aria-disabled="true">Seleccionar cotización</span>}
    </div>
    {!quotations.length?<p className="mt-2 text-xs text-slate-600">No hay cotizaciones pendientes de conversión en esta empresa.</p>:null}
    {quotation?<p className="mt-2 text-xs text-blue-900">
      {quotation.status==="ACCEPTED"
        ?"Al continuar podrás registrar el importe efectivamente recibido y generar el comprobante."
        :"Primero se confirma la aceptación del cliente; después se genera el cobro desde esa misma cotización."}
    </p>:null}
  </div>;
}
