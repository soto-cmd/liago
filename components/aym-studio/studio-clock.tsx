"use client";
import {useEffect,useState} from "react";

const format = new Intl.DateTimeFormat("es-PY", {
  timeZone:"America/Asuncion", weekday:"long", day:"numeric", month:"long", year:"numeric",
  hour:"2-digit", minute:"2-digit", hourCycle:"h23",
});

export function StudioClock(){
  const [now,setNow]=useState<Date|null>(null);
  useEffect(()=>{
    const tick=()=>setNow(new Date());
    tick();
    const id=setInterval(tick,15000);
    window.addEventListener("focus",tick);
    return ()=>{clearInterval(id);window.removeEventListener("focus",tick);};
  },[]);
  return <time dateTime={now?.toISOString()} title="Hora de Paraguay">{now?format.format(now):"Hora de Paraguay"}</time>;
}
