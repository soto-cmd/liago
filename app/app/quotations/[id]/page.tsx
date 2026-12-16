import { cleanServiceDescription } from "@/lib/billing/service-description";
import { DocumentLogo } from "@/components/common/document-logo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/common/print-button";
import { ExportJpgButton } from "@/components/common/export-jpg-button";
import { QuotationReceiptForm } from "@/components/quotations/quotation-receipt-form";
import { acceptQuotationAction, removeQuotationAction } from "./actions";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";

const statusNames:Record<string,string>={DRAFT:"Preparada",SENT:"Enviada",ACCEPTED:"Aceptada",REJECTED:"Rechazada",CANCELED:"Anulada"};
export default async function QuotationDetail({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {id}=await params;
 const messages=await searchParams;
 const {supabase,organizationId,organization,role}=await requireActiveOrganization();
 const canWrite=["OWNER","ADMIN","MANAGER","SELLER","CASHIER"].includes(role);
 const [{data:q},{data:items},{data:company},{data:branches}]=await Promise.all([
  supabase.from("quotations").select("id,customer_id,number,issued_at,event_name,event_date,event_segments,event_location,event_time,included_services,payment_terms,payment_methods,bank_details,notes,currency,subtotal,total,deposit,status,sale_id,accepted_at,customers(name,phone,whatsapp,email,address,city)").eq("id",id).eq("organization_id",organizationId).maybeSingle(),
  supabase.from("quotation_items").select("id,description,quantity,unit_price,line_total").eq("quotation_id",id).eq("organization_id",organizationId),
  supabase.from("organizations").select("name,legal_name,phone,email,address,city,logo_url").eq("id",organizationId).maybeSingle(),
  supabase.from("branches").select("id,name").eq("organization_id",organizationId).eq("status","ACTIVE").is("deleted_at",null).order("is_main",{ascending:false})
 ]);
 if(!q) notFound();
 const customer=q.customers as unknown as {name:string;phone:string|null;whatsapp:string|null;email:string|null;address:string|null;city:string|null}|null;
 const money=(n:number|string)=> (q.currency==="PYG"?"₲ ":"")+Number(n).toLocaleString("es-PY",{maximumFractionDigits:2})+(q.currency!=="PYG"?" "+(q.currency||organization.currency):"");
 const date=(v:string)=>new Date(v+"T12:00:00").toLocaleDateString("es-PY",{day:"2-digit",month:"2-digit",year:"numeric"});
 const issued=new Date(q.issued_at).toLocaleDateString("es-PY",{timeZone:"America/Asuncion"});
 const isAM=organization.name.toLowerCase().includes("a&m estudio");
 const logo=company?.logo_url || (isAM?"/am-estudio-logo.svg":null);
 const savedIncludes:string[]=(q.included_services||"").split(/\r?\n/).map((s:string)=>s.trim()).filter(Boolean);
 const includes:string[]=[...new Map<string,string>(savedIncludes.map((v:string)=>{
   const cleaned=v==="Video del evento"?"Video resumen del evento":v;
   return [cleaned.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("es"),cleaned] as [string,string];
 })).values()].filter((v:string)=>v!=="Entrega de fotografías en formato digital" ||
   !savedIncludes.some((s:string)=>["Fotos digitales por WhatsApp","Fotos digitales por Google Drive"].includes(s)));
 const eventSegments=Array.isArray(q.event_segments)
   ?(q.event_segments as Array<{date:string;description:string}>).filter(x=>x&&typeof x.date==="string")
   :[];
 const code="COT-"+new Date(q.issued_at).getFullYear()+"-"+String(q.number).padStart(6,"0");
 const filename="Cotizacion-"+q.number+"_"+(customer?.name||"Cliente").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9]+/g,"-")+".pdf";
 return <div className="mx-auto max-w-5xl space-y-4 p-4 md:p-8 print:max-w-none print:p-0">
  <div className="flex flex-wrap items-center justify-between gap-3 print:hidden"><Link className="liago-btn-secondary" href="/app/quotations">Volver a cotizaciones</Link><div className="flex flex-wrap gap-2"><PrintButton filename={filename}/><ExportJpgButton filename={filename} targetId="quotation-document"/></div></div>
  {messages.dates_updated?<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 print:hidden">Fechas actualizadas correctamente, sin modificar la cotización comercial.</p>:null}
  {messages.updated?<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 print:hidden">Cotización actualizada.</p>:null}
  {messages.canceled?<p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 print:hidden">Cotización anulada.</p>:null}
  {canWrite && !q.sale_id && ["DRAFT","SENT","ACCEPTED"].includes(q.status) && (q.status!=="ACCEPTED"||["OWNER","ADMIN","MANAGER"].includes(role)) ?
    <div className="flex flex-wrap items-center gap-3 print:hidden">
      {canWrite?<Link href={"/app/quotations/"+id+"/edit?copy=1"} className="liago-btn-secondary">Crear similar</Link>:null}
      {["DRAFT","SENT"].includes(q.status)?<Link href={"/app/quotations/"+id+"/edit"} className="liago-btn-secondary">Editar / actualizar</Link>:null}
      <Link href={"/app/quotations/"+id+"/dates"} className="liago-btn-secondary">Editar fechas</Link>
      {["OWNER","ADMIN","MANAGER"].includes(role)?
        <details className="rounded-lg border border-amber-200 p-2 text-sm">
          <summary className="cursor-pointer font-semibold">Anular o eliminar</summary>
          <form action={removeQuotationAction} className="mt-3 flex flex-wrap gap-2">
            <input type="hidden" name="quotation_id" value={id}/>
            <select name="mode" className="liago-input" defaultValue="cancel">
              <option value="cancel">Anular (conservar historial)</option>
              {["OWNER","ADMIN"].includes(role)&&q.status==="DRAFT"?<option value="delete">Eliminar borrador definitivamente</option>:null}
            </select>
            <input name="confirmation" required className="liago-input" placeholder="ANULAR o ELIMINAR"/>
            <button className="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white">Confirmar</button>
          </form>
          <p className="mt-2 text-xs text-slate-600">Para anular escribí ANULAR. Para eliminar un borrador escribí ELIMINAR. Los números no se reutilizan.</p>
        </details>:null}
    </div>:null}
  {messages.accepted?<p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 print:hidden">Cotización aceptada. Ya podés registrar el cobro.</p>:null}
  {messages.error?<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800 print:hidden">No se pudo completar la operación. No se registró un cobro nuevo.</p>:null}
  {q.sale_id?<div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm print:hidden"><strong>Cotización original conservada.</strong> El comprobante y los recibos están vinculados a esta cotización, que sigue disponible para consultar y exportar. <Link href={"/app/sales/"+q.sale_id} className="ml-2 font-bold text-blue-700 underline">Ver comprobante y pagos</Link></div>:null}
  {canWrite && !q.sale_id && ["DRAFT","SENT"].includes(q.status)?<form action={acceptQuotationAction} className="rounded-xl border bg-white p-4 print:hidden"><input type="hidden" name="quotation_id" value={q.id}/><p className="mb-3 text-sm text-slate-600">Confirmá la aceptación del cliente. Esto no registra ningún cobro.</p><button className="liago-btn-primary">Marcar como aceptada</button></form>:null}
  {canWrite && q.status==="ACCEPTED" && !q.sale_id?<QuotationReceiptForm quotationId={q.id} total={Number(q.total)} suggestedDeposit={Number(q.deposit)} currency={q.currency||organization.currency||"PYG"} branches={branches||[]}/>:null}
  <style>{`@media print { @page { size:A4 portrait; margin:13mm; } .quote-sheet, .quote-sheet tr, .quote-sheet section { break-inside:avoid; } .quote-sheet {-webkit-print-color-adjust:exact;print-color-adjust:exact;} }`}</style>
  {["OWNER","ADMIN"].includes(role)?<div className="mb-3 flex flex-wrap gap-2 print:hidden"><Link href={"/app/settings?back="+encodeURIComponent("/app/quotations/"+q.id)} className="liago-btn-secondary">Editar datos de la empresa</Link>{q.customer_id?<Link href={"/app/customers/"+q.customer_id} className="liago-btn-secondary">Editar cliente</Link>:null}</div>:null}
<article id="quotation-document" className="quote-sheet mx-auto grid max-w-4xl grid-cols-[42px_minmax(0,1fr)] gap-3 rounded-xl border border-slate-200 bg-white p-4 text-neutral-900 shadow-sm sm:grid-cols-[64px_minmax(0,1fr)] sm:gap-6 sm:p-9 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none" style={{fontFamily:'"Arial Unicode MS", Arial, Helvetica, sans-serif'}}><aside className="flex items-start justify-center pt-3"><div className="whitespace-nowrap text-2xl font-normal sm:text-3xl" style={{writingMode:"vertical-rl",transform:"rotate(180deg)"}}>Cotización <span className="text-[#bd3639]">{q.number}</span></div></aside><div className="min-w-0">
   <header className="flex items-start justify-between gap-4">
    <div><h1 className="text-xl font-normal text-[#bd3639]">{company?.name||organization.name}</h1><p className="mt-1 text-xs text-slate-600">{company?.phone?"Tel. "+company.phone:""}</p><p className="text-xs text-slate-600">{[company?.address,company?.city].filter(Boolean).join(", ")}</p><p className="text-xs text-slate-600">{company?.email||""}</p></div>
    <DocumentLogo src={logo} fallback={isAM?"/am-estudio-logo.svg":null} className="h-16 w-auto max-w-36 object-contain"/>
   </header>
   <div className="mt-8 h-px w-full bg-[#bd3639]"/>
   <div className="mt-5 flex flex-wrap items-baseline justify-between gap-3"><span className="text-sm font-bold text-[#bd3639]">Cotización comercial</span><p className="text-xs text-slate-600">Fecha: {issued}</p></div>
   <section className="mt-5 grid grid-cols-2 gap-4 text-sm">
    <div><h3 className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[#bd3639]">Cliente</h3><div className="min-h-20"><strong>{customer?.name||"—"}</strong><p className="mt-1 text-xs text-slate-500">{customer?.phone||customer?.whatsapp||""}</p></div></div>
    <div><h3 className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[#bd3639]">Evento</h3><div className="min-h-20 text-xs"><p>{q.event_name?"Evento: "+q.event_name:""}</p>{eventSegments.length? <div className="mt-1 space-y-1">{eventSegments.map((part,i)=><p key={i} className="leading-5"><strong>{eventSegments.length>1?"Parte "+(i+1)+": ":"Fecha: "}</strong>{date(part.date)}{part.description?" · "+part.description:""}</p>)}</div> : <p>{q.event_date?"Fecha: "+date(q.event_date):""}</p>}<p>{q.event_time?"Horario: "+q.event_time:""}</p><p>{q.event_location?"Ciudad / lugar: "+q.event_location:""}</p></div></div>
   </section>
   <section className="mt-6"><h3 className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[#bd3639]">Servicios</h3>
    <table className="w-full border-collapse text-sm"><thead><tr className="bg-[#bd3639] text-white"><th className="p-2 text-left">Descripción</th><th className="w-16 p-2 text-right">Cant.</th><th className="w-32 p-2 text-right">Importe</th></tr></thead>
    <tbody>{(items||[]).map(item=><tr key={item.id} className="border-b border-x border-slate-300"><td className="whitespace-pre-line p-2 text-xs leading-5">{cleanServiceDescription(item.description)}</td><td className="p-2 text-right text-xs">{Number(item.quantity).toLocaleString("es-PY")}</td><td className="p-2 text-right text-xs font-bold">{money(item.line_total)}</td></tr>)}</tbody></table>
    <div className="mt-4 flex justify-end gap-6 text-base font-bold"><span>TOTAL</span><span>{money(q.total)}</span></div>
   </section>
   {includes.length?<section className="mt-6"><h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#bd3639]">Incluye</h3><ul className="space-y-1 text-xs">{includes.map((s:string,i:number)=><li key={i} className="flex gap-2"><span className="font-bold">✓</span><span>{s}</span></li>)}</ul></section>:null}
   {(q.payment_terms||q.payment_methods||q.bank_details)?<section className="mt-6"><div className="mb-3 h-px bg-[#bd3639]"/><h3 className="mb-1 text-[11px] font-bold uppercase text-[#bd3639]">Condiciones y forma de pago</h3>
    <div className="border border-slate-200 text-xs">{q.payment_terms?<div className="grid grid-cols-[132px_1fr] border-b border-slate-200"><strong className="bg-white p-2 text-[#bd3639]">ANTICIPO Y SALDO</strong><span className="p-2">{q.payment_terms}</span></div>:null}{q.payment_methods?<div className="grid grid-cols-[132px_1fr] border-b border-slate-200"><strong className="bg-white p-2 text-[#bd3639]">FORMA DE PAGO</strong><span className="p-2">{q.payment_methods}</span></div>:null}{q.bank_details?<div className="grid grid-cols-[132px_1fr]"><strong className="bg-white p-2 text-[#bd3639]">TRANSFERENCIA</strong><span className="p-2">{q.bank_details}</span></div>:null}</div>
   </section>:null}
   {q.notes?<section className="mt-4 text-xs"><h3 className="font-bold">Observaciones</h3><p className="mt-1 whitespace-pre-wrap text-slate-700">{q.notes}</p></section>:null}
   <footer className="mt-8 border-t pt-3 text-center text-[10px] text-slate-500">{company?.name||organization.name} · {code}<p className="mt-1">Cotización comercial; no acredita un pago ni constituye factura tributaria.</p></footer>
  </div></article>
 </div>;
}
