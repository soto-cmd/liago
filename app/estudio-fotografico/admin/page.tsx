import type { Metadata } from "next";
import Link from "next/link";
import { clockLabel, dateLabel, studioMonth, studioToday, STUDIO_ADMIN } from "@/components/aym-studio/calendar-time";
import { AYM_STUDIO_ORGANIZATION_ID } from "@/lib/organizations/aym-studio";
import { parseStudioClientFilters } from "@/components/aym-studio/office-destinations";
import { StudioCustomerList, StudioGuestMenu, StudioOfficeMenu } from "./office";
import { NewStudioCustomer } from "./new-customer";
import { StudioDashboard } from "./dashboard";
import { GoogleStudioCalendar } from "./google-view";
import { studioGoogleEmbed, type GoogleSource, type GoogleView } from "@/components/aym-studio/google-calendar";
import { StudioWelcome } from "@/components/aym-studio/studio-welcome";
import { readWelcomeTasks } from "./equipo/data";
import { studioSession } from "./access";
import { saveStudioEvent } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel privado | A&M", robots: { index: false, follow: false } };
const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
const label = "grid gap-1 text-sm font-medium text-slate-700";
const button = "rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-900";
const outline = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800";
const panel = "rounded-xl border border-slate-200 bg-white p-4";
const messages: Record<string, string> = {
  "evento-invalido": "Revisá el nombre, la fecha de inicio y la de fin.",
  "evento-guardado": "Evento guardado.",
  "acceso-agregado": "Correo autorizado. Podrá entrar con una cuenta de LiaGo verificada con ese mismo correo.",
  "acceso-quitado": "Acceso quitado.",
  "correo-invalido": "Ingresá un correo válido.",
  "sin-acceso": "No tenés permiso para hacer este cambio.",
  error: "No se pudo guardar. Volvé a intentar.",
};
type StudioEvent = {
  id: string; title: string; starts_at: string; ends_at: string | null;
  location: string; notes: string; status: "scheduled" | "canceled";
};

