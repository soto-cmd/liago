import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { STUDIO_ADMIN, STUDIO_MANAGEMENT } from "@/components/aym-studio/calendar-time";
import type { StudioResource } from "@/components/aym-studio/resources";
import { studioSession } from "../../access";
import { ResourceLibrary } from "./resource-library";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Recursos | A&M", robots: { index: false, follow: false } };

export default async function StudioResourcesPage() {
  const { role, permissionError, supabase } = await studioSession();
  if (permissionError) return <main className="mx-auto max-w-2xl p-6"><p role="alert">No se pudo verificar el acceso.</p></main>;
  if (role !== "owner") notFound();
  const { data, error } = await supabase.from("aym_studio_resources")
    .select("id,title,category,body,source_url,file_path,file_name,favorite,updated_at")
    .order("favorite", { ascending: false }).order("updated_at", { ascending: false }).limit(500);
  return <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 text-slate-900 sm:px-6">
    <header className="flex flex-wrap items-start justify-between gap-2">
      <div><p className="text-sm font-semibold text-teal-800">A&amp;M Producciones · Administración</p><h1 className="text-2xl font-bold">Biblioteca de recursos</h1>
      <p className="mt-1 text-sm text-slate-600">Guardá los originales que reutilizás. Esta biblioteca no se publica.</p></div>
      <div className="flex flex-wrap gap-2 text-sm font-semibold"><Link className="rounded-lg border px-3 py-2" href={STUDIO_MANAGEMENT}>Administración</Link><Link className="rounded-lg border px-3 py-2" href={STUDIO_ADMIN}>Salir de Administración</Link></div>
    </header>
    {error ? <p role="alert">No se pudo abrir la biblioteca. Volvé a intentar.</p> : <ResourceLibrary initial={(data ?? []) as StudioResource[]} />}
  </main>;
}
