import { requireAuthContext } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { json, jsonError } from "@/lib/api/response";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const admin = getSupabaseAdminClient();
  const { supabaseUserId } = await requireAuthContext().catch(() =>
    Promise.reject(new Error("Unauthorized")),
  );

  const { data: session, error } = await admin
    .from("biographer_sessions")
    .select(
      "id,name,finalized,memories_captured,memory_object,messages,created_at,updated_at",
    )
    .eq("id", id)
    .eq("user_id", supabaseUserId)
    .single();

  if (error || !session) {
    return jsonError("Session not found.", 404);
  }

  return json({
    session: {
      id: session.id,
      name: session.name,
      finalized: session.finalized,
      memoriesCaptured: session.memories_captured,
      memoryObject: session.memory_object ?? {},
      messages: session.messages ?? [],
      createdAt: session.created_at,
      updatedAt: session.updated_at,
    },
  });
}
