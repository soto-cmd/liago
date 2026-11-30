"use server";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function updateCompanyProfile(formData:FormData){
 const {supabase,organizationId,role}=await requireActiveOrganization();
 if(!["OWNER","ADMIN"].includes(role))redirect("/app/settings?error=permission");
 if(String(formData.get("organization_id")||"")!==organizationId)redirect("/app/settings?error=company");
 const name=String(formData.get("name")||"").trim();
 const fields=["legal_name","tax_id","phone","whatsapp","email","address","city"] as const;
 const values=Object.fromEntries(fields.map(k=>[k,String(formData.get(k)||"").trim()||null]));
 if(name.length<2||name.length>150||fields.some(k=>(values[k]?.length||0)>255))redirect("/app/settings?error=fields");
 if(values.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))redirect("/app/settings?error=email");
 const {data,error}=await supabase.from("organizations").update({name,...values}).eq("id",organizationId).is("deleted_at",null).select("id").maybeSingle();
 if(error||!data)redirect("/app/settings?error=save");
 revalidatePath("/app","layout");
 const back=String(formData.get("back")||"");
 if(/^\/app\/(quotations|payments|sales)\/[0-9a-f-]{36}$/i.test(back))redirect(back+"?company_updated=1");
 redirect("/app/settings?updated=1");
}
