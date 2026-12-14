"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { setActiveOrganizationAction } from "@/app/app/organizations/actions";
import { AYM_STUDIO_ORGANIZATION_ID } from "@/lib/organizations/aym-studio";
import { studioOfficeDestination } from "@/components/aym-studio/office-destinations";
import { studioSession } from "./access";
import { STUDIO_ADMIN, STUDIO_MANAGEMENT, studioMonth, validWallTime } from "@/components/aym-studio/calendar-time";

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

function finishAccess(result: string): never {
  revalidatePath(STUDIO_MANAGEMENT);
  redirect(STUDIO_MANAGEMENT + "?resultado=" + result);
}

export async function grantStudioAccess(form: FormData) {
  const { supabase, role } = await studioSession();
  if (role !== "owner") finishAccess("sin-acceso");
  const email = text(form, "email").toLowerCase();
  if (email.length > 254 || !emailPattern.test(email)) finishAccess("correo-invalido");
  const { error } = await supabase.from("aym_studio_access").insert({ email });
  if (error && error.code !== "23505") finishAccess("error");
  finishAccess("acceso-agregado");
}

export async function revokeStudioAccess(form: FormData) {
  const { supabase, role } = await studioSession();
  if (role !== "owner") finishAccess("sin-acceso");
  const email = text(form, "email").toLowerCase();
  if (email.length > 254 || !emailPattern.test(email)) finishAccess("correo-invalido");
  const { error } = await supabase.from("aym_studio_access").delete().eq("email", email);
  if (error) finishAccess("error");
  finishAccess("acceso-quitado");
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

export async function createStudioCustomer(_previous: {message: string; ok: boolean}, form: FormData) {
  const { supabase, role } = await studioSession();
  const fail = (message: string) => ({ ok: false, message });
  if (role !== "owner") return fail("No tenés permiso para agregar clientes.");
  const name = text(form, "name").replace(/\s+/g, " "), customer_type = text(form, "customer_type");
  const tax_id = text(form, "tax_id") || null, customer_code = text(form, "customer_code") || null;
  const email = text(form, "email").toLowerCase() || null, phone = text(form, "phone") || null;
  if (!name || name.length > 160 || !["PERSON", "COMPANY"].includes(customer_type) || (tax_id?.length ?? 0) > 40 ||
      (customer_code?.length ?? 0) > 40 || (phone?.length ?? 0) > 40 || (email && (email.length > 254 || !emailPattern.test(email)))) {
    return fail("Revisá el nombre y los datos de contacto.");
  }
  if (tax_id && !/[a-z0-9]/i.test(tax_id)) return fail("Ingresá un documento o RUC válido.");
  const { error } = await supabase.from("customers").insert({
    organization_id: AYM_STUDIO_ORGANIZATION_ID, name, customer_type, tax_id, customer_code, email, phone,
  });
  if (error?.code === "23505") {
    if (error.message.includes("aym_customer_duplicate_document")) return fail("Ya existe un cliente de A&M con ese documento o RUC.");
    if (error.message.includes("aym_customer_duplicate_name")) return fail("Ya existe un cliente con ese nombre. Si son personas distintas, verificá sus documentos.");
    return fail("Ya existe un cliente de A&M con ese código.");
  }
  if (error) return fail("No se pudo guardar. Tus datos siguen en el formulario.");
  revalidatePath(STUDIO_ADMIN);
  return { ok: true, message: "Cliente agregado a la base de LiaGo." };
}
