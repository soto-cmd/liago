import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowLeft, Search } from "lucide-react";
import { STUDIO_ADMIN, dateLabel, studioToday } from "@/components/aym-studio/calendar-time";
import { officeDesks, officeStatusLabels, studioTeamTaskUrl, type OfficeDesk, type OfficeTask } from "@/components/aym-studio/office-status";
import { studioSession } from "../access";
import { OfficeRefresh } from "./refresh";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {title:"Oficina visual | A&M",robots:{index:false,follow:false}};
type Database = Awaited<ReturnType<typeof studioSession>>["supabase"];

async function readOfficeTasks(supabase: Database, userId: string, owner: boolean) {
  const tasks: OfficeTask[] = [];
  const batch = 200;
  for (let offset=0;offset<5000;offset+=batch) {
    let query=supabase.from("aym_studio_tasks").select("id,title,due_on,status,assignee_email,assignee_user_id").order("id");
    if (!owner) query=query.eq("assignee_user_id",userId);
    const {data,error}=await query.range(offset,offset+batch-1);
    if (error) return {tasks:[] as OfficeTask[],failed:true,limited:false};
    tasks.push(...(data??[]) as OfficeTask[]);
    if (!data || data.length<batch) return {tasks,failed:false,limited:false};
  }
  return {tasks,failed:false,limited:true};
}

const tone={
  in_progress:{ badge:"bg-teal-100 text-teal-950", line:"#20c6a3" },
  pending:{ badge:"bg-amber-100 text-amber-950", line:"#ffbf69" },
  completed:{ badge:"bg-blue-100 text-blue-950", line:"#7dd3fc" },
  empty:{ badge:"bg-slate-100 text-slate-700", line:"#94a3b8" },
} as const;
const shortLabels={pending:"Pendientes",in_progress:"En curso",completed:"Terminadas"} as const;
function DeskIllustration({status}:{status:OfficeDesk["status"]}) {
  return <svg className="h-[94px] w-full" viewBox="0 0 160 84" aria-hidden="true" shapeRendering="crispEdges">
    <path d="M15 74h130v4H15z" fill="#172b33" opacity=".14" />
    <path d="M49 59h6v15h-6zm70 0h6v15h-6z" fill="#32444b" />
    <path d="M39 54h96v8H39z" fill="#c59870" /><path d="M39 60h96v3H39z" fill="#875c41" />
    <path d="M73 19h38v27H73zM86 46h12v8H86z" fill="#32444b" />
    <path d="M77 23h30v19H77z" fill="#163c42" />
    <path d="M81 27h18v2H81zm0 5h11v2H81z" fill={tone[status].line} />
    <path d="M95 34h8v3h-8z" fill={tone[status].line} className={status==="in_progress"?"motion-safe:animate-pulse":undefined} />
    <path d="M66 51h15v3H66z" fill="#475569" />
    <path d="M34 39h15v20H34zM39 60h5v12h-5zM33 70h17v4H33z" fill="#334155" />
    <path d="M48 33h15v6h-2v9H49V37h-1z" fill="#dba887" />
    <path d="M46 31h18v5H51v5h-4z" fill="#46352f" />
    <path d="M47 46h15v13H47z" fill="#478379" /><path d="M57 49h12v5H57z" fill="#dba887" />
    <path d="M113 45h10v9h-10z" fill="#f2dcbf"/><path d="M115 42h6v3h-6z" fill="#438c66" />
  </svg>;
}

