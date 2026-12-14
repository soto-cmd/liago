"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { STUDIO_ADMIN, studioToday } from "./calendar-time";

export type WelcomeTask = { id: string; title: string; due_on: string | null };
const welcomeMs = 5000;
const tasksMs = 6000;

export function StudioWelcome({ userId, tasks }: { userId: string; tasks: WelcomeTask[] }) {
  const [phase, setPhase] = useState<"saludo" | "tareas" | null>(null);
  const [greeting, setGreeting] = useState("Hola");
  const started = useRef<number | null>(null);
  const stopped = useRef(false);
  const closeButton = useRef<HTMLButtonElement | null>(null);
  const taskLink = useRef<HTMLAnchorElement | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const day = studioToday();
    const key = "liago-aym-welcome:" + userId;
    if (started.current === null) {
      try {
        if (localStorage.getItem(key) === day) return;
        localStorage.setItem(key, day);
      } catch { /* Storage can be unavailable in the browser. */ }
      started.current = Date.now();
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    if (stopped.current) return;
    const elapsed = Date.now() - started.current;
    if (elapsed >= welcomeMs + tasksMs) return;
    const h = Number(new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Asuncion", hour: "2-digit", hourCycle: "h23",
    }).format(new Date()));
    setGreeting(h < 12 ? "Buen día" : h < 19 ? "Buenas tardes" : "Buenas noches");
    setPhase(elapsed < welcomeMs ? "saludo" : "tareas");
    const showTasks = window.setTimeout(() => { if (!stopped.current) setPhase("tareas"); }, Math.max(0, welcomeMs - elapsed));
    const finish = window.setTimeout(() => {
      stopped.current = true;
      setPhase(null);
      previousFocus.current?.focus();
    }, welcomeMs + tasksMs - elapsed);
    return () => { window.clearTimeout(showTasks); window.clearTimeout(finish); };
  }, [userId]);

  useEffect(() => {
    if (phase) closeButton.current?.focus();
  }, [phase]);

  function close() {
    stopped.current = true;
    setPhase(null);
    previousFocus.current?.focus();
  }

  if (!phase) return null;
  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4">
    <section role="dialog" aria-modal="true" aria-labelledby="aym-saludo-titulo" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
        if (event.key === "Tab") {
          event.preventDefault();
          if (phase === "tareas" && document.activeElement !== taskLink.current) taskLink.current?.focus();
          else closeButton.current?.focus();
        }
      }}>
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-sm font-semibold text-teal-800">A&amp;M Producciones</p>
          <h2 id="aym-saludo-titulo" className="mt-1 text-xl font-bold text-slate-950">{phase === "saludo" ? greeting : "Mis tareas pendientes"}</h2></div>
        <button ref={closeButton} type="button" className="rounded border border-slate-300 px-2 py-1 text-sm text-slate-700" onClick={close}>Saltar</button>
      </div>
      {phase === "saludo" ? <p className="mt-3 text-sm text-slate-700">Bienvenido al espacio privado del estudio.</p> : <>
        {tasks.length ? <ul className="my-3 space-y-1 text-sm text-slate-800">{tasks.slice(0,3).map((task) => <li key={task.id} className="rounded bg-teal-50 p-2 break-words"><strong>{task.title}</strong>{task.due_on ? <span className="ml-2 text-slate-600">{task.due_on.split("-").reverse().join("/")}</span> : null}</li>)}</ul> : <p className="my-3 text-sm text-slate-700">No tenés tareas pendientes.</p>}
        <Link ref={taskLink} href={STUDIO_ADMIN + "/equipo"} className="text-sm font-semibold text-teal-800" onClick={close}>Ver mis tareas y alertas</Link>
      </>}
    </section>
  </div>;
}
