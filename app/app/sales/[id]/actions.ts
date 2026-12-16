"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";

export async function updateSaleDateAction(formData: FormData) {
  const { supabase, organizationId, role } = await requireActiveOrganization();
  if (!["OWNER", "ADMIN", "MANAGER"].includes(role)) redirect("/app/sales?error=not_allowed");

  const saleId = String(formData.get("sale_id") || "");
  const saleDate = String(formData.get("sale_date") || "");
  if (!saleId || !/^\d{4}-\d{2}-\d{2}$/.test(saleDate)) redirect(`/app/sales/${saleId}?error=invalid_date`);

  const soldAt = `${saleDate}T12:00:00-03:00`;
  const { error } = await supabase
    .from("sales")
    .update({ sold_at: soldAt })
    .eq("id", saleId)
    .eq("organization_id", organizationId);

  if (error) redirect(`/app/sales/${saleId}?error=${encodeURIComponent(error.message.slice(0,100))}`);
  revalidatePath(`/app/sales/${saleId}`);
  revalidatePath("/app/sales");
  revalidatePath("/app/reports");
  revalidatePath("/app");
  redirect(`/app/sales/${saleId}?date_updated=1`);
}

export async function cancelSaleAction(formData: FormData) {
  const { supabase, role } = await requireActiveOrganization();
  if (!["OWNER", "ADMIN", "MANAGER"].includes(role)) redirect("/app/sales?error=not_allowed");

  const saleId = String(formData.get("sale_id") || "");
  const reason = String(formData.get("reason") || "").trim() || null;
  if (!saleId) redirect("/app/sales?error=required");

  const { error } = await supabase.rpc("cancel_sale", {
    p_sale_id: saleId,
    p_reason: reason,
  });

  if (error) redirect(`/app/sales/${saleId}?error=${encodeURIComponent(error.message.slice(0,100))}`);
  revalidatePath(`/app/sales/${saleId}`);
  revalidatePath("/app/sales");
  revalidatePath("/app/debts");
  revalidatePath("/app/payments");
  revalidatePath("/app/inventory");
  revalidatePath("/app/cash");
  revalidatePath("/app");
  redirect(`/app/sales/${saleId}?canceled=1`);
}