function Desk({ desk, owner, today }: {desk: OfficeDesk; owner:boolean; today:string}) {
  const url=(state: OfficeTask["status"])=>studioTeamTaskUrl(STUDIO_ADMIN,state,owner&&desk.key!=="self"?desk.key:undefined);
  const states=["pending","in_progress","completed"] as const;
  const visible=desk.tasks.filter(task=>task.status!=="completed").slice(0,3);
  return <article className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
    <div className="bg-[#e9f0e9] bg-[linear-gradient(to_right,rgba(29,75,64,.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(29,75,64,.08)_1px,transparent_1px)] bg-[size:14px_14px]">
      <DeskIllustration status={desk.status}/>
    </div>
    <div className="space-y-2 p-3">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 className="min-w-0 break-all text-sm font-bold">{desk.label}</h2>
        <span className={"rounded-md px-2 py-1 text-xs font-semibold "+tone[desk.status].badge}>{officeStatusLabels[desk.status]}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {states.map(state=><Link key={state} href={url(state)} className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-teal-50">
          {shortLabels[state]} <strong>{desk.counts[state]}</strong>
        </Link>)}
      </div>
      {visible.length?<ul className="divide-y divide-slate-100 text-sm">{visible.map(task=><li key={task.id} className="flex flex-wrap items-baseline justify-between gap-x-2 py-1.5">
        <Link href={url(task.status)} className="min-w-0 break-words font-medium hover:text-teal-800">{task.title}</Link>
        {task.due_on?<span className={"text-xs "+(task.due_on<today?"font-semibold text-red-700":"text-slate-600")}>{task.due_on<today?"Vencida · ":""}{dateLabel(task.due_on)}</span>:null}
      </li>)}</ul>:<p className="text-sm text-slate-600">No hay tareas abiertas.</p>}
    </div>
  </article>;
}

export default async function StudioVisualOffice() {
  const {role,supabase,userId,permissionError}=await studioSession();
  if (permissionError) return <main className="mx-auto max-w-2xl p-5"><p role="alert">No se pudo verificar tu acceso. Volvé a intentar.</p></main>;
  if (role==="none") notFound();
  const owner=role==="owner";
  const [result, roster, auth]=await Promise.all([
    readOfficeTasks(supabase,userId,owner),
    owner ? supabase.from("aym_studio_access").select("email").order("email") : null,
    supabase.auth.getClaims(),
  ]);
  const email=auth.data?.claims?.email;
  const desks=officeDesks(result.tasks,roster?.data?.map(x=>x.email)??[],userId,typeof email==="string"?email:"",owner);
  const today=studioToday();
  return <main className="mx-auto max-w-6xl space-y-4 px-3 py-4 text-slate-900 sm:px-6">
    <header className="rounded-xl bg-[#183831] px-4 py-4 text-white">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><Link href={STUDIO_ADMIN} className="inline-flex items-center gap-1 text-sm font-semibold text-teal-100"><ArrowLeft size={14} aria-hidden="true"/> Inicio de A&amp;M</Link>
          <h1 className="mt-1 text-xl font-bold sm:text-2xl">Oficina visual</h1>
          <p className="mt-1 text-sm text-teal-50">{owner ? "Los escritorios muestran el estado de las tareas del equipo." : "Este escritorio muestra solo tus propias tareas."}</p></div>
      </div>
    </header>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-slate-600">Los estados vienen de LiaGo; no indican quién está conectado.</p>
      <div className="flex flex-wrap items-center gap-2"><OfficeRefresh/><Link className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold" href={STUDIO_ADMIN+"/equipo"}>Ir a tareas <ArrowRight size={14} aria-hidden="true"/></Link></div>
    </div>
    {result.failed?<p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">No se pudieron cargar las tareas de la oficina. Probá Actualizar.</p>:<>
      {roster?.error?<p role="status" className="text-sm text-slate-600">No se pudo consultar la lista completa de integrantes.</p>:null}
      {result.limited?<p role="status" className="inline-flex items-center gap-1 text-sm text-slate-600"><Search size={14} aria-hidden="true"/>Se muestran hasta 5.000 tareas. El resto se consulta en Tareas.</p>:null}
      <section aria-label="Escritorios" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {desks.map(d=><Desk key={d.key} desk={d} owner={owner} today={today}/>)}
      </section>
    </>}
  </main>;
}
