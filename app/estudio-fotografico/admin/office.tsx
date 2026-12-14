import Link from "next/link";
import { STUDIO_ADMIN, STUDIO_MANAGEMENT } from "@/components/aym-studio/calendar-time";
import { openStudioOffice } from "./actions";

const actionButton = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-50 aria-[current=page]:border-teal-700 aria-[current=page]:bg-teal-50";

function OfficeButton({ id, children }: { id: string; children: React.ReactNode }) {
  return <form action={openStudioOffice}>
    <button type="submit" name="destino" value={id} className={actionButton}>{children}</button>
  </form>;
}

export function StudioOfficeMenu({ month, view }: { month: string; view: "inicio" | "calendario" | "interna" | "clientes" | "administracion" }) {
  return <nav aria-label="Herramientas privadas de A&M" className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2">
    <Link className={actionButton} aria-current={view === "inicio" ? "page" : undefined} href={STUDIO_ADMIN}>Inicio</Link>
    <Link className={actionButton} aria-current={view === "calendario" || view === "interna" ? "page" : undefined} href={STUDIO_ADMIN + "?vista=calendario&mes=" + month}>Calendario</Link>
    <Link className={actionButton} aria-current={view === "clientes" ? "page" : undefined} href={STUDIO_ADMIN + "?vista=clientes"}>Clientes</Link>
    <Link className={actionButton} href={STUDIO_ADMIN + "/equipo"}>Tareas y alertas</Link>
    <Link className={actionButton} aria-current={view === "administracion" ? "page" : undefined} href={STUDIO_MANAGEMENT}>Administración</Link>
  </nav>;
}

export function StudioCommercialActions() {
  return <div className="mt-3 space-y-2">
    <div className="flex flex-wrap gap-2">
      <OfficeButton id="new_quote">Nueva cotización</OfficeButton>
      <OfficeButton id="quotations">Cotizaciones existentes</OfficeButton>
      <OfficeButton id="receipts">Mis recibos</OfficeButton>
      <OfficeButton id="new_receipt">Nuevo recibo</OfficeButton>
    </div>
    <p className="text-xs text-slate-600">Si el cobro pertenece a una cotización, abrí esa cotización para no duplicar la operación.</p>
  </div>;
}

export function StudioCustomerList({ customers, term, page, hasNext, failed, type, status }: {
  customers: Array<{ id: string; name: string; customer_code: string | null; customer_type: string; status: string }>;
  term: string; page: number; hasNext: boolean; failed: boolean; type: string; status: string;
}) {
  const url = (n: number) => STUDIO_ADMIN + "?vista=clientes&pagina=" + n + "&" + new URLSearchParams({q: term, tipo: type, estado: status}).toString();
  return <section className="rounded-xl border border-slate-200 bg-white p-4" aria-label="Clientes de A&M">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div><h2 className="text-lg font-bold">Clientes de A&amp;M</h2><p className="text-sm text-slate-600">La misma lista que usa LiaGo para cotizaciones y recibos.</p></div>
      <OfficeButton id="customers">Gestionar clientes</OfficeButton>
    </div>
    <form action={STUDIO_ADMIN} className="my-3 flex flex-wrap gap-2" role="search" aria-label="Buscar clientes">
      <input type="hidden" name="vista" value="clientes"/>
      <input type="search" name="q" defaultValue={term} maxLength={100} aria-label="Buscar por nombre, código, documento, correo o teléfono" placeholder="Nombre, código o documento…" className="min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm"/>
      <select name="tipo" aria-label="Tipo de cliente" defaultValue={type} className="rounded-lg border border-slate-300 px-2 text-sm"><option value="">Todos los tipos</option><option value="PERSON">Personas</option><option value="COMPANY">Empresas</option></select>
      <select name="estado" aria-label="Estado del cliente" defaultValue={status} className="rounded-lg border border-slate-300 px-2 text-sm"><option value="">Todos los estados</option><option value="ACTIVE">Activos</option><option value="INACTIVE">Inactivos</option><option value="BLOCKED">Bloqueados</option></select>
      <button className={actionButton} type="submit">Filtrar</button>
      {term || type || status ? <Link className={actionButton} href={STUDIO_ADMIN + "?vista=clientes"}>Limpiar</Link> : null}
    </form>
    {failed ? <p role="alert" className="text-sm text-red-800">No se pudo consultar la lista. Volvé a intentar.</p> : customers.length ? <ul className="divide-y divide-slate-100 border-y">{customers.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-1 py-2 text-sm"><strong>{c.name}</strong>{c.customer_code ? <span className="text-slate-600">{c.customer_code}</span> : null}</li>)}</ul> : <p className="py-3 text-sm text-slate-600">{term || type || status ? "No hay clientes que coincidan con los filtros." : "No hay clientes en esta página."}</p>}
    {!failed && (page > 1 || hasNext) ? <nav aria-label="Páginas de clientes" className="mt-3 flex flex-wrap items-center gap-2">
      {page > 1 ? <Link href={url(page - 1)} className={actionButton}>Anterior</Link> : null}<span className="text-sm">Página {page}</span>{hasNext ? <Link href={url(page + 1)} className={actionButton}>Siguiente</Link> : null}
    </nav> : null}
  </section>;
}

export function StudioGuestMenu({ canSeeGoogle = false }: { canSeeGoogle?: boolean }) {
  return <nav aria-label="Herramientas privadas de A&M" className="flex flex-wrap items-center gap-2">
    <Link className={actionButton} href={STUDIO_ADMIN}>Inicio</Link>
    <Link className={actionButton} href={STUDIO_ADMIN + (canSeeGoogle ? "?vista=calendario" : "?vista=interna")}>Calendario</Link>
    <Link className={actionButton} href={STUDIO_ADMIN + "/equipo"}>Mis tareas y alertas</Link>
  </nav>;
}