export async function deleteSaleAction(formData: FormData) {
  const { supabase, organizationId, role } = await requireActiveOrganization();
  if (!["OWNER", "ADMIN"].includes(role)) redirect("/app/sales?error=not_allowed");

  const saleId = String(formData.get("sale_id") || "");
  const confirmation = String(formData.get("confirmation") || "").trim().toUpperCase();
  if (!saleId || confirmation !== "ELIMINAR") redirect(`/app/sales/${saleId}?error=confirmation_required`);

  const { data: sale, error: saleError } = await supabase
    .from("sales")
    .select("id,sale_number,status")
    .eq("id", saleId)
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (saleError || !sale) redirect("/app/sales?error=not_found");
  if (sale.status !== "CANCELED") redirect(`/app/sales/${saleId}?error=cancel_first`);

  const { data: debts } = await supabase
    .from("debts")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("sale_id", saleId);

  const { data: payments } = await supabase
    .from("payments")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("reference", String(sale.sale_number))
    .eq("notes", "Cobro de venta");

  const debtIds = (debts ?? []).map((row) => row.id);
  const paymentIds = (payments ?? []).map((row) => row.id);

  if (debtIds.length) {
    const { error } = await supabase.from("payment_allocations").delete().in("debt_id", debtIds).eq("organization_id", organizationId);
    if (error) redirect(`/app/sales/${saleId}?error=${encodeURIComponent(error.message.slice(0,100))}`);
  }
  if (paymentIds.length) {
    const { error: allocError } = await supabase.from("payment_allocations").delete().in("payment_id", paymentIds).eq("organization_id", organizationId);
    if (allocError) redirect(`/app/sales/${saleId}?error=${encodeURIComponent(allocError.message.slice(0,100))}`);
    const { error: accountPaymentError } = await supabase.from("customer_account_entries").delete().in("reference_id", paymentIds).eq("organization_id", organizationId);
    if (accountPaymentError) redirect(`/app/sales/${saleId}?error=${encodeURIComponent(accountPaymentError.message.slice(0,100))}`);
    const { error: paymentError } = await supabase.from("payments").delete().in("id", paymentIds).eq("organization_id", organizationId);
    if (paymentError) redirect(`/app/sales/${saleId}?error=${encodeURIComponent(paymentError.message.slice(0,100))}`);
  }

  const deletions = [
    supabase.from("customer_account_entries").delete().eq("organization_id", organizationId).eq("reference_id", saleId),
    supabase.from("cash_movements").delete().eq("organization_id", organizationId).eq("reference_id", saleId),
    supabase.from("inventory_movements").delete().eq("organization_id", organizationId).eq("reference_id", saleId),
    supabase.from("debts").delete().eq("organization_id", organizationId).eq("sale_id", saleId),
    supabase.from("sale_items").delete().eq("organization_id", organizationId).eq("sale_id", saleId),
  ];

  for (const deletion of deletions) {
    const { error } = await deletion;
    if (error) redirect(`/app/sales/${saleId}?error=${encodeURIComponent(error.message.slice(0,100))}`);
  }

  const { error: deleteError } = await supabase
    .from("sales")
    .delete()
    .eq("id", saleId)
    .eq("organization_id", organizationId);

  if (deleteError) redirect(`/app/sales/${saleId}?error=${encodeURIComponent(deleteError.message.slice(0,100))}`);

  revalidatePath("/app/sales");
  revalidatePath("/app/debts");
  revalidatePath("/app/payments");
  revalidatePath("/app/inventory");
  revalidatePath("/app/cash");
  revalidatePath("/app/reports");
  revalidatePath("/app");
  redirect("/app/sales?deleted=1");
}

export async function collectSaleBalanceAction(formData: FormData) {
  const {supabase,organizationId,role}=await requireActiveOrganization();
  const id=String(formData.get("sale_id")||"");
  if(!/^[0-9a-f-]{36}$/i.test(id)||!["OWNER","ADMIN","MANAGER","SELLER","CASHIER"].includes(role))redirect("/app/sales?error=not_allowed");
  const amount=Number(formData.get("amount"));
  const method=String(formData.get("payment_method")||"");
  const reference=String(formData.get("reference")||"").trim();
  if(!Number.isFinite(amount)||amount<=0||!["CASH","TRANSFER","CARD","OTHER"].includes(method)||reference.length>250)redirect("/app/sales/"+id+"?error=invalid_payment");
  const [{data:sale},{data:debt}]=await Promise.all([
    supabase.from("sales").select("id,branch_id,customer_id,status").eq("organization_id",organizationId).eq("id",id).maybeSingle(),
    supabase.from("debts").select("id,balance,customer_id,status").eq("organization_id",organizationId).eq("sale_id",id).maybeSingle()
  ]);
  if(!sale||sale.status!=="CONFIRMED"||!sale.branch_id||!sale.customer_id||!debt||debt.customer_id!==sale.customer_id||!["PENDING","PARTIAL","OVERDUE"].includes(debt.status)||amount>Number(debt.balance))redirect("/app/sales/"+id+"?error=invalid_balance");
  const {data,error}=await supabase.rpc("record_customer_payment",{p_organization_id:organizationId,p_branch_id:sale.branch_id,p_customer_id:sale.customer_id,p_debt_id:debt.id,p_amount:amount,p_payment_method:method,p_reference:reference||null,p_notes:null});
  if(error||!data)redirect("/app/sales/"+id+"?error=payment_failed");
  for(const path of ["/app/sales/"+id,"/app/sales","/app/debts","/app/payments","/app/cash","/app/reports","/app"])revalidatePath(path);
  redirect("/app/payments/"+data);
}
