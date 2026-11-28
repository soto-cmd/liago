import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";
import { NewQuotationForm } from "@/components/quotations/new-quotation-form";
import { updateQuotationIssueDateAction } from "./issued-date-action";

export default async function EditQuotationPage({
  params,searchParams,
}:{
  params:Promise<{id:string}>;searchParams:Promise<{error?:string;date_updated?:string}>
}){
 const {id}=await params;
 const {error,date_updated}=await searchParams;
 const {supabase,organizationId,organization,role}=await requireActiveOrganization();
 if(!["OWNER","ADMIN","MANAGER","SELLER","CASHIER"].includes(role))redirect("/app/quotations?error=permission");
 const photographyOnly=organizationId==="7369c304-d00d-4a13-bf59-3c9bb201bfef";
 const productsQuery=supabase.from("products").select("id,name,description,sale_price,item_type")
  .eq("organization_id",organizationId).eq("status","ACTIVE").is("deleted_at",null).order("name");
 if(photographyOnly)productsQuery.eq("item_type","SERVICE");
 const [{data:quotation},{data:items},{data:customers},{data:products},{data:places},{data:recent}]=await Promise.all([
  supabase.from("quotations").select("id,customer_id,event_name,event_date,event_time,event_location,issued_at,included_services,payment_terms,payment_methods,bank_details,notes,status,sale_id,number")
    .eq("id",id).eq("organization_id",organizationId).maybeSingle(),
  supabase.from("quotation_items").select("product_id,description,quantity,unit_price").eq("quotation_id",id).eq("organization_id",organizationId),
  supabase.from("customers").select("id,name,customer_code,phone,whatsapp,city").eq("organization_id",organizationId).eq("status","ACTIVE").is("deleted_at",null).order("name"),
  productsQuery,
  supabase.from("quotation_locations").select("name").eq("organization_id",organizationId).limit(400),
  supabase.from("quotations").select("event_name,event_time,included_services,payment_terms,payment_methods,bank_details")
    .eq("organization_id",organizationId).order("issued_at",{ascending:false}).limit(150)
 ]);
 if(!quotation)notFound();
 if(quotation.sale_id || !["DRAFT","SENT"].includes(quotation.status))redirect("/app/quotations/"+id+"?error=edit_locked");
 const locations=[...new Set([...(places||[]).map(x=>x.name),...(customers||[]).map(x=>x.city).filter((v):v is string=>!!v),quotation.event_location||""].filter(Boolean))].sort();
 const choices={
  events:(recent||[]).map(x=>x.event_name).filter((v):v is string=>!!v),
  times:(recent||[]).map(x=>x.event_time).filter((v):v is string=>!!v),
  includes:(recent||[]).map(x=>x.included_services).filter((v):v is string=>!!v),
  terms:(recent||[]).map(x=>x.payment_terms).filter((v):v is string=>!!v),
  methods:(recent||[]).map(x=>x.payment_methods).filter((v):v is string=>!!v),
  banks:(recent||[]).map(x=>x.bank_details).filter((v):v is string=>!!v),
 };
 return <div className="mx-auto max-w-5xl space-y-4 p-4 md:p-8">
  <div><Link href={"/app/quotations/"+id} className="text-sm font-semibold text-blue-700">Volver al documento</Link>
   <h1 className="mt-2 text-2xl font-extrabold">Editar cotización N.º {quotation.number}</h1>
   <p className="text-sm text-slate-600">Se conserva el número original y se recalculan los importes y el adelanto.</p></div>
  {error?<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error==="date"?"La fecha ingresada no es válida.":error==="date_save"?"No se pudo guardar la fecha de emisión. Comprobá que la cotización siga editable y que la actualización SQL 020 esté instalada.":"No se pudo actualizar la cotización. Revisá los datos."}</p>:null}
  {date_updated?<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Fecha de emisión actualizada correctamente.</p>:null}
  <section className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
    <h2 className="text-sm font-bold text-slate-900">Fecha de emisión de la cotización</h2>
    <p className="mt-1 text-xs text-slate-600">Es la fecha del encabezado del PDF, distinta de la fecha del evento. Modificarla conserva el número original.</p>
    <form action={updateQuotationIssueDateAction} className="mt-3 flex flex-wrap items-end gap-3">
      <input type="hidden" name="quotation_id" value={id}/>
      <label className="text-sm font-semibold text-slate-700">Fecha de emisión
        <input type="date" name="issued_date" required defaultValue={new Date(quotation.issued_at).toLocaleDateString("en-CA",{timeZone:"America/Asuncion",year:"numeric",month:"2-digit",day:"2-digit"})} className="liago-input mt-1 block"/>
      </label>
      <button type="submit" className="liago-btn-secondary">Guardar fecha de emisión</button>
    </form>
  </section>
  <NewQuotationForm customers={customers||[]} products={products||[]} currency={organization.currency||"PYG"}
    locations={locations} previousChoices={choices} photographyOnly={photographyOnly}
    initial={{...quotation,items:(items||[]).map(x=>({...x,quantity:Number(x.quantity),unit_price:Number(x.unit_price)}))}}/>
 </div>;
}
