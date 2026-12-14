import "server-only";

import type { studioSession } from "../access";

type Client = Awaited<ReturnType<typeof studioSession>>["supabase"];

export async function readWelcomeTasks(supabase: Client) {
  const { data: auth } = await supabase.auth.getClaims();
  const id = auth?.claims?.sub;
  if (!id) return [];
  const { data } = await supabase.from("aym_studio_tasks")
    .select("id,title,due_on").eq("assignee_user_id", id)
    .in("status", ["pending", "in_progress"])
    .order("due_on", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false }).limit(3);
  return data ?? [];
}
