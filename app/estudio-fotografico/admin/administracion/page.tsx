import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STUDIO_ADMIN, STUDIO_MANAGEMENT, studioMonth } from "@/components/aym-studio/calendar-time";
import { studioSession } from "../access";
import { grantStudioAccess, revokeStudioAccess } from "../actions";
import { StudioCommercialActions, StudioOfficeMenu } from "../office";
import Link from "next/link";
import { ChevronRight, FolderOpen } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Administración | A&M", robots: { index: false, follow: false } };
const results: Record<string, string> = {
  "acceso-agregado": "Correo autorizado. La persona podrá entrar con su cuenta de LiaGo.",
  "acceso-quitado": "Acceso quitado.",
  "correo-invalido": "Ingresá un correo válido.",
  error: "No se pudo guardar. Volvé a intentar.",
};
const panel = "rounded-xl border border-slate-200 bg-white p-3 sm:p-4";

export default async function StudioManagementPage({ searchParams }: { searchParams: Promise<{ resultado?: string }> }) {
  const { role, supabase, permissionError } = await studioSession();
  if (permissionError) return <main className="mx-auto max-w-2xl p-6"><p role="alert">No se pudo verificar el acceso. Volvé a intentar.</p></main>;
  if (role !== "owner") notFound();
  const [{ resultado }, allowed] = await Promise.all([
    searchParams, supabase.from("aym_studio_access").select("email").order("email"),
  ]);
  return <main className="mx-auto max-w-6xl space-y-3 px-4 py-4 text-slate-900 sm:px-6">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div><p className="text-sm font-semibold text-teal-800">A&amp;M Producciones</p><h1 className="text-2xl font-bold">Administración</h1></div>
      <Link href={STUDIO_ADMIN} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100">Salir de Administración</Link>
    </header>
    <StudioOfficeMenu view="administracion" month={studioMonth(undefined).key} />
    {resultado && Object.hasOwn(results, resultado) ? <p className={panel} role="status">{results[resultado]}</p> : null}

    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="grid gap-3">
      <section className={panel}>
        <h2 className="font-bold">Gestión comercial</h2>
        <StudioCommercialActions />
        <Link className="mt-3 inline-block rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-teal-900" href={STUDIO_ADMIN + "?vista=clientes#nuevo-cliente"}>Agregar cliente de A&amp;M</Link>
        <Link className="mt-3 ml-2 inline-block rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-teal-900" href={STUDIO_ADMIN + "/clientes"}>Clientes por servicio</Link>
      </section>
      <Link href={STUDIO_MANAGEMENT + "/recursos"} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 hover:border-teal-600">
        <FolderOpen className="shrink-0 text-teal-800" size={20} aria-hidden="true" />
        <span className="min-w-0 flex-1"><strong className="block text-sm">Biblioteca de recursos</strong><span className="text-xs text-slate-600">Flyers, avisos, condiciones y políticas</span></span>
        <ChevronRight className="text-teal-800" size={18} aria-hidden="true" />
      </Link>
      </div>
      <section className={panel}>
        <h2 className="font-bold">Colaboradores</h2>
        <p className="mt-1 text-sm text-slate-600">Agenda interna y tareas propias. Sin acceso a configuración.</p>
        <details open={resultado === "correo-invalido" || resultado === "error"} className="mt-2 rounded-lg border border-slate-200 p-2">
          <summary className="cursor-pointer text-sm font-semibold text-teal-800">Autorizar colaborador</summary>
        <form action={grantStudioAccess} className="mt-2 flex flex-wrap items-end gap-2">
          <label className="grid min-w-0 flex-1 gap-1 text-sm font-medium">Correo<input name="email" type="email" maxLength={254} required className="min-w-0 rounded-lg border border-slate-300 px-3 py-2" /></label>
          <button type="submit" className="rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white">Autorizar</button>
        </form>
        </details>
        {allowed.error ? <p className="mt-3 text-sm text-red-800" role="alert">No se pudo leer la lista.</p> : !allowed.data?.length ? <p className="mt-3 text-sm text-slate-600">Todavía no agregaste a nadie.</p> : <ul className="mt-3 divide-y divide-slate-200">
          {allowed.data.map(({ email }: { email: string }) => <li className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm" key={email}>
            <span className="break-all">{email}<span className="ml-2 inline-block rounded bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-800">Colaborador</span></span>
            <form action={revokeStudioAccess}><input type="hidden" name="email" value={email} /><button className="rounded-md px-2 py-1 font-semibold text-red-800 hover:bg-red-50" type="submit" aria-label={"Quitar acceso de " + email}>Quitar acceso</button></form>
          </li>)}
        </ul>}
      </section>
    </div>
  </main>;
}
