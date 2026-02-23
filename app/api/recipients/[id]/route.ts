import { requireAuthContext } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { json, jsonError } from "@/lib/api/response";

export const runtime = "nodejs";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const admin = getSupabaseAdminClient();
  const { supabaseUserId } = await requireAuthContext().catch(() =>
    Promise.reject(new Error("Unauthorized")),
  );

  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    relationship?: string | null;
  };

  const updates: Record<string, unknown> = {};

  if (typeof body.name === "string") {
    const name = body.name.trim();
    if (!name) return jsonError("Name is required.", 400);
    updates.name = name;
  }

  if (body.relationship === null) {
    updates.relationship = null;
  } else if (typeof body.relationship === "string") {
    const relationship = body.relationship.trim();
    updates.relationship = relationship.length ? relationship : null;
  }

  if (Object.keys(updates).length === 0) {
    return jsonError("No changes provided.", 400);
  }

  const { data, error } = await admin
    .from("recipients")
    .update(updates)
    .eq("id", id)
    .eq("user_id", supabaseUserId)
    .select("id,name,relationship,created_at")
    .single();

  if (error || !data) {
    return jsonError("Recipient not found.", 404);
  }

  const giftsRes = await admin
    .from("songs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", supabaseUserId)
    .eq("recipient_id", id);

  const giftCount = giftsRes.error ? 0 : (giftsRes.count ?? 0);

  return json({
    recipient: {
      id: String((data as any).id),
      name: String((data as any).name ?? ""),
      relationship:
        typeof (data as any).relationship === "string"
          ? ((data as any).relationship as string)
          : null,
      giftCount,
      createdAt: String((data as any).created_at),
    },
  });
}

