import { requireAuthContext } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { json, jsonError } from "@/lib/api/response";

export const runtime = "nodejs";

export async function GET() {
  const admin = getSupabaseAdminClient();
  const { supabaseUserId } = await requireAuthContext().catch(() =>
    Promise.reject(new Error("Unauthorized")),
  );

  const { data: sessions, error } = await admin
    .from("biographer_sessions")
    .select(
      "id,name,finalized,memories_captured,memory_object,created_at,updated_at",
    )
    .eq("user_id", supabaseUserId)
    .order("updated_at", { ascending: false })
    .limit(20);

  if (error) {
    return jsonError("Failed to fetch sessions.", 500, {
      details: error.message,
    });
  }

  // Transform to a cleaner format
  const list = (sessions ?? []).map((s) => {
    const mem = s.memory_object as any;
    return {
      id: s.id,
      name: s.name,
      finalized: s.finalized,
      memoriesCaptured: s.memories_captured,
      recipientName: mem?.recipientName || mem?.recipient?.name || null,
      occasionLabel: mem?.occasionLabel || mem?.occasion?.label || null,
      createdAt: s.created_at,
      updatedAt: s.updated_at,
    };
  });

  return json({ sessions: list });
}
