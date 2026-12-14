import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { STUDIO_ADMIN } from "@/components/aym-studio/calendar-time";

export async function studioSession() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) redirect("/auth/login?next=" + encodeURIComponent(STUDIO_ADMIN));
  const { data: role, error: permissionError } = await supabase.rpc("aym_studio_role");
  return {
    supabase,
    userId: data.claims.sub,
    role: role === "owner" || role === "guest" ? role : "none",
    permissionError: Boolean(permissionError),
  } as const;
}
