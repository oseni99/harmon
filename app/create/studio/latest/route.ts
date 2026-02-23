import { NextResponse } from "next/server";
import { requireAuthContext } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const admin = getSupabaseAdminClient();

  let supabaseUserId: string;
  try {
    ({ supabaseUserId } = await requireAuthContext());
  } catch {
    return NextResponse.redirect(new URL("/sign-in", req.url));
  }

  const { data: song } = await admin
    .from("songs")
    .select("id")
    .eq("user_id", supabaseUserId)
    .in("status", ["drafting", "mastering"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!song?.id) {
    return NextResponse.redirect(new URL("/create/biographer", req.url));
  }

  return NextResponse.redirect(
    new URL(`/create/studio?songId=${song.id as string}`, req.url),
  );
}

