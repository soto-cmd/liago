"use client";
import { useState, useSyncExternalStore } from "react";
import { ExternalLink } from "lucide-react";
import { googleViews, type GoogleSource, type GoogleView } from "@/components/aym-studio/google-calendar";

type Urls = Partial<Record<GoogleSource, Record<GoogleView,string>>>;
const sources = { ambos:"Ambos", eventos:"Eventos", adrian:"Adrián" } as const;
const scopeLabel = {ambos:"Eventos y Adrián",eventos:"Eventos",adrian:"Adrián"} as const;
const query = "(max-width: 639px)";
const watch = (listener: ()=>void) => {
  const match = window.matchMedia(query);
  match.addEventListener("change",listener);
  return () => match.removeEventListener("change",listener);
};
const screen = () => window.matchMedia(query).matches;
const serverScreen = () => null;
const button = "rounded-md px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-white focus-visible:outline-2 focus-visible:outline-teal-800 aria-pressed:bg-white aria-pressed:text-teal-900 aria-pressed:shadow-sm";

export function GoogleStudioCalendar({ urls }: { urls: Urls }) {
  const compact = useSyncExternalStore(watch, screen, serverScreen);
  const [selectedMode, setMode] = useState<GoogleView|null>(null);
  const [source, setSource] = useState<GoogleSource>(urls.ambos ? "ambos" : urls.eventos ? "eventos" : "adrian");
  const mode = selectedMode ?? (compact ? "AGENDA" : "MONTH");
  const url = urls[source]?.[mode];

  return <>
    <div className="flex flex-wrap items-center gap-2 px-3 py-2">
      <div role="group" aria-label="Calendarios mostrados" className="flex flex-wrap gap-0.5 rounded-lg bg-slate-100 p-0.5">
        {Object.entries(sources).filter(([key])=>Boolean(urls[key as GoogleSource])).map(([key,label])=><button key={key} type="button" className={button} aria-pressed={key===source} onClick={()=>setSource(key as GoogleSource)}>{label}</button>)}
      </div>
      <div role="group" aria-label="Vista de calendario" className="flex flex-wrap gap-0.5 rounded-lg bg-slate-100 p-0.5">
        {Object.entries(googleViews).map(([key,label])=><button key={key} type="button" className={button} aria-pressed={key===mode} onClick={()=>setMode(key as GoogleView)}>{label}</button>)}
      </div>
      {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-sm font-semibold text-teal-800 hover:bg-teal-50 sm:ml-auto">Abrir en Google <ExternalLink size={14} aria-hidden="true" /></a> : null}
    </div>
    {url && compact!==null ? <iframe src={url} title={"Google Calendar: " + scopeLabel[source] + ", " + googleViews[mode]}
      referrerPolicy="no-referrer" className="block h-[clamp(31rem,72dvh,52rem)] w-full rounded-b-xl border-t border-slate-200" />
      : <div role="status" className="h-32 border-t border-slate-200 px-3 py-5 text-sm text-slate-600">Cargando calendario…</div>}
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-200 px-3 py-2 text-xs text-slate-600">
      {urls.eventos && source!=="adrian" ? <span><i className="mr-1 inline-block size-2 rounded-full bg-[#0b8043]" aria-hidden="true"/>Eventos</span> : null}
      {urls.adrian && source!=="eventos" ? <span><i className="mr-1 inline-block size-2 rounded-full bg-[#1a73e8]" aria-hidden="true"/>Adrián</span> : null}
      <span>Hora de Paraguay</span>
      <details className="min-w-0 sm:ml-auto"><summary className="cursor-pointer">¿No se ve?</summary><p className="mt-1">Usá «Abrir en Google» con la cuenta que tiene acceso a los calendarios.</p></details>
    </div>
  </>;
}
