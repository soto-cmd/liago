import Link from "next/link";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";
import { updateCompanyProfile } from "./actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { supabase, organizationId, role } = await requireActiveOrganization();
  const params = await searchParams;
  const back = typeof params.back === "string" && /^\/app\/(quotations|payments|sales)\/[0-9a-f-]{36}$/i.test(params.back) ? params.back : "";
  const { data: company, error } = await supabase.from("organizations")
    .select("id,name,legal_name,tax_id,phone,whatsapp,email,address,city,logo_url")
    .eq("id", organizationId).is("deleted_at", null).maybeSingle();
  const canEdit = ["OWNER", "ADMIN"].includes(role);
  const fields = [
    ["name", "Nombre comercial"], ["legal_name", "Razón social"], ["tax_id", "RUC / Documento"],
    ["phone", "Teléfono"], ["whatsapp", "WhatsApp"], ["email", "Correo electrónico"],
    ["address", "Dirección"], ["city", "Ciudad"],
  ] as const;

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-8">
      {back ? <Link href={back} className="liago-btn-secondary">Volver al documento</Link> : null}
      <h1 className="text-2xl font-bold">Datos de la empresa</h1>
      <p className="text-sm text-slate-600">Estos datos se utilizan en los recibos, cotizaciones y comprobantes de la empresa activa.</p>
      {params.updated ? <p role="status" className="rounded-lg bg-emerald-50 p-3 text-emerald-800">Datos actualizados.</p> : null}
      {params.error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
          {params.error === "logo" ? "Ingresá una dirección HTTPS válida para el logo o una ruta de imagen del sistema." : "No se pudieron guardar los datos. Revisá los campos y permisos."}
        </p>
      ) : null}
      {error || !company ? <p>No se pudieron consultar los datos de la empresa.</p> : (
        <form action={updateCompanyProfile} className="liago-card grid gap-4 p-5 sm:grid-cols-2">
          <input type="hidden" name="organization_id" value={organizationId} />
          <input type="hidden" name="back" value={back} />
          {fields.map(([key, label]) => (
            <label key={key} className={key === "name" || key === "address" ? "sm:col-span-2" : ""}>
              <span className="mb-1 block text-sm font-semibold">{label}</span>
              <input className="liago-input" name={key}
                type={key === "email" ? "email" : key === "phone" || key === "whatsapp" ? "tel" : "text"}
                defaultValue={company[key] || ""} required={key === "name"}
                maxLength={key === "name" ? 150 : 255} disabled={!canEdit} />
            </label>
          ))}
          <label className="sm:col-span-2">
            <span className="mb-1 block text-sm font-semibold">Logotipo (URL de imagen)</span>
            <input className="liago-input" name="logo_url" type="text" defaultValue={company.logo_url || ""}
              maxLength={2048} placeholder="https://…/logo.png" disabled={!canEdit} />
            <span className="mt-1 block text-xs text-slate-500">Usá una imagen HTTPS pública que permita exportaciones o una imagen del sistema. Si queda vacío, se usa el logo predeterminado cuando exista.</span>
          </label>
          <p className="text-xs text-slate-500 sm:col-span-2">Los cambios se reflejan también al volver a exportar documentos anteriores. No modifican importes ni numeraciones.</p>
          {canEdit ? <button className="liago-btn-primary sm:col-span-2">Guardar datos de la empresa</button> : <p className="text-sm text-slate-500">Solo propietarios y administradores pueden editar estos datos.</p>}
        </form>
      )}
    </div>
  );
}
