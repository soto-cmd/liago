"use server";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function updateCompanyProfile(formData: FormData) {
  const { supabase, organizationId, role } = await requireActiveOrganization();
  const backValue = String(formData.get("back") || "");
  const back = /^\/app\/(quotations|payments|sales)\/[0-9a-f-]{36}$/i.test(backValue) ? backValue : "";
  const errorPath = (error: string) => "/app/settings?error=" + error + (back ? "&back=" + encodeURIComponent(back) : "");
  if (!["OWNER", "ADMIN"].includes(role)) redirect(errorPath("permission"));
  if (String(formData.get("organization_id") || "") !== organizationId) redirect(errorPath("company"));

  const name = String(formData.get("name") || "").trim();
  const readText = (key: string) => String(formData.get(key) || "").trim() || null;
  const values = {
    legal_name: readText("legal_name"),
    tax_id: readText("tax_id"),
    phone: readText("phone"),
    whatsapp: readText("whatsapp"),
    email: readText("email"),
    address: readText("address"),
    city: readText("city"),
  };
  if (name.length < 2 || name.length > 150 || Object.values(values).some(value => (value?.length || 0) > 255)) redirect(errorPath("fields"));
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) redirect(errorPath("email"));

  const logo = readText("logo_url");
  if (formData.has("logo_url") && logo) {
    let valid = /^\/(?!\/)[a-z0-9/_-]+\.(?:svg|png|jpe?g|webp|gif)$/i.test(logo);
    if (!valid) {
      try {
        const url = new URL(logo);
        valid = url.protocol === "https:" && !url.username && !url.password;
      } catch { /* Invalid URL. */ }
    }
    if (!valid || logo.length > 2048) redirect(errorPath("logo"));
  }

  const { data, error } = await supabase.from("organizations")
    .update({ name, ...values, ...(formData.has("logo_url") ? { logo_url: logo } : {}) })
    .eq("id", organizationId).is("deleted_at", null).select("id").maybeSingle();
  if (error || !data) redirect(errorPath("save"));
  revalidatePath("/app", "layout");
  if (back) redirect(back + "?company_updated=1");
  redirect("/app/settings?updated=1");
}
