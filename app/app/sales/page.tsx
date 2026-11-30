import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";
import { NewSaleForm } from "@/components/sales/new-sale-form";
import { ActiveOrganizationSwitcher } from "@/components/organizations/active-organization-switcher";
import { QuotationToReceiptPicker } from "@/components/quotations/quotation-to-receipt-picker";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";

const errorMessages: Record<string, string> = {
  customer_required: "Seleccioná un cliente para generar la venta y el recibo.",
  cash_payment: "La venta al contado debe quedar pagada en su totalidad.",
  partial_payment: "El pago parcial debe ser mayor a cero y menor al total de la venta.",
  credit_payment: "Una venta a crédito no debe registrar un pago inicial.",
  credit_limit: "El cliente superó su límite de crédito.",
  branch: "No se pudo identificar la configuración operativa de la empresa.",
  items: "Agregá al menos un producto o servicio con una cantidad válida.",
  not_allowed: "No tenés permisos para realizar esta acción.",
  not_found: "No se encontró la venta.",
  cancel_first: "Primero debés anular la venta antes de eliminarla definitivamente.",
  confirmation_required: "Para eliminar definitivamente debés escribir ELIMINAR.",
  save: "No se pudo guardar la venta. Revisá los datos e intentá nuevamente.",
};

export default async function SalesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { supabase, organizationId, userId, organization } = await requireActiveOrganization();
  const params = await searchParams;

  const [{ data: products }, { data: customers }, { data: branches }, { data: sales }, { data: memberships }, { data: openQuotations }] = await Promise.all([
    supabase.from("products").select("id,code,name,sale_price,tax_rate,unit").eq("organization_id", organizationId).eq("status", "ACTIVE").is("deleted_at", null).order("name"),
    supabase.from("customers").select("id,name,customer_code").eq("organization_id", organizationId).eq("status", "ACTIVE").is("deleted_at", null).order("name"),
    supabase.from("branches").select("id,name").eq("organization_id", organizationId).eq("status", "ACTIVE").is("deleted_at", null).order("is_main", { ascending: false }),
    supabase.from("sales").select("id,sale_number,sale_type,status,payment_status,sold_at,total,amount_paid,balance_due,customers(name)").eq("organization_id", organizationId).order("sold_at", { ascending: false }).limit(50),
    supabase.from("organization_members").select("organization_id,organizations(name)").eq("user_id",userId).eq("status","ACTIVE").is("deleted_at",null),
    supabase.from("quotations").select("id,number,status,total,event_name,customers(name)").eq("organization_id",organizationId).in("status",["DRAFT","SENT","ACCEPTED"]).is("sale_id",null).order("issued_at",{ascending:false}).limit(30),
  ]);

  const organizationOptions=(memberships||[]).map(m=>({
    id:m.organization_id,
    name:(m.organizations as unknown as {name:string}|null)?.name||"Empresa"
  }));
  const saleIds = (sales ?? []).map((sale) => sale.id);
  const { data: documentTracking } = saleIds.length
    ? await supabase.from("sale_document_tracking")
        .select("sale_id,document_status,email_status,email_sent_at")
        .eq("organization_id", organizationId).in("sale_id", saleIds)
    : { data: [] as Array<{sale_id:string;document_status:string;email_status:string;email_sent_at:string|null}> };
  const trackingBySale = new Map((documentTracking ?? []).map((row) => [row.sale_id, row]));
  const recordedReceipts = (documentTracking ?? []).filter((row) => row.document_status !== "PENDING").length;
  const sentEmails = (documentTracking ?? []).filter((row) => row.email_status === "SENT").length;

  const errorKey = typeof params.error === "string" ? params.error : "";
  const errorMessage = errorKey ? (errorMessages[errorKey] || errorMessages.save) : null;

  return <div className="p-4 md:p-8">
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div><p className="text-sm text-neutral-500">Operación comercial</p><h1 className="text-2xl font-semibold">Ventas</h1><p className="mt-1 text-sm text-neutral-600">Contado, pago parcial o crédito; el saldo genera deuda y cuenta corriente automáticamente.</p></div>
      <Link href="/app/sales/export" className="liago-btn-secondary w-fit"><FileSpreadsheet className="h-4 w-4" /> Exportar Excel</Link>
    </div>
    <div className="mb-4 max-w-xl">
      <ActiveOrganizationSwitcher activeId={organizationId} organizations={organizationOptions} destination="sales"/>
    </div>
    {params.created ? <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">Venta confirmada correctamente.</div> : null}
    {params.deleted ? <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">Venta eliminada definitivamente.</div> : null}
    {errorMessage ? <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorMessage}</div> : null}
    <section className="mb-4 space-y-2">
      <QuotationToReceiptPicker quotations={(openQuotations||[]).map(q=>({
        id:q.id,
        number:Number(q.number),
        status:q.status,
        total:Number(q.total),
        eventName:q.event_name,
        customerName:(q.customers as unknown as {name:string}|null)?.name||"Cliente no disponible"
      }))} currency={organization.currency||"PYG"}/>
      <p className="text-xs text-slate-500">Si no existe una cotización previa, usá el formulario de nueva venta que aparece debajo.</p>
    </section>
    <details open={params.new==="1"} className="mb-6 rounded-xl border bg-white p-4 shadow-sm"><summary className="cursor-pointer list-none font-medium">Nueva venta sin cotización previa</summary><div className="mt-5"><NewSaleForm products={(products ?? []) as any} customers={(customers ?? []) as any} branches={(branches ?? []) as any} /></div></details>
    <p className="mb-3 text-sm text-slate-600">En las últimas {sales?.length ?? 0} ventas: <strong>{recordedReceipts}</strong> documentos registrados y <strong>{sentEmails}</strong> correos enviados. Estos estados son independientes del cobro.</p>
    <div className="overflow-hidden rounded-xl border bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-neutral-50 text-neutral-600"><tr><th className="px-4 py-3">N°</th><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Cliente</th><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Cobrado</th><th className="px-4 py-3">Saldo</th><th className="px-4 py-3">Pago</th><th className="px-4 py-3">Documento</th><th className="px-4 py-3">Correo</th><th className="px-4 py-3"></th></tr></thead><tbody className="divide-y">{sales?.length ? sales.map((sale) => { const customer = sale.customers as unknown as { name:string } | null; const tracking = trackingBySale.get(sale.id); return <tr key={sale.id} className="hover:bg-neutral-50"><td className="px-4 py-3 font-mono">{sale.sale_number}</td><td className="px-4 py-3">{new Date(sale.sold_at).toLocaleString("es-PY")}</td><td className="px-4 py-3">{customer?.name || "Consumidor final"}</td><td className="px-4 py-3">{sale.sale_type === "CASH" ? "Contado" : sale.sale_type === "PARTIAL" ? "Pago parcial" : "Crédito"}</td><td className="px-4 py-3 font-medium">Gs. {Number(sale.total).toLocaleString("es-PY")}</td><td className="px-4 py-3">Gs. {Number(sale.amount_paid).toLocaleString("es-PY")}</td><td className="px-4 py-3">Gs. {Number(sale.balance_due).toLocaleString("es-PY")}</td><td className="px-4 py-3"><span className={sale.status === "CANCELED" ? "text-red-700" : ""}>{sale.status === "CANCELED" ? "ANULADA" : sale.payment_status === "PAID" ? "PAGADA" : sale.payment_status === "PARTIAL" ? "PARCIAL" : "PENDIENTE"}</span></td><td className="px-4 py-3 text-xs font-semibold">{tracking?.document_status === "EXTERNAL_INVOICE" ? "Factura externa" : tracking?.document_status === "RECEIPT" ? "Comprobante" : tracking?.document_status === "PROFORMA" ? "Proforma" : "Pendiente"}</td><td className="px-4 py-3 text-xs font-semibold">{tracking?.email_status === "SENT" ? <span className="text-emerald-700">Enviado</span> : tracking?.email_status === "PREPARED" ? "Preparado" : "Pendiente"}</td><td className="px-4 py-3 text-right"><Link href={`/app/sales/${sale.id}`} className="font-medium underline underline-offset-4">Ver</Link></td></tr>; }) : <tr><td colSpan={11} className="px-4 py-10 text-center text-neutral-500">Todavía no hay ventas.</td></tr>}</tbody></table></div></div>
  </div>;
}
