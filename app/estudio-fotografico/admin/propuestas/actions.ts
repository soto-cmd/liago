"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { STUDIO_ADMIN, validWallTime } from "@/components/aym-studio/calendar-time";
import { studioSession } from "../access";

const proposalPath = STUDIO_ADMIN + "/propuestas";
const read = (data: FormData, key: string) => {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
};
export type ProposalResult = { ok: boolean; text: string };

export async function proposeEvent(_state: ProposalResult, form: FormData): Promise<ProposalResult> {
  const { role, supabase } = await studioSession();
  if (role !== "guest") return {ok:false,text:"No tenés permiso para enviar propuestas."};
  const title = read(form,"title"), starts_at = read(form,"starts"), ends_at = read(form,"ends");
  const location = read(form,"location"), notes = read(form,"notes");
  if (!title || title.length > 160 || !validWallTime(starts_at) || (ends_at && (!validWallTime(ends_at) || ends_at<=starts_at)) || location.length > 180 || notes.length > 2000) {
    return {ok:false,text:"Revisá el título y los horarios de inicio y fin."};
  }
  const {error}=await supabase.from("aym_studio_event_proposals").insert({title,starts_at,ends_at:ends_at||null,location,notes});
  if (error) return {ok:false,text:error.code==="23505"?"Ya enviaste ese evento con la misma fecha y hora.":"No se pudo enviar la propuesta."};
  revalidatePath(proposalPath);
  revalidatePath(STUDIO_ADMIN);
  return {ok:true,text:"Propuesta enviada. El evento aún no está agendado."};
}

export async function reviewEventProposal(form: FormData) {
  const { role, supabase } = await studioSession();
  const id=read(form,"id"), next=read(form,"status");
  const current=next==="confirmed" || next==="declined" ? "pending" : next==="registered" ? "confirmed" : null;
  if (role!=="owner" || !current || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) redirect(proposalPath+"?resultado=error");
  const {data,error}=await supabase.from("aym_studio_event_proposals").update({status:next}).eq("id",id).eq("status",current).select("id").maybeSingle();
  revalidatePath(proposalPath);
  revalidatePath(STUDIO_ADMIN);
  redirect(proposalPath+"?resultado="+(error||!data?"error":next));
}
