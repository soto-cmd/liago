"use server";

import { redirect } from "next/navigation";
import { studioSession } from "../access";

const PATH = "/estudio-fotografico/admin/equipo";
const states = ["pending", "in_progress", "completed"];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function finish(message: string): never {
  redirect(`${PATH}?mensaje=${encodeURIComponent(message)}`);
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function createStudioTask(form: FormData) {
  const { role, supabase } = await studioSession();
  if (role !== "owner") finish("No tenés permiso para asignar tareas.");
  const title = String(form.get("title") ?? "").trim();
  const notes = String(form.get("notes") ?? "").trim();
  const dueOn = String(form.get("due_on") ?? "");
  const assigneeEmail = String(form.get("assignee_email") ?? "").trim().toLowerCase();
  if (!title || title.length > 160 || notes.length > 2000 || !assigneeEmail || (dueOn && !validDate(dueOn))) {
    finish("Revisá el título, el integrante y la fecha.");
  }
  const { error } = await supabase.from("aym_studio_tasks").insert({
    title, notes, due_on: dueOn || null, assignee_email: assigneeEmail,
  });
  if (error) finish(error.code === "23514"
    ? "El integrante debe estar autorizado y tener su correo confirmado."
    : "No se pudo guardar la tarea.");
  finish("Tarea asignada.");
}

export async function changeStudioTask(form: FormData) {
  const { role, supabase } = await studioSession();
  if (role === "none") finish("No tenés acceso a esta tarea.");
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  if (!uuid.test(id) || !states.includes(status)) finish("No se pudo guardar el estado.");
  const { data, error } = await supabase.from("aym_studio_tasks")
    .update({ status }).eq("id", id).select("id").maybeSingle();
  if (error || !data) finish("No se pudo guardar el estado.");
  finish("Estado guardado.");
}

export async function readStudioTaskAlert(form: FormData) {
  const { role, supabase } = await studioSession();
  if (role === "none") finish("No tenés acceso a esta alerta.");
  const id = String(form.get("id") ?? "");
  if (!uuid.test(id)) finish("No se pudo marcar la alerta.");
  const { data, error } = await supabase.from("aym_studio_tasks")
    .update({ alert_read_at: new Date().toISOString() }).eq("id", id).select("id").maybeSingle();
  if (error || !data) finish("No se pudo marcar la alerta.");
  finish("Alerta marcada como leída.");
}
