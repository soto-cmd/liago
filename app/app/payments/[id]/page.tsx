import { cleanServiceDescription } from "@/lib/billing/service-description";
import { DocumentLogo } from "@/components/common/document-logo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";
import { PrintButton } from "@/components/common/print-button";
import { cancelPaymentAction, updatePaymentDocumentAction } from "@/app/app/payments/actions";
import { ExportJpgButton } from "@/components/common/export-jpg-button";
import { AssignMissingPaymentCustomerForm } from "@/components/customers/assign-missing-payment-customer-form";

const documentFont = '"Arial Unicode MS", Arial, Helvetica, sans-serif';
const normalizeConcept = (value:string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g," ").trim();

export default async function PaymentReceiptPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{updated?:string;error?:string}>}) {
  const message=await searchParams;
  const {id}=await params;
  const {supabase,organizationId,organization,role}=await requireActiveOrganization();
  const [{data:payment},{data:company},{data:allocations}]=await Promise.all([
    supabase.from("payments").select("id,organization_id,payment_number,paid_at,document_date,amount,payment_method,reference,notes,status,sale_id,customer_id,customers(name,tax_id,phone,whatsapp,email,address)").eq("organization_id",organizationId).eq("id",id).maybeSingle(),
    supabase.from("organizations").select("name,address,city,phone,email,logo_url,currency").eq("id",organizationId).maybeSingle(),
    supabase.from("payment_allocations").select("debt_id,amount,debts(sale_id)").eq("organization_id",organizationId).eq("payment_id",id).limit(10),
  ]);
  if(!payment)notFound();
  const canAssignMissingCustomer=["OWNER","ADMIN","MANAGER"].includes(role)&&payment.status==="CONFIRMED"&&!payment.customer_id&&!!payment.sale_id;
  const {data:availableCustomers}=canAssignMissingCustomer?await supabase.from("customers")
    .select("id,name,customer_code,phone,whatsapp").eq("organization_id",organizationId)
    .eq("status","ACTIVE").is("deleted_at",null).order("name"):{data:null};
  const customer=payment.customers as unknown as {name:string;tax_id:string|null;phone:string|null;whatsapp:string|null;email:string|null;address:string|null}|null;
  const linkedDebt=allocations?.[0]?.debts as unknown as {sale_id:string|null}|null;
  const allocationSaleIds=[...new Set((allocations||[]).map(a=>(a.debts as unknown as {sale_id:string|null}|null)?.sale_id).filter(Boolean))];
  const saleId=payment.sale_id || (allocationSaleIds.length===1?linkedDebt?.sale_id:null) || null;
  const {data:quotation}=saleId?await supabase.from("quotations").select("id,number,event_date,event_segments,currency").eq("organization_id",organizationId).eq("sale_id",saleId).maybeSingle():{data:null};
  const {data:sale}=saleId?await supabase.from("sales").select("id,sale_number,total,amount_paid,balance_due,status").eq("organization_id",organizationId).eq("id",saleId).maybeSingle():{data:null};
  const {data:currentDebt}=saleId?await supabase.from("debts").select("id,balance,status").eq("organization_id",organizationId).eq("sale_id",saleId).maybeSingle():{data:null};
  const currentBalance=currentDebt?Number(currentDebt.balance):Number(sale?.balance_due||0);
  const canReplace=payment.status==="CANCELED"&&sale?.status==="CONFIRMED"&&!!currentDebt&&["PENDING","PARTIAL","OVERDUE"].includes(currentDebt.status)&&currentBalance>0&&["OWNER","ADMIN","MANAGER","SELLER","CASHIER"].includes(role);
  const [{data:directPayments,error:directError},{data:debtPayments,error:debtError}]=await Promise.all([
    saleId?supabase.from("payments").select("id,amount,paid_at,payment_number,status").eq("organization_id",organizationId).eq("sale_id",saleId):Promise.resolve({data:null,error:null}),
    currentDebt?supabase.from("payment_allocations").select("amount,payments(id,amount,paid_at,payment_number,status)").eq("organization_id",organizationId).eq("debt_id",currentDebt.id):Promise.resolve({data:null,error:null})
  ]);
  type ReceiptPayment={id:string;amount:number|string;paid_at:string;payment_number:number|string;status:string};
  const history=new Map<string,ReceiptPayment>();
  for(const p of (directPayments||[]) as ReceiptPayment[])history.set(p.id,p);
  for(const a of debtPayments||[]){
    const p=a.payments as unknown as ReceiptPayment|null;
    if(p&&!history.has(p.id))history.set(p.id,{...p,amount:a.amount});
  }
  const historyVerified=!!sale&&!directError&&!debtError&&history.has(payment.id);
  const paidBefore=Array.from(history.values()).filter(p=>p.status==="CONFIRMED"&&p.id!==payment.id&&(Date.parse(p.paid_at)<Date.parse(payment.paid_at)||(Date.parse(p.paid_at)===Date.parse(payment.paid_at)&&Number(p.payment_number)<Number(payment.payment_number)))).reduce((sum,p)=>sum+Number(p.amount),0);
  const receiptBalance=historyVerified?Math.max(0,Math.round((Number(sale.total)-paidBefore-Number(history.get(payment.id)?.amount||0))*100)/100):null;
  const {data:serviceLines}=saleId?await supabase.from("sale_items").select("description").eq("organization_id",organizationId).eq("sale_id",saleId):{data:null};
  const currency=quotation?.currency||company?.currency||organization.currency||"PYG";
  const money=(value:number|string)=>(currency==="PYG"?"Gs. ":"")+Number(value).toLocaleString("es-PY",{maximumFractionDigits:2})+(currency==="PYG"?"":" "+currency);
  const code="REC-"+String(payment.payment_number).padStart(6,"0");
  const safeName=(customer?.name||"Cliente").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9]+/g,"-").replace(/^-|-$/g,"");
  const methodNames:Record<string,string>={CASH:"Efectivo",TRANSFER:"Transferencia",CARD:"Tarjeta",OTHER:"Otro"};
  const isStudio=(company?.name||organization.name).toLowerCase().includes("a&m estudio");
  const concepts=[...new Map((serviceLines||[]).flatMap(x=>cleanServiceDescription(x.description||"").split(/\r?\n/)).map(x=>x.trim()).filter(Boolean).map(x=>[normalizeConcept(x),x] as const)).values()];
  const visibleConcepts=concepts.filter(x=>!(normalizeConcept(x)==="fotografia" && concepts.some(y=>normalizeConcept(y)==="cobertura fotografica")));
  const publicNotes: string = typeof payment.notes === "string" ? payment.notes.trim() : "";
  const internalNotes=new Set(["cobro inicial de venta","cobro de venta"]);
  const noteLines: string[] = [...new Map<string, string>(publicNotes.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>[normalizeConcept(x),x] as const)).values()];
  const visibleNotes=noteLines.filter(x=>!internalNotes.has(normalizeConcept(x))&&!visibleConcepts.some(y=>normalizeConcept(y)===normalizeConcept(x))).join("\n");
  const reference=payment.reference?.trim();
  const visibleReference=reference&&!(sale&&reference===String(sale.sale_number)&&internalNotes.has(normalizeConcept(publicNotes||"")))&&!(quotation&&normalizeConcept(reference)===normalizeConcept("Cotización N.º "+quotation.number))?reference:null;
  const eventDates=Array.isArray(quotation?.event_segments)?quotation.event_segments.map((x:{date?:string})=>x?.date).filter((x:unknown):x is string=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)):[];
  if(!eventDates.length&&quotation?.event_date)eventDates.push(quotation.event_date);
  const formatDate=(date:string)=>new Date(date+"T12:00:00").toLocaleDateString("es-PY",{day:"2-digit",month:"2-digit",year:"numeric"});
  return <div className="mx-auto max-w-4xl space-y-4 p-4 md:p-8 print:max-w-none print:p-0">
    <div className="flex flex-wrap items-center justify-between gap-3 print:hidden"><Link href="/app/payments" className="liago-btn-secondary">Volver a cobros</Link><div className="flex flex-wrap gap-2">{payment.customer_id?<Link href={"/app/customers/"+payment.customer_id} className="liago-btn-secondary">Editar cliente</Link>:null}{saleId?<Link href={"/app/sales/"+saleId+"#collect-balance"} className="liago-btn-secondary">{currentBalance>0?"Cobrar saldo":"Ver comprobante"}</Link>:null}{quotation?<Link href={"/app/quotations/"+quotation.id+"/edit?copy=1"} className="liago-btn-secondary">Crear cotización similar</Link>:null}<PrintButton filename={code+"_"+safeName+".pdf"}/><ExportJpgButton filename={code+"_"+safeName+".jpg"} targetId="payment-document"/></div></div>
    {payment.status==="CANCELED"?<section className="rounded-lg border border-amber-200 bg-amber-50 p-3 print:hidden"><p className="font-semibold">Recibo anulado · {code}</p>{canReplace?<><p className="my-2 text-sm">Saldo disponible para cobrar: {money(currentBalance)}. Se conservarán el cliente y la operación original.</p><Link className="liago-btn-primary" href={"/app/sales/"+saleId+"?replace_receipt="+payment.id+"#collect-balance"}>Generar recibo de reemplazo</Link></>:<p className="mt-1 text-sm">No hay un saldo habilitado para cobrar desde este recibo. Revisá la operación vinculada antes de registrar otro pago.</p>}</section>:null}
    {message.updated?<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 print:hidden">Recibo actualizado correctamente.</p>:null}
    {message.error?<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800 print:hidden">No se pudo actualizar el recibo. Revisá los datos y los permisos.</p>:null}
    {["OWNER","ADMIN","MANAGER"].includes(role)&&payment.status==="CONFIRMED"?
      <details className="rounded-lg border bg-white p-4 text-sm print:hidden">
        <summary className="cursor-pointer font-semibold text-blue-800">Editar / actualizar recibo</summary>
        <div className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2">
          <div><span className="text-xs text-slate-500">Cliente</span><p className="font-medium">{customer?.name||"Sin asignar"}</p>{payment.customer_id?<Link className="text-blue-800 underline" href={"/app/customers/"+payment.customer_id}>Editar datos del cliente</Link>:null}</div>
          <div><span className="text-xs text-slate-500">Concepto</span><p className="whitespace-pre-line">{visibleConcepts.join("\n")||"Pago recibido"}</p>{quotation?<Link className="text-blue-800 underline" href={"/app/quotations/"+quotation.id}>Ver cotización vinculada</Link>:saleId?<Link className="text-blue-800 underline" href={"/app/sales/"+saleId}>Ver operación vinculada</Link>:null}</div>
          <div><span className="text-xs text-slate-500">Importe registrado</span><p className="font-semibold">{money(payment.amount)}</p></div>
          <div><span className="text-xs text-slate-500">Forma de pago registrada</span><p>{methodNames[payment.payment_method]||payment.payment_method}</p></div>
          <div className="sm:col-span-2 flex flex-wrap gap-2">
            {saleId&&currentBalance>0?<Link className="liago-btn-secondary" href={"/app/sales/"+saleId+"#collect-balance"}>Registrar nuevo pago</Link>:null}
            <a href="#cancel-receipt" className="liago-btn-secondary">Corregir cobro mediante anulación</a>
          </div>
        </div>
        <form action={updatePaymentDocumentAction} className="mt-3 grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="payment_id" value={payment.id}/>
          <label className="font-medium">Fecha visible del recibo
            <input name="paid_date" type="date" required defaultValue={payment.document_date||new Date(payment.paid_at).toLocaleDateString("en-CA",{timeZone:"America/Asuncion"})} className="liago-input mt-1"/>
          </label>
          <label className="font-medium">Referencia
            <input name="reference" maxLength={250} defaultValue={payment.reference||""} className="liago-input mt-1"/>
          </label>
          <label className="font-medium sm:col-span-2">Observaciones
            <textarea name="notes" rows={2} maxLength={2000} defaultValue={payment.notes||""} className="liago-input mt-1"/>
          </label>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
            <button className="liago-btn-primary">Guardar cambios</button>
            <span className="text-xs text-slate-600">Para corregir un importe cobrado, anulá y registrá el cobro correcto. Así se conserva la trazabilidad.</span>
          </div>
        </form>
      </details>:null}
    {canAssignMissingCustomer?<details className="rounded-lg border border-amber-200 bg-amber-50/40 p-4 text-sm print:hidden">
      <summary className="cursor-pointer font-semibold text-amber-900">Cliente pendiente de asignar · Corregir recibo</summary>
      <AssignMissingPaymentCustomerForm paymentId={payment.id} customers={availableCustomers||[]}/>
    </details>:null}
    {["OWNER","ADMIN"].includes(role)?<div className="mb-3 flex flex-wrap gap-2 print:hidden"><Link href={"/app/settings?back="+encodeURIComponent("/app/payments/"+payment.id)} className="liago-btn-secondary">Editar datos de la empresa</Link></div>:null}
<style>{`@media print { @page { size:A4 portrait; margin:0; } #payment-document { padding:13mm; max-width:none; } #payment-document header, #payment-document tr { break-inside:avoid; } }`}</style>
<article id="payment-document" className="mx-auto grid max-w-4xl grid-cols-[42px_minmax(0,1fr)] gap-3 rounded-xl border border-slate-200 bg-white p-4 text-neutral-900 shadow-sm sm:grid-cols-[64px_minmax(0,1fr)] sm:gap-6 sm:p-9 print:rounded-none print:border-0 print:p-0 print:shadow-none" style={{fontFamily:documentFont,printColorAdjust:"exact",WebkitPrintColorAdjust:"exact"}}>
<aside className="flex items-start justify-center pt-3" aria-label={code}><div className="whitespace-nowrap text-2xl font-normal sm:text-3xl" style={{writingMode:"vertical-rl",transform:"rotate(180deg)"}}>Recibo <span className="text-[#bd3639]">{code}</span></div></aside><div className="min-w-0">
<header className="flex items-start justify-between gap-3 border-b border-[#bd3639] pb-5"><div><h1 className="mb-2 text-xl font-normal text-[#bd3639]">{company?.name||organization.name}</h1>{company?.phone?<p className="text-sm">Tel: {company.phone}</p>:null}<p className="text-sm">{[company?.address,company?.city].filter(Boolean).join(" · ")}</p>{company?.email?<p className="text-sm">{company.email}</p>:null}</div><DocumentLogo src={company?.logo_url} fallback={isStudio?"/am-estudio-logo.svg":null} className="h-20 w-auto max-w-[35%] object-contain"/></header>
{payment.status==="CANCELED"?<div className="mt-4 border border-red-600 p-2 text-center font-bold text-red-700">RECIBO ANULADO</div>:null}
<section className="my-5 grid grid-cols-2 gap-3 text-sm"><div><h3 className="mb-2 font-bold text-[#bd3639]">Recibimos de</h3><p className="font-bold">{customer?.name||"Cliente"}</p><p>{customer?.phone||customer?.whatsapp||""}</p><p>{customer?.address||""}</p>{customer?.tax_id?<p>{customer.tax_id}</p>:null}</div><div className="text-right"><p><strong className="text-[#bd3639]">Fecha </strong>{new Date((payment.document_date||payment.paid_at.slice(0,10))+"T12:00:00").toLocaleDateString("es-PY")}</p><p className="mt-2">{methodNames[payment.payment_method]||payment.payment_method}</p>{quotation?<p>Cotización N.º {quotation.number}</p>:null}{visibleReference?<p>Referencia: {visibleReference}</p>:null}{eventDates.length?<p>Fecha{new Set(eventDates).size>1?"s":""} del evento: {[...new Set(eventDates)].map(formatDate).join(" · ")}</p>:null}</div></section>
<section className="mt-5"><table className="w-full border-collapse text-sm"><thead><tr className="bg-[#bd3639] text-white"><th className="border border-[#bd3639] p-2 text-left">Concepto</th></tr></thead><tbody><tr><td className="border border-neutral-300 p-3 whitespace-pre-line">{visibleConcepts.join("\n")||"Pago recibido"}</td></tr></tbody></table></section>
<div className="ml-auto mt-4 max-w-xs space-y-2 text-sm">
{sale&&sale.status!=="CANCELED"&&payment.status==="CONFIRMED"?<><div className="flex justify-between gap-3"><strong>Total del servicio</strong><strong>{money(sale.total)}</strong></div><div className="flex justify-between gap-3"><span>Importe de este recibo</span><strong>{money(payment.amount)}</strong></div>{historyVerified&&paidBefore>0?<div className="flex justify-between gap-3"><span>Pagos anteriores</span><strong>{money(paidBefore)}</strong></div>:null}<div className="flex justify-between gap-3 border-t border-neutral-300 pt-2 text-base font-bold"><span>Saldo al emitir el recibo</span><span>{receiptBalance===null?"Por verificar":money(receiptBalance)}</span></div></>:<div className="flex justify-between gap-3 text-base font-bold"><span>{payment.status==="CANCELED"?"Importe anulado":"Total pagado"}</span><span>{money(payment.amount)}</span></div>}
</div>
{sale&&sale.status!=="CANCELED"&&payment.status==="CONFIRMED"&&receiptBalance===0?<div className="my-8 flex justify-center"><span className="rotate-[-6deg] rounded-lg border-[3px] border-red-600 px-5 py-2 text-3xl font-bold tracking-widest text-red-600">PAGADO</span></div>:null}
{visibleNotes?<section className="mt-6 border-t border-[#bd3639] pt-3 text-sm"><h3 className="mb-2 font-bold text-[#bd3639]">Observaciones</h3><p className="whitespace-pre-line">{visibleNotes}</p></section>:null}
<footer className="mt-7 border-t border-neutral-200 pt-3 text-xs text-neutral-500">Comprobante interno de cobro. No constituye una factura tributaria.</footer></div></article>
    <div className="flex flex-wrap gap-3 print:hidden">{["OWNER","ADMIN","MANAGER"].includes(role)&&payment.status!=="CANCELED"?
      <details id="cancel-receipt" className="rounded-lg border border-amber-200 p-3 text-sm">
       <summary className="cursor-pointer font-semibold text-amber-800">Anular recibo</summary>
       <form action={cancelPaymentAction} className="mt-3 space-y-2">
        <input type="hidden" name="payment_id" value={payment.id}/>
        <input name="reason" required maxLength={300} className="liago-input" placeholder="Motivo de anulación"/>
        <button className="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white">Confirmar anulación</button>
       </form>
       <p className="mt-2 text-xs text-slate-600">Se conserva el número del recibo y se revierten los saldos mediante el procedimiento de cobros existente.</p>
      </details>:null}{saleId?<Link href={"/app/sales/"+saleId} className="liago-btn-secondary">Ver operación</Link>:null}{quotation?<Link href={"/app/quotations/"+quotation.id} className="liago-btn-secondary">Ver cotización</Link>:null}</div>
  </div>;
}
