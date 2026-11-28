"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";

export async function updateQuotationDatesAction(formData:FormData) {
  const {supabase,organizationId,role}=await requireActiveOrganization();
  const id=String(formData.get("quotation_id")||"");
  const issued=String(formData.get("issued_date")||"");
  const event=String(formData.get("event_date")||"");
  if(!/^[0-9a-f-]{36}$/i.test(id)||!["OWNER","ADMIN","MANAGER","SELLER","CASHIER"].includes(role)) {
    redirect("/app/quotations?error=permission");
  }
  const validDate=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
  if(!validDate(issued)||(event!==""&&!validDate(event))) {
    redirect("/app/quotations/"+id+"/dates?error=date");
  }
  const {error}=await supabase.rpc("update_quotation_dates",{
    p_organization_id:organizationId,
    p_quotation_id:id,
    p_event_date:event||null,
    p_issued_date:issued,
  });
  if(error){
    console.error("update_quotation_dates",error.code,error.message);
    redirect("/app/quotations/"+id+"/dates?error=save");
  }
  revalidatePath("/app/quotations");
  revalidatePath("/app/quotations/"+id);
  revalidatePath("/app/quotations/"+id+"/edit");
  redirect("/app/quotations/"+id+"?dates_updated=1");
}
