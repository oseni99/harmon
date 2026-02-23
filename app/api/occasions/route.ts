import { requireAuthContext } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { json, jsonError } from "@/lib/api/response";

export const runtime = "nodejs";

function isDateOnly(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export async function POST(req: Request) {
  const admin = getSupabaseAdminClient();
  const { supabaseUserId } = await requireAuthContext().catch(() =>
    Promise.reject(new Error("Unauthorized")),
  );

  const body = (await req.json().catch(() => ({}))) as {
    recipientId?: string;
    label?: string;
    date?: string;
  };

  const recipientId = typeof body.recipientId === "string" ? body.recipientId : "";
  const label = typeof body.label === "string" ? body.label.trim() : "";
  const date = typeof body.date === "string" ? body.date.trim() : "";

  if (!recipientId) return jsonError("recipientId is required.", 400);
  if (!label) return jsonError("Occasion label is required.", 400);
  if (!date || !isDateOnly(date)) return jsonError("Valid date is required.", 400);

  const todayIso = new Date().toISOString().slice(0, 10);
  if (date < todayIso) return jsonError("Please choose a future date.", 400);

  const { data, error } = await admin
    .from("occasions")
    .insert({
      user_id: supabaseUserId,
      recipient_id: recipientId,
      label,
      date,
    })
    .select("id,recipient_id,label,date,created_at")
    .single();

  if (error || !data) {
    return jsonError("Failed to create occasion.", 500, {
      details: error?.message ?? "",
    });
  }

  return json({
    occasion: {
      id: String((data as any).id),
      recipientId: String((data as any).recipient_id ?? ""),
      recipientName: null,
      label: String((data as any).label ?? ""),
      date: typeof (data as any).date === "string" ? ((data as any).date as string) : null,
      createdAt: String((data as any).created_at),
      hasSong: false,
    },
  });
}

