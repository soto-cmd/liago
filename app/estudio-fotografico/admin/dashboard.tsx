import Link from "next/link";
import { CalendarDays, CalendarPlus, ChevronRight, ClipboardList, Monitor, Users } from "lucide-react";
import { STUDIO_ADMIN, dateLabel, studioToday } from "@/components/aym-studio/calendar-time";
import type { readWelcomeTasks } from "./equipo/data";

export function StudioDashboard({ owner, canSeeGoogle, pendingProposals, tasks }: { owner: boolean; canSeeGoogle: boolean; pendingProposals: number | null; tasks: Awaited<ReturnType<typeof readWelcomeTasks>> }) {
  const shortcuts = [
    { title: "Calendario", detail: canSeeGoogle ? "Google Calendar y agenda interna" : "Agenda del equipo", href: STUDIO_ADMIN + (canSeeGoogle ? "?vista=calendario" : "?vista=interna"), Icon: CalendarDays },
    ...(canSeeGoogle ? [{
      title: owner ? "Propuestas de eventos" : "Proponer evento",
      detail: owner ? (pendingProposals ? pendingProposals + (pendingProposals === 1 ? " pendiente" : " pendientes") : "Revisá las solicitudes del equipo") : "Enviá fecha y datos a Adrián para revisar",
      href: STUDIO_ADMIN + "/propuestas", Icon: CalendarPlus,
    }] : []),
    { title: "Tareas y alertas", detail: owner ? "Revisá y asigná tareas al equipo" : "Consultá tus tareas asignadas", href: STUDIO_ADMIN + "/equipo", Icon: ClipboardList },
    { title: "Oficina visual", detail: "Escritorios y estados de las tareas", href: STUDIO_ADMIN + "/oficina", Icon: Monitor },
    ...(owner ? [{ title: "Clientes", detail: "Buscá o gestioná los contactos de A&M", href: STUDIO_ADMIN + "?vista=clientes", Icon: Users }] : []),
  ];
  return <div className="space-y-4">
    <section className="rounded-2xl bg-slate-900 px-5 py-5 text-white sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-wider text-teal-200">A&amp;M Producciones · {owner ? "Administrador" : "Colaborador"}</p>
      <h1 className="mt-1 text-2xl font-bold">Inicio del estudio</h1>
      <p className="mt-2 text-sm capitalize text-slate-200">{dateLabel(studioToday())}</p>
    </section>
    <section className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-label="Accesos rápidos">
      {shortcuts.map(({ title, detail, href, Icon }) => <Link key={href} href={href} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-slate-900 hover:border-teal-500 hover:bg-teal-50">
        <Icon size={20} className="shrink-0 text-teal-800" aria-hidden="true" />
        <span className="min-w-0 flex-1"><strong className="block text-sm">{title}</strong><span className="block text-xs text-slate-600">{detail}</span></span>
        <ChevronRight size={16} aria-hidden="true" />
      </Link>)}
    </section>
    <section className="rounded-xl border border-slate-200 bg-white p-4" aria-label="Mis próximas tareas">
      <div className="flex flex-wrap justify-between gap-2"><h2 className="font-bold">Mis próximas tareas</h2><Link className="rounded-lg px-2 text-sm font-semibold text-teal-800 hover:bg-teal-50" href={STUDIO_ADMIN + "/equipo"}>Ver todas</Link></div>
      {tasks.length ? <ul className="mt-2 grid gap-2 sm:grid-cols-3">{tasks.map(task => <li className="rounded-lg border border-slate-200 p-2 text-sm" key={task.id}><strong className="break-words">{task.title}</strong>{task.due_on ? <span className="block text-xs text-slate-600">{dateLabel(task.due_on)}</span> : null}</li>)}</ul>
        : <p className="mt-2 text-sm text-slate-600">No hay tareas próximas para mostrar.</p>}
    </section>
  </div>;
}
