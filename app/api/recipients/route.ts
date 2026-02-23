import { requireAuthContext } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { json, jsonError } from "@/lib/api/response";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const admin = getSupabaseAdminClient();
  const { supabaseUserId } = await requireAuthContext().catch(() =>
    Promise.reject(new Error("Unauthorized")),
  );

  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    relationship?: string | null;
  };

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) return jsonError("Name is required.", 400);

  const relationshipRaw =
    body.relationship === null
      ? null
      : typeof body.relationship === "string"
        ? body.relationship.trim()
        : "";
  const relationship = relationshipRaw ? relationshipRaw : null;

  const { data, error } = await admin
    .from("recipients")
    .insert({ user_id: supabaseUserId, name, relationship })
    .select("id,name,relationship,created_at")
    .single();

  if (error || !data) {
    return jsonError("Failed to create recipient.", 500, {
      details: error?.message ?? "",
    });
  }

  return json({
    recipient: {
      id: String((data as any).id),
      name: String((data as any).name ?? ""),
      relationship:
        typeof (data as any).relationship === "string"
          ? ((data as any).relationship as string)
          : null,
      giftCount: 0,
      createdAt: String((data as any).created_at),
    },
  });
}

