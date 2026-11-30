import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";
import { PrintButton } from "@/components/common/print-button";
import { cancelPaymentAction, updatePaymentDocumentAction } from "@/app/app/payments/actions";
import { ExportJpgButton } from "@/components/common/export-jpg-button";
import { AssignMissingPaymentCustomerForm } from "@/components/customers/assign-missing-payment-customer-form";

export default async function PaymentReceiptPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{updated?:string;error?:string}>}) {
  const message=await searchParams;
  const {id}=await params;
  const {supabase,organizationId,organization,role}=await requireActiveOrganization();
  const [{data:payment},{data:company},{data:allocations}]=await Promise.all([
    supabase.from("payments").select("id,organization_id,payment_number,paid_at,document_date,amount,payment_method,reference,notes,status,sale_id,customer_id,customers(name,tax_id,phone,whatsapp,email,address),branches(name,address)").eq("organization_id",organizationId).eq("id",id).maybeSingle(),
    supabase.from("organizations").select("name,address,city,phone,email,logo_url,currency").eq("id",organizationId).maybeSingle(),
    supabase.from("payment_allocations").select("debt_id,amount,debts(sale_id)").eq("organization_id",organizationId).eq("payment_id",id).limit(10),
  ]);
  if(!payment)notFound();
  const canAssignMissingCustomer=["OWNER","ADMIN","MANAGER"].includes(role)&&payment.status==="CONFIRMED"&&!payment.customer_id&&!!payment.sale_id;
  const {data:availableCustomers}=canAssignMissingCustomer?await supabase.from("customers")
    .select("id,name,customer_code,phone,whatsapp").eq("organization_id",organizationId)
    .eq("status","ACTIVE").is("deleted_at",null).order("name"):{data:null};
  const customer=payment.customers as unknown as {name:string;tax_id:string|null;phone:string|null;whatsapp:string|null;email:string|null;address:string|null}|null;
  const branch=payment.branches as unknown as {name:string;address:string|null}|null;
  const linkedDebt=allocations?.[0]?.debts as unknown as {sale_id:string|null}|null;
  const allocationSaleIds=[...new Set((allocations||[]).map(a=>(a.debts as unknown as {sale_id:string|null}|null)?.sale_id).filter(Boolean))];
  const saleId=payment.sale_id || (allocationSaleIds.length===1?linkedDebt?.sale_id:null) || null;
  const {data:quotation}=saleId?await supabase.from("quotations").select("id,number").eq("organization_id",organizationId).eq("sale_id",saleId).maybeSingle():{data:null};
  const {data:sale}=saleId?await supabase.from("sales").select("sale_number,total,amount_paid,balance_due,status").eq("organization_id",organizationId).eq("id",saleId).maybeSingle():{data:null};
  const currency=company?.currency||organization.currency||"PYG";
  const money=(value:number|string)=>(currency==="PYG"?"Gs. ":"")+Number(value).toLocaleString("es-PY",{maximumFractionDigits:2})+(currency==="PYG"?"":" "+currency);
  const code="REC-"+String(payment.payment_number).padStart(6,"0");
  const safeName=(customer?.name||"Cliente").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9]+/g,"-").replace(/^-|-$/g,"");
  const methodNames:Record<string,string>={CASH:"Efectivo",TRANSFER:"Transferencia",CARD:"Tarjeta",OTHER:"Otro"};
  const isStudio=(company?.name||organization.name).toLowerCase().includes("a&m estudio");
  return <div className="mx-auto max-w-4xl space-y-4 p-4 md:p-8 print:max-w-none print:p-0">
    <div className="flex flex-wrap items-center justify-between gap-3 print:hidden"><Link href="/app/payments" className="liago-btn-secondary">Volver a cobros</Link><div className="flex flex-wrap gap-2">{payment.customer_id?<Link href={"/app/customers/"+payment.customer_id} className="liago-btn-secondary">Editar cliente</Link>:null}<PrintButton filename={code+"_"+safeName+".pdf"}/><ExportJpgButton filename={code+"_"+safeName+".jpg"} targetId="payment-document"/></div></div>
    {message.updated?<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 print:hidden">Recibo actualizado correctamente.</p>:null}
    {message.error?<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800 print:hidden">No se pudo actualizar el recibo. Revisá los datos y los permisos.</p>:null}
    {["OWNER","ADMIN","MANAGER"].includes(role)&&payment.status==="CONFIRMED"?
      <details className="rounded-lg border bg-white p-4 text-sm print:hidden">
        <summary className="cursor-pointer font-semibold text-blue-800">Editar / actualizar recibo</summary>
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
    <article id="payment-document" className="overflow-hidden rounded-xl border border-slate-200 bg-white p-7 shadow-sm md:p-10 print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <div className="mb-7 border-b-2 border-emerald-700 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>{(company?.logo_url||(isStudio?"/am-estudio-logo.svg":null))?<img src={company?.logo_url||"/am-estudio-logo.svg"} alt="Logo" className="mb-2 h-20 max-w-48 object-contain"/>:null}<h1 className="text-lg font-extrabold">{company?.name||organization.name}</h1><p className="text-xs text-slate-500">{company?.address} {company?.city}</p><p className="text-xs text-slate-500">{company?.phone} {company?.email}</p></div>
          <div className="text-right"><h2 className="text-3xl font-black tracking-widest text-emerald-800">RECIBO</h2><p className="mt-1 text-xl font-bold">{code}</p><p className="text-sm text-slate-600">{new Date((payment.document_date||payment.paid_at.slice(0,10))+"T12:00:00").toLocaleDateString("es-PY")}</p></div>
        </div>
      </div>
      {payment.status==="CANCELED"?<div className="mb-5 border-2 border-red-500 p-3 text-center font-black text-red-700">RECIBO ANULADO</div>:null}
      <div className="grid gap-5 text-sm sm:grid-cols-2">
        <div><h3 className="mb-2 text-xs font-bold uppercase text-emerald-700">Recibimos de</h3><p className="text-base font-bold">{customer?.name||"Cliente"}</p><p>{customer?.tax_id||""}</p><p>{customer?.phone||customer?.whatsapp||""}</p><p>{customer?.email||""}</p><p>{customer?.address||""}</p></div>
        <div><h3 className="mb-2 text-xs font-bold uppercase text-emerald-700">Detalle del cobro</h3><p>Medio: <strong>{methodNames[payment.payment_method]||payment.payment_method}</strong></p><p>Sucursal: {branch?.name||"Casa central"}</p><p>Referencia: {payment.reference||"—"}</p>{quotation?<p>Cotización origen: <strong>N° {quotation.number}</strong></p>:null}{sale?<p>Comprobante: <strong>COM-{String(sale.sale_number).padStart(6,"0")}</strong></p>:null}</div>
      </div>
      <section className="my-7 overflow-hidden rounded-lg border border-emerald-100 print:break-inside-avoid"><table className="w-full text-sm"><thead className="bg-emerald-800 text-white"><tr><th className="px-4 py-3 text-left">Concepto</th><th className="px-4 py-3 text-right">Importe</th></tr></thead><tbody><tr className="border-b border-slate-200"><td className="px-4 py-4">Pago recibido{quotation?" · Cotización N.º "+quotation.number:""}</td><td className="px-4 py-4 text-right font-bold">{money(payment.amount)}</td></tr></tbody></table></section>
      <section className="ml-auto mb-7 w-full max-w-sm space-y-2 text-sm print:break-inside-avoid">
        {sale&&sale.status!=="CANCELED"&&payment.status==="CONFIRMED"?<><div className="flex justify-between gap-4 px-3"><span>Total de la operación</span><strong>{money(sale.total)}</strong></div><div className="flex justify-between gap-4 px-3"><span>Total cobrado acumulado</span><strong>{money(sale.amount_paid)}</strong></div></>:null}
        <div className="flex justify-between gap-4 border-t-2 border-emerald-800 bg-emerald-50 px-3 py-3 text-base font-black text-emerald-900"><span>{payment.status==="CANCELED"?"Importe anulado":"Monto de este recibo"}</span><span>{money(payment.amount)}</span></div>
        {sale&&sale.status!=="CANCELED"&&payment.status==="CONFIRMED"?<><div className="flex justify-between gap-4 border-b border-slate-200 px-3 py-3 font-bold"><span>Saldo pendiente actual</span><span>{money(sale.balance_due)}</span></div><p className="px-3 text-xs text-slate-500">Saldo actualizado de la operación al consultar el recibo.</p></>:null}
      </section>
      {payment.notes?<p className="text-sm text-slate-700"><strong>Observaciones:</strong> {payment.notes}</p>:null}
      <div className="mt-9 border-t pt-4 text-xs text-slate-500">Comprobante interno de cobro, no es una factura tributaria. Documento asociado a un pago registrado en Liago.</div>
    </article>
    <div className="flex flex-wrap gap-3 print:hidden">{["OWNER","ADMIN","MANAGER"].includes(role)&&payment.status!=="CANCELED"?
      <details className="rounded-lg border border-amber-200 p-3 text-sm">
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
