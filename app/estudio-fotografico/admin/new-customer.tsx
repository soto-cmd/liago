"use client";

import { useActionState, useEffect, useState } from "react";
import { createStudioCustomer } from "./actions";
const empty = { name: "", customer_code: "", tax_id: "", phone: "", email: "", customer_type: "PERSON" };
const field = "w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm";

export function NewStudioCustomer() {
  const [values, setValues] = useState(empty);
  const [state, action, pending] = useActionState(createStudioCustomer, { ok: false, message: "" });
  useEffect(() => { if (state.ok) setValues(empty); }, [state]);
  return <section id="nuevo-cliente" className="scroll-mt-4 rounded-xl border border-slate-200 bg-white p-4">
    <h2 className="font-bold">Agregar cliente</h2>
    <form action={action} className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      <label className="text-sm">Tipo<select name="customer_type" value={values.customer_type} className={field} onChange={e => setValues(v => ({...v, customer_type: e.target.value}))}><option value="PERSON">Persona</option><option value="COMPANY">Empresa</option></select></label>
      {([
        ["name","Nombre o razón social",160,"text"], ["tax_id","Documento o RUC",40,"text"],
        ["customer_code","Código de cliente",40,"text"], ["phone","Teléfono",40,"tel"], ["email","Correo",254,"email"],
      ] as const).map(([key, label, limit, type]) => <label key={key} className="text-sm">{label}
        <input name={key} className={field} type={type} required={key === "name"} maxLength={limit} value={values[key]}
          onChange={e => setValues(v => ({ ...v, [key]: e.target.value }))} />
      </label>)}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-3">
        <button disabled={pending} type="submit" className="rounded-lg bg-teal-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Guardando…" : "Guardar cliente"}</button>
        {state.message ? <p role={state.ok ? "status" : "alert"} className={"text-sm " + (state.ok ? "text-teal-800" : "text-red-800")}>{state.message}</p> : null}
      </div>
    </form>
  </section>;
}
