import Link from "next/link";
import { notFound } from "next/navigation";
import { STUDIO_ADMIN } from "@/components/aym-studio/calendar-time";
import { commercialOrgIds,type DirectoryCustomer,type Profile } from "@/components/aym-studio/client-services";
import { studioSession } from "../access";
import { ClientDirectory } from "./directory";

export const dynamic="force-dynamic";
export const metadata={title:"Clientes por servicio | LiaGo",robots:{index:false,follow:false}};

export default async function ClientsPage(){
  const {role,supabase}=await studioSession();
  if(role!=="owner")notFound();
  const [customers,profiles]=await Promise.all([
    supabase.from("customers").select("id,name,organization_id,status,customer_code").in("organization_id",[...commercialOrgIds]).is("deleted_at",null).order("name").order("id").limit(1000),
    supabase.from("aym_client_service_profiles").select("customer_id,services,birthday,children,source_date,source_date_kind,source_url").limit(1000),
  ]);
  return <main className="mx-auto max-w-6xl space-y-3 px-3 py-4 text-slate-900 sm:px-6">
    <header className="flex flex-wrap justify-between gap-2"><div><p className="text-xs font-semibold text-teal-800">LiaGo · Administración</p><h1 className="text-2xl font-bold">Clientes por servicio</h1><p className="mt-1 text-sm text-slate-600">Fotografía, Informática e Inglés, sin duplicar fichas.</p></div>
    <div className="flex flex-wrap items-start gap-2 text-sm font-semibold"><Link className="rounded-lg border px-3 py-2" href={STUDIO_ADMIN}>Volver al inicio</Link><Link className="rounded-lg border px-3 py-2" href={STUDIO_ADMIN+"?vista=clientes#nuevo-cliente"}>Gestionar clientes de A&amp;M</Link></div></header>
    {customers.error||profiles.error?<p role="alert" className="text-sm text-red-800">No se pudieron leer las fichas. Volvé a intentar.</p>
    :<ClientDirectory customers={(customers.data??[]) as DirectoryCustomer[]} profiles={(profiles.data??[]) as Profile[]}/>}
  </main>;
}
