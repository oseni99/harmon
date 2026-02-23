import { nanoid } from "nanoid";
import { requireAuthContext } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { json, jsonError } from "@/lib/api/response";

export const runtime = "nodejs";

const GENRES = ["afrobeat", "rap", "rnb", "soul"] as const;
const MOODS = ["nostalgic", "hype", "romantic"] as const;

function isGenre(value: unknown): value is (typeof GENRES)[number] {
  return (
    typeof value === "string" && (GENRES as readonly string[]).includes(value)
  );
}

function isMood(value: unknown): value is (typeof MOODS)[number] {
  return (
    typeof value === "string" && (MOODS as readonly string[]).includes(value)
  );
}

export async function POST(req: Request) {
  const admin = getSupabaseAdminClient();
  const { supabaseUserId } = await requireAuthContext().catch(() =>
    Promise.reject(new Error("Unauthorized")),
  );

  const body = (await req.json().catch(() => ({}))) as {
    biographerSessionId?: string;
    genre?: string;
    mood?: string;
  };

  const biographerSessionId = body.biographerSessionId?.trim();
  if (!biographerSessionId)
    return jsonError("Missing biographerSessionId.", 400);

  if (!isGenre(body.genre)) return jsonError("Invalid genre.", 400);
  if (!isMood(body.mood)) return jsonError("Invalid mood.", 400);

  const { data: session, error: sessionErr } = await admin
    .from("biographer_sessions")
    .select("id,finalized,memory_object,name")
    .eq("id", biographerSessionId)
    .eq("user_id", supabaseUserId)
    .single();

  if (sessionErr) return jsonError("Biographer session not found.", 404);
  if (!session.finalized)
    return jsonError("Biographer session not finalized.", 400);

  const memoryObject = (session.memory_object as any) ?? {};
  const sessionName = (session as any).name as string | null;
  const recipientName: string =
    memoryObject.recipientName ||
    memoryObject.recipient?.name ||
    "Someone special";
  const occasionLabel: string =
    memoryObject.occasionLabel ||
    memoryObject.occasion?.label ||
    "A special occasion";
  const relationship: string | null =
    memoryObject.relationship || memoryObject.recipient?.relationship || null;

  // Use biographer session name as song title, fallback to memoryObject.title
  const songTitle: string | null = sessionName || memoryObject.title || null;

  // Recipient: try to reuse by exact match.
  const recipientQuery = admin
    .from("recipients")
    .select("id")
    .eq("user_id", supabaseUserId)
    .eq("name", recipientName);
  if (relationship) recipientQuery.eq("relationship", relationship);
  else recipientQuery.is("relationship", null);

  const { data: existingRecipient, error: recipientFindErr } =
    await recipientQuery.maybeSingle();
  if (recipientFindErr)
    return jsonError("Failed to look up recipient.", 500, {
      details: recipientFindErr.message,
    });

  let recipientId = existingRecipient?.id as string | undefined;
  if (!recipientId) {
    const { data: createdRecipient, error: recipientCreateErr } = await admin
      .from("recipients")
      .insert({ user_id: supabaseUserId, name: recipientName, relationship })
      .select("id")
      .single();
    if (recipientCreateErr)
      return jsonError("Failed to create recipient.", 500, {
        details: recipientCreateErr.message,
      });
    recipientId = createdRecipient.id as string;
  }

  const { data: occasion, error: occasionErr } = await admin
    .from("occasions")
    .insert({
      user_id: supabaseUserId,
      recipient_id: recipientId,
      label: occasionLabel,
      date: memoryObject.occasion?.date ?? null,
    })
    .select("id")
    .single();
  if (occasionErr)
    return jsonError("Failed to create occasion.", 500, {
      details: occasionErr.message,
    });

  // Short 8-char URL-safe slug for cleaner gift links like /s/Xyz12AbC
  const slug = nanoid(8);

  const { data: song, error: songErr } = await admin
    .from("songs")
    .insert({
      user_id: supabaseUserId,
      recipient_id: recipientId,
      occasion_id: occasion.id,
      title: songTitle,
      slug,
      genre: body.genre,
      mood: body.mood,
      status: "drafting",
      memory_object: memoryObject,
    })
    .select("id,slug")
    .single();

  if (songErr)
    return jsonError("Failed to create song.", 500, {
      details: songErr.message,
    });

  return json({ songId: song.id, slug: song.slug });
}

export async function GET() {
  const admin = getSupabaseAdminClient();
  const { supabaseUserId } = await requireAuthContext().catch(() =>
    Promise.reject(new Error("Unauthorized")),
  );

  const { data: songs, error } = await admin
    .from("songs")
    .select("id,title,slug,status,genre,mood,drop_at,play_count,created_at")
    .eq("user_id", supabaseUserId)
    .order("created_at", { ascending: false });

  if (error)
    return jsonError("Failed to list songs.", 500, { details: error.message });
  return json({ songs: songs ?? [] });
}
