"use server";
import { revalidatePath } from "next/cache";
import { STUDIO_ADMIN, studioToday } from "@/components/aym-studio/calendar-time";
import { dateOnly, serviceFilters } from "@/components/aym-studio/client-services";
import { studioSession } from "../access";

export async function saveServiceProfile(form:FormData) {
  const id=form.get("id"), birthday=form.get("birthday"), children=form.get("children");
  if(typeof id!=="string"||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)||typeof birthday!=="string"||typeof children!=="string"||children.length>500
     ||(birthday&&(!dateOnly(birthday)||birthday>studioToday())))return {ok:false,message:"Revisá la fecha o los datos ingresados."};
  const {role,supabase}=await studioSession();
  if(role!=="owner")return {ok:false,message:"No tenés acceso."};
  const row={services:serviceFilters(form.getAll("services")),birthday:birthday||null,children:children.trim()};
  const table=supabase.from("aym_client_service_profiles");
  const {data,error}=await table.update(row).eq("customer_id",id).select("customer_id").maybeSingle();
  if(error)return {ok:false,message:"No se pudo guardar."};
  if(!data){
    const {error}=await table.insert({customer_id:id,...row});
    if(error)return {ok:false,message:"No se pudo guardar. Volvé a abrir la ficha y reintentá."};
  }
  revalidatePath(STUDIO_ADMIN+"/clientes");
  return {ok:true,message:"Ficha guardada."};
}
