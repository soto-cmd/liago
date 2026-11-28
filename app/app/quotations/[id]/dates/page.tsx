import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {requireActiveOrganization} from "@/lib/organizations/active-organization";
import {updateQuotationDatesAction} from "./actions";

export default async function QuotationDatesPage({
 params,searchParams,
}:{params:Promise<{id:string}>;searchParams:Promise<{error?:string}>}){
 const {id}=await params;
 const {error}=await searchParams;
 const {supabase,organizationId,role}=await requireActiveOrganization();
 const {data:q}=await supabase.from("quotations")
   .select("id,number,status,sale_id,issued_at,event_date,customers(name)")
   .eq("id",id).eq("organization_id",organizationId).maybeSingle();
 if(!q)notFound();
 const editable=q.sale_id===null&&["DRAFT","SENT","ACCEPTED"].includes(q.status)
   &&(q.status!=="ACCEPTED"||["OWNER","ADMIN","MANAGER"].includes(role))
   &&["OWNER","ADMIN","MANAGER","SELLER","CASHIER"].includes(role);
 if(!editable)redirect("/app/quotations/"+id+"?error=edit_locked");
 const name=(q.customers as unknown as {name:string}|null)?.name||"Cliente";
 const issue=new Date(q.issued_at).toLocaleDateString("en-CA",{timeZone:"America/Asuncion",year:"numeric",month:"2-digit",day:"2-digit"});
 return <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-7">
   <Link href={"/app/quotations/"+id} className="text-sm font-semibold text-blue-700">Volver a la cotización</Link>
   <div><h1 className="text-2xl font-extrabold text-slate-950">Corregir fechas · Cotización N.º {q.number}</h1>
     <p className="mt-1 text-sm text-slate-600">Cliente: <strong>{name}</strong></p>
   </div>
   {error?<p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error==="date"?"Ingresá una fecha válida.":"No se pudo guardar. Revisá el estado y los permisos de esta cotización."}</p>:null}
   <form action={updateQuotationDatesAction} className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
     <input type="hidden" name="quotation_id" value={q.id}/>
     <div className="grid gap-3 sm:grid-cols-2">
       <label className="text-sm font-semibold text-slate-700">Fecha del evento o servicio
         <input name="event_date" type="date" defaultValue={q.event_date||""} className="liago-input mt-1 w-full"/>
       </label>
       <label className="text-sm font-semibold text-slate-700">Fecha de emisión del documento
         <input name="issued_date" type="date" required defaultValue={issue} className="liago-input mt-1 w-full"/>
       </label>
     </div>
     <p className="text-xs leading-5 text-slate-600">Esta operación solamente modifica las fechas. El número, el cliente, los servicios, los importes y el estado de aceptación no cambian. La corrección queda registrada en el historial de auditoría.</p>
     <div className="flex flex-wrap gap-2">
       <button type="submit" className="liago-btn-primary">Guardar fechas</button>
       <Link href={"/app/quotations/"+id} className="liago-btn-secondary">Cancelar</Link>
     </div>
   </form>
 </div>;
}
