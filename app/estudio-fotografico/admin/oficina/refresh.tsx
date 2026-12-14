"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export function OfficeRefresh() {
  const router=useRouter(), [pending,start]=useTransition();
  return <button type="button" onClick={()=>start(()=>router.refresh())} disabled={pending}
    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 disabled:opacity-60">
    <RefreshCw size={14} aria-hidden="true" className={pending?"motion-safe:animate-spin":""} />
    {pending?"Actualizando…":"Actualizar"}
  </button>;
}