function EventForm({ month, event }: { month: string; event?: StudioEvent }) {
  return <form action={saveStudioEvent} className="mt-3 grid gap-3">
    <input type="hidden" name="mes" value={month}/>
    {event ? <input type="hidden" name="id" value={event.id}/> : null}
    <label className={label}>Evento<input name="title" required maxLength={160} defaultValue={event?.title} className={field}/></label>
    <div className="grid gap-2 sm:grid-cols-2">
      <label className={label}>Inicio<input name="starts_at" type="datetime-local" required defaultValue={event?.starts_at.slice(0, 16)} className={field}/></label>
      <label className={label}>Fin (opcional)<input name="ends_at" type="datetime-local" defaultValue={event?.ends_at?.slice(0, 16)} className={field}/></label>
    </div>
    <label className={label}>Lugar<input name="location" maxLength={180} defaultValue={event?.location} className={field}/></label>
    <label className={label}>Notas privadas<textarea name="notes" rows={2} maxLength={2000} defaultValue={event?.notes} className={field}/></label>
    {event ? <label className={label}>Estado<select name="status" defaultValue={event.status} className={field}><option value="scheduled">Agendado</option><option value="canceled">Cancelado</option></select></label> : null}
    <button className={button} type="submit">Guardar evento</button>
  </form>;
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ mes?: string; resultado?: string; vista?: string; q?: string; pagina?: string; tipo?: string; estado?: string }> }) {
  const { supabase, userId, role, permissionError } = await studioSession();
  if (role === "none") return <main className="mx-auto my-16 max-w-lg px-5">
    <div className={panel}><h1 className="text-xl font-bold">{permissionError ? "Calendario no disponible" : "Acceso solo por invitación"}</h1>
    <p className="mt-3 text-sm text-slate-700">{permissionError ? "Volvé a intentar más tarde." : "Pedile al administrador de A&M que autorice el correo de tu cuenta de LiaGo."}</p>
    <Link className="mt-4 inline-block text-sm font-semibold text-teal-800 underline" href="/estudio-fotografico">Volver al portafolio</Link></div>
  </main>;

  const { mes, resultado, vista, q, pagina, tipo, estado } = await searchParams, today = studioToday(), month = studioMonth(mes, today);
  const owner = role === "owner";
  const linked = !owner || vista === "calendario"
    ? await supabase.from("aym_studio_calendar_connection").select("calendar_id,owner_calendar_id").maybeSingle()
    : null;
  const canSeeGoogle = owner || Boolean(linked?.data);
  if (!vista && !mes && !resultado) {
    const [tasks, proposals] = await Promise.all([
      readWelcomeTasks(supabase),
      owner ? supabase.from("aym_studio_event_proposals").select("id",{count:"exact",head:true}).eq("status","pending") : null,
    ]);
    return <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 text-slate-900 sm:px-6">
      <StudioWelcome userId={userId} tasks={tasks} />
      <StudioDashboard owner={owner} canSeeGoogle={canSeeGoogle} pendingProposals={proposals?.count ?? null} tasks={tasks} />
      {owner ? <StudioOfficeMenu month={month.key} view="inicio" /> : null}
      <Link className={outline + " inline-block"} href="/estudio-fotografico">Ver portafolio público</Link>
    </main>;
  }
  if (canSeeGoogle && vista === "calendario") {
    const data = linked?.data, error = linked?.error;
    const urls: Partial<Record<GoogleSource, Record<GoogleView,string>>> = {};
    for (const source of ["ambos","eventos","adrian"] as const) {
      const month = studioGoogleEmbed(data?.calendar_id,data?.owner_calendar_id,source,"MONTH");
      const week = studioGoogleEmbed(data?.calendar_id,data?.owner_calendar_id,source,"WEEK");
      const agenda = studioGoogleEmbed(data?.calendar_id,data?.owner_calendar_id,source,"AGENDA");
      if (month && week && agenda) urls[source] = { MONTH: month, WEEK: week, AGENDA: agenda };
    }
    if (!urls.eventos || !urls.adrian) delete urls.ambos;
    return <main className="mx-auto max-w-6xl space-y-3 px-3 py-4 text-slate-900 sm:px-6">
      <h1 className="text-xl font-bold sm:text-2xl">Calendario de A&amp;M</h1>
      {owner ? <StudioOfficeMenu month={month.key} view="calendario" /> : <StudioGuestMenu canSeeGoogle />}
      <nav aria-label="Origen de la agenda" className="flex flex-wrap gap-2">
        <span className="rounded-lg bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-900" aria-current="page">Google Calendar</span>
        <Link href={STUDIO_ADMIN + "?vista=interna&mes=" + month.key} className={outline}>Agenda interna</Link>
        <Link href={STUDIO_ADMIN + "/propuestas"} className={outline}>{owner ? "Revisar propuestas" : "Proponer evento"}</Link>
      </nav>
      <section className="rounded-xl border border-slate-200 bg-white" aria-label="Google Calendar">
        {urls.eventos || urls.adrian ? <GoogleStudioCalendar urls={urls} /> :
          <p className="p-3 text-sm text-slate-700" role="status">{error ? "No se pudo consultar la conexión con Google Calendar." : "Google Calendar todavía no está configurado."}</p>}
      </section>
    </main>;
  }
  if (owner && vista === "clientes") {
    const { term, page } = parseStudioClientFilters(q, pagina);
    const size = 20, from = (page - 1) * size;
    const type = tipo === "PERSON" || tipo === "COMPANY" ? tipo : "";
    const status = estado === "ACTIVE" || estado === "INACTIVE" || estado === "BLOCKED" ? estado : "";
    let base = supabase.from("customers").select("id,name,customer_code,customer_type,status")
      .eq("organization_id", AYM_STUDIO_ORGANIZATION_ID).is("deleted_at", null)
      .order("name").order("id");
    if (type) base = base.eq("customer_type", type);
    if (status) base = base.eq("status", status);
    const query = term.replace(/[^\p{L}\p{M}\p{N} .@+\-]/gu, "").trim();
    if (query) base = base.or(["name", "customer_code", "tax_id", "email", "phone"].map(field => field + ".ilike.%" + query + "%").join(","));
    const { data, error } = await base.range(from, from + size);
    return <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 text-slate-900 sm:px-6">
      <h1 className="text-2xl font-bold">Administración de A&amp;M</h1>
      <StudioOfficeMenu month={month.key} view="clientes" />
      <NewStudioCustomer />
      <StudioCustomerList term={term} page={page} type={type} status={status} customers={(data || []).slice(0, size)}
        hasNext={page < 200 && (data?.length || 0) > size} failed={Boolean(error)} />
    </main>;
  }
  const listed = await supabase.from("aym_studio_events").select("id,title,starts_at,ends_at,location,notes,status")
    .lt("starts_at", month.end + "T00:00:00")
    .or("starts_at.gte." + month.start + "T00:00:00,ends_at.gt." + month.start + "T00:00:00")
    .order("starts_at");
  const events = (listed.data || []) as StudioEvent[];
  const days = new Map(month.slots.filter((x): x is string => x !== null).map((day) => [day, events.filter((e) =>
    e.starts_at.slice(0, 10) <= day && (e.starts_at.slice(0, 10) === day || (e.ends_at !== null && e.ends_at > day + "T00:00:00")),
  )]));
  const eventDay = (e: StudioEvent) => e.starts_at.slice(0, 10) < month.start ? month.start : e.starts_at.slice(0, 10);

  return <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 text-slate-900 sm:px-6">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-sm font-semibold text-teal-800">A&amp;M Producciones · {owner ? "Administrador" : "Colaborador"}</p>
      <h1 className="text-2xl font-bold">Agenda interna</h1><p className="mt-1 text-sm text-slate-600">Horarios de Paraguay. Los eventos no aparecen en el portafolio público.</p></div>
      <Link className={outline} href="/estudio-fotografico">Ver portafolio público</Link>
    </header>
    {owner ? <StudioOfficeMenu month={month.key} view="interna"/> : <StudioGuestMenu canSeeGoogle={canSeeGoogle}/>}
    {canSeeGoogle ? <nav aria-label="Origen de la agenda" className="flex flex-wrap gap-2">
      <Link href={STUDIO_ADMIN + "?vista=calendario"} className={outline}>Google Calendar</Link>
      <span className="rounded-lg bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-900" aria-current="page">Agenda interna</span>
      <Link href={STUDIO_ADMIN + "/propuestas"} className={outline}>{owner ? "Revisar propuestas" : "Proponer evento"}</Link>
    </nav> : null}
    {resultado && Object.hasOwn(messages, resultado) ? <p role="status" className={panel}>{messages[resultado]}</p> : null}
    <div className={owner ? "grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]" : "grid gap-4"}>
      <section className={panel} aria-label="Calendario del mes">
        <div className="mb-4 flex items-center justify-between gap-2">
          <Link aria-label="Mes anterior" className={outline} href={STUDIO_ADMIN + "?vista=interna&mes=" + month.prev}>Anterior</Link>
          <div className="text-center"><h2 className="font-bold capitalize">{month.label}</h2>{month.key!==today.slice(0,7) ? <Link className="text-xs font-semibold text-teal-800" href={STUDIO_ADMIN + "?vista=interna"}>Volver a hoy</Link> : null}</div>
          <Link aria-label="Mes siguiente" className={outline} href={STUDIO_ADMIN + "?vista=interna&mes=" + month.next}>Siguiente</Link>
        </div>
        {listed.error ? <p role="alert" className="text-sm text-red-800">No se pudo cargar el calendario.</p> : <>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-600">
            {["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"].map((name)=><div key={name}>{name}</div>)}
            {month.slots.map((day,i)=> !day ? <span key={i}/> : <div key={day} className={"min-h-12 rounded border p-1 text-left " + (day===today ? "border-teal-700 bg-teal-50" : "border-slate-200")}>
              <span>{Number(day.slice(-2))}</span>
              {(days.get(day)||[]).length ? <a className="block text-xs font-bold text-teal-800 underline" href={"#dia-" + day} aria-label={dateLabel(day) + ": " + (days.get(day)||[]).length + " eventos"}>{(days.get(day)||[]).length}</a> : null}
            </div>)}
          </div>
          <div className="mt-4 space-y-3">
            <h3 className="font-semibold">Eventos del mes</h3>
            {!events.length ? <p className="text-sm text-slate-600">Todavía no hay eventos en este mes.</p> : null}
            {[...days].filter(([, list]) => list.length).map(([day,list]) => <section id={"dia-" + day} key={day} className="scroll-mt-4">
              <h4 className="mb-1 text-sm font-semibold capitalize text-slate-700">{dateLabel(day)}</h4>
              <ul className="space-y-1">{list.map((e) => <li key={e.id} className="rounded-lg border border-slate-200 p-2.5 text-sm">
                {eventDay(e) === day ? <>
                  <p><strong>{e.title}</strong>{e.status === "canceled" ? <span className="ml-2 text-red-800">Cancelado</span> : null}</p>
                  <p className="mt-1 text-slate-600">{clockLabel(e.starts_at)}{e.ends_at ? " a " + (e.ends_at.slice(0,10)!==e.starts_at.slice(0,10) ? dateLabel(e.ends_at) + " " : "") + clockLabel(e.ends_at) : ""}{e.location ? " · " + e.location : ""}</p>
                  {e.notes ? <p className="mt-1 whitespace-pre-wrap">{e.notes}</p> : null}
                  {owner ? <details className="mt-2"><summary className="cursor-pointer font-semibold text-teal-800">Editar evento</summary><EventForm month={month.key} event={e}/></details> : null}
                </> : <a className="text-teal-800 underline" href={"#dia-" + eventDay(e)}>{e.title} · continúa</a>}
              </li>)}</ul>
            </section>)}
          </div>
        </>}
      </section>
      {owner ? <aside className="space-y-4">
        <details className={panel}><summary className="cursor-pointer font-bold">Nuevo evento interno</summary><p className="mt-2 text-xs text-slate-600">Solo para eventos que no cargás en Google Calendar.</p><EventForm month={month.key}/></details>
      </aside> : null}
    </div>
  </main>;
}
