import Link from "next/link";
import { FileText } from "lucide-react";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";
import { NewQuotationForm } from "@/components/quotations/new-quotation-form";
import { QuotationsHistory } from "@/components/quotations/quotations-history";

export default async function QuotationsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {supabase,organizationId,organization}=await requireActiveOrganization();
 const params=await searchParams;
 // Solo A&M Fotografía usa el catálogo de servicios de fotografía en cotizaciones.
 // No cambiar el catálogo compartido, los productos de tienda ni otras empresas.
 const photographyOnly=organizationId==="7369c304-d00d-4a13-bf59-3c9bb201bfef";
 const productsQuery=supabase.from("products").select("id,name,description,sale_price,item_type").eq("organization_id",organizationId).eq("status","ACTIVE").is("deleted_at",null).order("name");
 if(photographyOnly)productsQuery.eq("item_type","SERVICE");
 const [{data:customers},{data:products},{data:quotes,error},{data:savedLocations},{data:recentChoices}]=await Promise.all([
  supabase.from("customers").select("id,name,customer_code,phone,whatsapp,city").eq("organization_id",organizationId).eq("status","ACTIVE").is("deleted_at",null).order("name"),
  productsQuery,
  supabase.from("quotations").select("id,number,issued_at,total,status,customers(name)").eq("organization_id",organizationId).order("issued_at",{ascending:false}).limit(60),
  supabase.from("quotation_locations").select("name").eq("organization_id",organizationId).order("name").limit(400),
  supabase.from("quotations").select("event_name,event_time,included_services,payment_terms,payment_methods,bank_details").eq("organization_id",organizationId).order("issued_at",{ascending:false}).limit(150)
 ]);
 const locations=[...new Map([
  ...(savedLocations||[]).map(x=>x.name),
  ...(customers||[]).map(x=>(x as {city?:string|null}).city).filter((x):x is string=>!!x),
 ].map(name=>[name.trim().toLocaleLowerCase("es"),name.trim()] as const)).values()].filter(Boolean).sort((a,b)=>a.localeCompare(b,"es"));
 const previousChoices={
   events:(recentChoices||[]).map(q=>q.event_name).filter((x):x is string=>!!x),
   times:(recentChoices||[]).map(q=>q.event_time).filter((x):x is string=>!!x),
   includes:(recentChoices||[]).map(q=>q.included_services).filter((x):x is string=>!!x),
   terms:(recentChoices||[]).map(q=>q.payment_terms).filter((x):x is string=>!!x),
   methods:(recentChoices||[]).map(q=>q.payment_methods).filter((x):x is string=>!!x),
   banks:(recentChoices||[]).map(q=>q.bank_details).filter((x):x is string=>!!x)
 };
 const currency=organization.currency||"PYG";
 return <div className="mx-auto max-w-[1500px] space-y-4 p-4 md:p-6">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2 text-xs font-semibold text-blue-700"><FileText className="h-4 w-4"/> Documentos comerciales</div><h1 className="mt-1 text-2xl font-extrabold text-slate-950">Cotizaciones</h1><p className="mt-1 text-sm text-slate-500">Prepará presupuestos sin generar un cobro hasta su aceptación.</p></div><Link href="/app/quotations?new=1#nueva-cotizacion" className="liago-btn-primary">+ Nueva cotización</Link></div>
  {params.error?<div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">No se pudo guardar la cotización. Comprobá la configuración y los campos.</div>:null}
  <details id="nueva-cotizacion" className="liago-card p-4" open={params.new==="1"}><summary className="cursor-pointer font-bold text-slate-900">+ Nueva cotización <span className="ml-2 text-xs font-normal text-slate-500">Abrir / cerrar formulario</span></summary><div className="mt-4"><NewQuotationForm customers={customers||[]} products={products||[]} currency={currency} locations={locations} previousChoices={previousChoices} photographyOnly={photographyOnly}/></div></details>
  {error?<div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">No se pudo consultar el historial. Revisá la conexión y los permisos.</div>:<QuotationsHistory quotes={(quotes||[]).map(q=>({...q,total:Number(q.total),customers:q.customers as unknown as {name:string}|null}))} currency={currency}/>}
 </div>;
}
