import Link from "next/link";
import { FileText } from "lucide-react";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";
import { NewQuotationForm } from "@/components/quotations/new-quotation-form";

export default async function QuotationsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {supabase,organizationId,organization}=await requireActiveOrganization();
 const params=await searchParams;
 const tab=typeof params.tab==="string" && ["nueva","cotizaciones","comprobantes"].includes(params.tab)?params.tab:(params.error?"nueva":"cotizaciones");
 const pageSize=60;
 const rawPage=typeof params.page==="string"?Number(params.page):1;
 const page=Number.isSafeInteger(rawPage)&&rawPage>0&&rawPage<=100000?rawPage:1;
 const quoteQuery=supabase.from("quotations").select("id,number,issued_at,total,status,sale_id,customers(name)")
   .eq("organization_id",organizationId).order("issued_at",{ascending:false}).order("id",{ascending:false})
   .range((page-1)*pageSize,page*pageSize);
 if(tab==="comprobantes")quoteQuery.not("sale_id","is",null);

 // Solo A&M Fotografía usa el catálogo de servicios de fotografía en cotizaciones.
 // No cambiar el catálogo compartido, los productos de tienda ni otras empresas.
 const photographyOnly=organizationId==="7369c304-d00d-4a13-bf59-3c9bb201bfef";
 const productsQuery=supabase.from("products").select("id,name,description,sale_price,item_type").eq("organization_id",organizationId).eq("status","ACTIVE").is("deleted_at",null).order("name");
 if(photographyOnly)productsQuery.eq("item_type","SERVICE");
 const [{data:customers},{data:products},{data:quoteRows,error},{data:savedLocations},{data:recentChoices}]=await Promise.all([
  supabase.from("customers").select("id,name,customer_code,phone,whatsapp,city").eq("organization_id",organizationId).eq("status","ACTIVE").is("deleted_at",null).order("name"),
  productsQuery,
  quoteQuery,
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
 const labels:Record<string,string>={DRAFT:"Preparada",SENT:"Enviada",ACCEPTED:"Aceptada",REJECTED:"Rechazada",CANCELED:"Anulada"};
 const currency=organization.currency||"PYG";
 const quotes=(quoteRows||[]).slice(0,pageSize);
 const linkedQuotes=quotes.filter(q=>!!q.sale_id);
 const hasNext=(quoteRows?.length||0)>pageSize;
 const pageHref=(next:number)=>"/app/quotations?tab="+tab+"&page="+next;
 return <div className="mx-auto max-w-[1500px] space-y-6 p-4 md:p-8">
  <div><div className="flex items-center gap-2 text-sm font-semibold text-blue-700"><FileText className="h-4 w-4"/> Documentos comerciales</div><h1 className="mt-1 text-3xl font-extrabold text-slate-950">Cotizaciones</h1><p className="mt-2 text-sm text-slate-500">Creá y conservá tus cotizaciones. Consultá sus comprobantes y recibos vinculados sin perder el documento original.</p></div>
  {params.error?<div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">No se pudo guardar la cotización. Comprobá la configuración y los campos.</div>:null}
  <nav aria-label="Documentos comerciales" className="flex flex-wrap gap-2 border-b pb-2">{[["cotizaciones","Cotizaciones"],["nueva","Nueva cotización"],["comprobantes","Comprobantes vinculados"]].map(([id,label])=><Link key={id} href={"/app/quotations?tab="+id} aria-current={tab===id?"page":undefined} className={"rounded-lg px-4 py-2 text-sm font-semibold "+(tab===id?"bg-blue-700 text-white":"bg-white text-slate-700 hover:bg-blue-50")}>{label}</Link>)}</nav>
  {tab==="nueva"?<section className="liago-card p-4"><h2 className="mb-3 font-bold">Nueva cotización</h2><p className="mb-4 text-sm text-slate-600">Primero creá la cotización. Después de aceptarla, generá el comprobante desde esa misma cotización sin volver a cargar los datos.</p><NewQuotationForm customers={customers||[]} products={products||[]} currency={currency} locations={locations} previousChoices={previousChoices} photographyOnly={photographyOnly}/></section>:null}
  {tab==="cotizaciones"?<section className="liago-card overflow-hidden"><div className="flex items-center justify-between gap-3 border-b px-5 py-3"><h2 className="font-bold">Historial de cotizaciones</h2><Link href="/app/quotations?tab=nueva" className="liago-btn-primary">Nueva cotización</Link></div>
   {error?<p className="p-5 text-sm text-red-700">No se pudo consultar el historial. Verificá la migración de cotizaciones.</p>:
   quotes?.length?<div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-4">Número</th><th className="p-4">Cliente</th><th className="p-4">Fecha</th><th className="p-4">Importe</th><th className="p-4">Estado</th><th className="p-4">Documentos</th></tr></thead><tbody>{quotes.map(q=><tr key={q.id} className="border-t"><td className="p-4 font-semibold"><Link href={"/app/quotations/"+q.id} className="text-blue-700 hover:underline">{String(q.number).padStart(4,"0")}</Link></td><td className="p-4">{(q.customers as unknown as {name:string}|null)?.name||"—"}</td><td className="p-4">{new Date(q.issued_at).toLocaleDateString("es-PY")}</td><td className="p-4">{Number(q.total).toLocaleString("es-PY")} {currency}</td><td className="p-4">{labels[q.status]||q.status}</td><td className="p-4"><div className="flex flex-wrap gap-x-4 gap-y-2"><Link href={"/app/quotations/"+q.id} className="font-semibold text-blue-700 hover:underline">{q.sale_id?"Ver cotización / PDF":"Ver cotización / Editar"}</Link><Link href={"/app/quotations/"+q.id+"/edit?copy=1"} className="font-semibold text-blue-700 hover:underline">Crear similar</Link>{q.sale_id?<Link href={"/app/sales/"+q.sale_id} className="font-semibold text-emerald-700 hover:underline">Comprobante y recibos</Link>:q.status==="ACCEPTED"?<Link href={"/app/quotations/"+q.id} className="font-semibold text-emerald-700 hover:underline">Registrar cobro</Link>:null}</div></td></tr>)}</tbody></table></div>:
   <p className="p-6 text-sm text-slate-500">{page>1?"No hay más cotizaciones en esta página.":"Todavía no hay cotizaciones registradas en esta empresa."}</p>}
  </section>:null}
  {tab==="comprobantes"?<section className="liago-card overflow-hidden"><div className="border-b p-4"><h2 className="font-bold">Comprobantes vinculados</h2><p className="mt-1 text-sm text-slate-500">Se reutiliza la operación vinculada a cada cotización; no se genera una nueva venta ni se duplican conceptos.</p></div>
  {error?<p className="p-4 text-red-700">No se pudo consultar las cotizaciones.</p>:linkedQuotes.length?<div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-slate-50"><tr><th className="p-3">Cotización</th><th className="p-3">Cliente</th><th className="p-3">Total</th><th className="p-3">Comprobante</th></tr></thead><tbody>{linkedQuotes.map(q=><tr className="border-t" key={q.id}><td className="p-3"><Link href={"/app/quotations/"+q.id} className="text-blue-700 underline">N.º {q.number}</Link></td><td className="p-3">{(q.customers as unknown as {name:string}|null)?.name||"—"}</td><td className="p-3">{Number(q.total).toLocaleString("es-PY")} {currency}</td><td className="p-3"><Link href={"/app/sales/"+q.sale_id} className="font-semibold text-blue-700 underline">Ver operación y cobros</Link></td></tr>)}</tbody></table></div>:<p className="p-4 text-sm text-slate-500">{page>1?"No hay más comprobantes en esta página.":"No hay comprobantes vinculados."}</p>}</section>:null}
  {tab!=="nueva"&&!error&&(page>1||hasNext)?<nav aria-label="Paginación de documentos" className="flex items-center justify-between gap-3">
    {page>1?<Link href={pageHref(page-1)} className="liago-btn-secondary">Anterior</Link>:<span/>}
    <span className="text-sm text-slate-600">Página {page}</span>
    {hasNext?<Link href={pageHref(page+1)} className="liago-btn-secondary">Siguiente</Link>:<span/>}
  </nav>:null}
 </div>;
}
