"use server";
import { revalidatePath } from "next/cache";
import { requireActiveOrganization } from "@/lib/organizations/active-organization";
import { checkCustomerDuplicate, normalizeCustomerIdentity } from "@/lib/customers/duplicate";

type Input={id?:string;name:string;phone?:string;email?:string;tax_id?:string};
const allowed=["OWNER","ADMIN","MANAGER","SELLER","CASHIER"];
export async function saveCustomerInlineAction(input:Input):Promise<{ok:boolean;message?:string;customer?:{id:string;name:string;customer_code:string|null;phone:string|null;whatsapp:string|null}}> {
 const {supabase,organizationId,role}=await requireActiveOrganization();
 if(!allowed.includes(role))return {ok:false,message:"No tenés permisos para guardar clientes."};
 const name=input.name?.trim().replace(/\s+/g," "),phone=input.phone?.trim()||null,email=input.email?.trim()||null,tax_id=input.tax_id?.trim()||null;
 if(!name||name.length>150)return {ok:false,message:"Ingresá un nombre válido (máximo 150 caracteres)."};
 if(email&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254))return {ok:false,message:"Correo electrónico no válido."};
 if(phone&&phone.length>50)return {ok:false,message:"El teléfono es demasiado largo."};
 const id=input.id?.trim();
 if(id&&!/^[a-f0-9-]{36}$/i.test(id))return {ok:false,message:"Cliente inválido."};
 let current: {name:string;tax_id:string|null}|null=null;
 if(id){
  const result=await supabase.from("customers").select("name,tax_id").eq("id",id).eq("organization_id",organizationId).is("deleted_at",null).maybeSingle();
  if(result.error||!result.data)return {ok:false,message:"No se pudo comprobar el cliente."};
  current=result.data;
 }
 if(!current||normalizeCustomerIdentity(current.name)!==normalizeCustomerIdentity(name)){
  const lookup=await checkCustomerDuplicate(supabase,organizationId,name,current?current.tax_id:tax_id,id);
  if(lookup.error)return {ok:false,message:"No se pudo comprobar si existe el cliente."};
  if(lookup.duplicate)return {ok:false,message:"Ya existe un cliente con ese nombre. Seleccionalo en la lista."};
 }
 const query=id?
  supabase.from("customers").update({name,phone}).eq("id",id).eq("organization_id",organizationId).is("deleted_at",null):
  supabase.from("customers").insert({organization_id:organizationId,name,phone,email,tax_id,customer_type:"PERSON"});
 const {data,error}=await query.select("id,name,customer_code,phone,whatsapp").single();
 if(error||!data)return {ok:false,message:"No se pudo guardar el cliente. Verificá los datos."};
 revalidatePath("/app/customers");revalidatePath("/app/quotations");revalidatePath("/app/sales");revalidatePath("/app/payments");
 return {ok:true,customer:data};
}
