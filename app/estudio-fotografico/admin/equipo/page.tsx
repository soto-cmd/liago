import Link from "next/link";
import { STUDIO_ADMIN, studioToday } from "@/components/aym-studio/calendar-time";
import { studioSession } from "../access";
import { changeStudioTask, createStudioTask, readStudioTaskAlert } from "./actions";

const states = [
  ["pending", "Pendiente"],
  ["in_progress", "En proceso"],
  ["completed", "Completada"],
] as const;
const input = "min-w-0 rounded-lg border border-zinc-300 px-3 py-2 text-sm";
const button = "rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700";

const messages = new Set([
  "No tenés permiso para asignar tareas.", "Revisá el título, el integrante y la fecha.",
  "El integrante debe estar autorizado y tener su correo confirmado.", "No se pudo guardar la tarea.",
  "Tarea asignada.", "No tenés acceso a esta tarea.", "No se pudo guardar el estado.",
  "Estado guardado.", "No tenés acceso a esta alerta.", "No se pudo marcar la alerta.",
  "Alerta marcada como leída.",
]);

function formatDate(value: string) {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

export default async function StudioTeamPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string; mensaje?: string; integrante?: string }>;
}) {
  const { supabase, role, permissionError } = await studioSession();
  const { estado, mensaje, integrante } = await searchParams;
  if (role === "none") return (
    <main className="mx-auto max-w-4xl px-4 py-12 text-zinc-900">
      <h1 className="text-2xl font-semibold">Tareas del estudio</h1>
      <p className="mt-2">{permissionError ? "No pudimos verificar tu acceso." : "Esta sección es solo para integrantes autorizados."}</p>
      <Link className="mt-4 inline-block text-sm font-medium" href={STUDIO_ADMIN}>Volver al panel</Link>
    </main>
  );

  const owner = role === "owner";
  const selected = states.find(([value]) => value === estado)?.[0] ?? "pending";
  const selectedMember = owner && typeof integrante === "string" && integrante.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(integrante) ? integrante.toLowerCase() : "";
  const today = studioToday();
  const taskQuery = supabase.from("aym_studio_tasks").select("id,title,notes,due_on,status,assignee_email,assignee_user_id")
    .eq("status", selected).order("due_on", { nullsFirst: false }).order("created_at", { ascending: false });
  const [tasks, contacts, auth] = await Promise.all([
    selectedMember ? taskQuery.eq("assignee_email", selectedMember) : taskQuery,
    owner ? supabase.from("aym_studio_access").select("email").order("email") : Promise.resolve({ data: [], error: null }),
    supabase.auth.getClaims(),
  ]);
  const userId = auth.data?.claims?.sub;
  const accountEmail = auth.data?.claims?.email;
  const ownerEmail = owner && typeof accountEmail === "string" ? accountEmail.trim().toLowerCase() : "";
  const assignees = [...new Set([ownerEmail, ...(contacts.data ?? []).map(({email}) => email)].filter(Boolean))];
  const alerts = userId ? await supabase.from("aym_studio_tasks").select("id,title")
    .eq("assignee_user_id", userId).is("alert_read_at", null).neq("status", "completed")
    .order("created_at", { ascending: false }) : { data: [], error: null };

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-8 text-zinc-900">
      <header>
        <Link href={STUDIO_ADMIN} className="text-sm font-medium text-zinc-600 hover:text-black">← Panel del estudio</Link>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-semibold">{owner ? "Tareas del equipo" : "Mis tareas"}</h1><Link href={STUDIO_ADMIN+"/oficina"} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-teal-800">Oficina visual</Link></div>
      </header>
      {mensaje && messages.has(mensaje) && <p role="status" className="rounded-lg bg-zinc-100 px-3 py-2 text-sm">{mensaje}</p>}

      {owner && (
        <section aria-labelledby="assign-title" className="rounded-xl border border-zinc-200 p-4">
          <h2 id="assign-title" className="mb-3 font-semibold">Asignar tarea</h2>
          {contacts.error ? <p role="alert" className="text-sm">No se pudo cargar la lista de integrantes.</p>
            : !assignees.length ? <p className="text-sm text-zinc-600">Primero agregá un integrante en Accesos del panel del estudio.</p> : (
            <form action={createStudioTask} className="grid gap-2 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">Tarea<input className={input} name="title" maxLength={160} required /></label>
              <label className="grid gap-1 text-sm">Integrante<select className={input} name="assignee_email" required defaultValue="">
                <option value="" disabled>Seleccionar integrante</option>
                {assignees.map((email) => <option key={email} value={email}>{email === ownerEmail ? "Yo · " + email : email}</option>)}
              </select></label>
              <label className="grid gap-1 text-sm">Vencimiento (opcional)<input className={input} type="date" name="due_on" /></label>
              <label className="grid gap-1 text-sm">Detalle (opcional)<textarea className={input} rows={2} name="notes" maxLength={2000} /></label>
              <button className={`${button} justify-self-start`} type="submit">Asignar</button>
            </form>
          )}
        </section>
      )}

      <section aria-labelledby="alert-title">
        <h2 id="alert-title" className="font-semibold">Mis alertas{alerts.data?.length ? ` (${alerts.data.length})` : ""}</h2>
        {alerts.error ? <p role="alert" className="text-sm">No se pudieron cargar las alertas.</p>
          : !alerts.data?.length ? <p className="text-sm text-zinc-600">No hay alertas sin leer.</p>
          : <ul className="mt-2 divide-y divide-amber-200 rounded-lg bg-amber-50 px-3">
            {alerts.data.map((alert) => <li key={alert.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span className="break-words">Nueva tarea: {alert.title}</span>
              <form action={readStudioTaskAlert}><input type="hidden" name="id" value={alert.id} />
                <button type="submit" className="rounded-md border border-amber-300 px-2 py-1 font-medium">Marcar como leída</button>
              </form>
            </li>)}
          </ul>}
      </section>

      {owner && <form action={STUDIO_ADMIN + "/equipo"} className="flex flex-wrap items-center gap-2 text-sm">
        <input type="hidden" name="estado" value={selected}/>
        <label htmlFor="aym-filtro-integrante">Responsable</label>
        <select id="aym-filtro-integrante" name="integrante" defaultValue={selectedMember} className={input}>
          <option value="">Todos</option>
          {assignees.map((email) => <option key={email} value={email}>{email === ownerEmail ? "Yo · " + email : email}</option>)}
          {selectedMember && !assignees.includes(selectedMember)
            ? <option value={selectedMember}>{selectedMember}</option> : null}
        </select>
        <button className="rounded-lg border border-zinc-300 px-3 py-2 font-medium" type="submit">Filtrar</button>
      </form>}
      <nav aria-label="Estado de las tareas" className="flex flex-wrap gap-2">
        {states.map(([value, label]) => <Link key={value} href={`?estado=${value}${selectedMember ? "&integrante=" + encodeURIComponent(selectedMember) : ""}`} aria-current={selected === value ? "page" : undefined}
          className={selected === value ? button : "rounded-lg border border-zinc-200 px-3 py-2 text-sm"}>{label}</Link>)}
      </nav>
      {tasks.error ? <p role="alert" className="text-sm">No se pudieron cargar las tareas.</p>
        : !tasks.data?.length ? <p className="text-sm text-zinc-600">No hay tareas en este estado.</p>
        : <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 px-3">
          {tasks.data.map((task) => <li key={task.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0 flex-1 basis-48">
              <p className="break-words font-medium">{task.title}</p>
              <p className="break-words text-xs text-zinc-600">{[owner ? task.assignee_email : "", task.due_on ? `Vence el ${formatDate(task.due_on)}` : ""].filter(Boolean).join(" · ")}</p>
              {task.status !== "completed" && task.due_on && task.due_on < today ? <p className="text-xs font-semibold text-red-800">Vencida</p> : null}
              {task.notes && <p className="mt-1 whitespace-pre-wrap break-words text-sm">{task.notes}</p>}
            </div>
            {userId === task.assignee_user_id && <form action={changeStudioTask} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={task.id} />
              <select className={input} name="status" aria-label={`Estado de ${task.title}`} defaultValue={task.status}>
                {states.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <button className={button} type="submit">Guardar</button>
            </form>}
          </li>)}
        </ul>}
    </main>
  );
}
