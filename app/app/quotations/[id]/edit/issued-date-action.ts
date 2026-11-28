"use server";

import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {requireActiveOrganization} from "@/lib/organizations/active-organization";

export async function updateQuotationIssueDateAction(formData: FormData) {
  const {supabase,organizationId,role}=await requireActiveOrganization();
  const id=String(formData.get("quotation_id")||"");
  const date=String(formData.get("issued_date")||"");
  if (!["OWNER","ADMIN","MANAGER","SELLER","CASHIER"].includes(role) ||
    !/^[0-9a-f-]{36}$/i.test(id)) redirect("/app/quotations?error=permission");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(date)) ||
    new Date(date).toISOString().slice(0,10)!==date) {
    redirect("/app/quotations/"+id+"/edit?error=date");
  }
  const {error}=await supabase.rpc("update_quotation_issue_date",{
    p_organization_id:organizationId,
    p_quotation_id:id,
    p_issued_date:date,
  });
  if(error){
    console.error("update_quotation_issue_date",error.code,error.message);
    redirect("/app/quotations/"+id+"/edit?error=date_save");
  }
  revalidatePath("/app/quotations");
  revalidatePath("/app/quotations/"+id);
  revalidatePath("/app/quotations/"+id+"/edit");
  redirect("/app/quotations/"+id+"/edit?date_updated=1");
}
