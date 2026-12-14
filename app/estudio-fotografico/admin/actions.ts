"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { setActiveOrganizationAction } from "@/app/app/organizations/actions";
import { AYM_STUDIO_ORGANIZATION_ID } from "@/lib/organizations/aym-studio";
import { studioOfficeDestination } from "@/components/aym-studio/office-destinations";
import { studioSession } from "./access";
import { STUDIO_ADMIN, studioMonth, validWallTime } from "@/components/aym-studio/calendar-time";

const text = (form: FormData, key: string) => {
  const v = form.get(key); return typeof v === "string" ? v.trim() : "";
};
function finish(form: FormData, result: string): never {
  revalidatePath(STUDIO_ADMIN);
  redirect(STUDIO_ADMIN + "?vista=interna&mes=" + studioMonth(text(form, "mes")).key + "&resultado=" + result);
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function saveStudioEvent(form: FormData) {
  const { supabase, role } = await studioSession();
  if (role !== "owner") finish(form, "sin-acceso");
  const id = text(form, "id"), title = text(form, "title"), start = text(form, "starts_at"), end = text(form, "ends_at");
  const location = text(form, "location"), notes = text(form, "notes");
  const status = text(form, "status") || "scheduled";
  if ((id && !uuid.test(id)) || !title || title.length > 160 || !validWallTime(start) ||
      (end && (!validWallTime(end) || end <= start)) || location.length > 180 || notes.length > 2000 ||
      (status !== "scheduled" && status !== "canceled")) finish(form, "evento-invalido");
  const fields = { title, starts_at: start, ends_at: end || null, location, notes, status };
  const query = supabase.from("aym_studio_events");
  const { data, error } = id
    ? await query.update(fields).eq("id", id).select("id").maybeSingle()
    : await query.insert(fields).select("id").single();
  if (error || !data) finish(form, "error");
  finish(form, "evento-guardado");
}

export async function grantStudioAccess(form: FormData) {
  const { supabase, role } = await studioSession();
  if (role !== "owner") finish(form, "sin-acceso");
  const email = text(form, "email").toLowerCase();
  if (email.length > 254 || !emailPattern.test(email)) finish(form, "correo-invalido");
  const { error } = await supabase.from("aym_studio_access").insert({ email });
  if (error && error.code !== "23505") finish(form, "error");
  finish(form, "acceso-agregado");
}

export async function revokeStudioAccess(form: FormData) {
  const { supabase, role } = await studioSession();
  if (role !== "owner") finish(form, "sin-acceso");
  const email = text(form, "email").toLowerCase();
  if (email.length > 254 || !emailPattern.test(email)) finish(form, "correo-invalido");
  const { error } = await supabase.from("aym_studio_access").delete().eq("email", email);
  if (error) finish(form, "error");
  finish(form, "acceso-quitado");
}

export async function openStudioOffice(form: FormData) {
  const { role } = await studioSession();
  if (role !== "owner") finish(form, "sin-acceso");
  const returnTo = studioOfficeDestination(form.get("destino"));
  if (!returnTo) finish(form, "error");
  const target = new FormData();
  target.set("organizationId", AYM_STUDIO_ORGANIZATION_ID);
  target.set("returnTo", returnTo);
  await setActiveOrganizationAction(target);
}
