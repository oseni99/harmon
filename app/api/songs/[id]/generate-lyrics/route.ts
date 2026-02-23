import OpenAI from "openai";
import { requireAuthContext } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import { json, jsonError } from "@/lib/api/response";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `You are a world-class songwriter. You will write personalized song lyrics from structured memory.

Return JSON ONLY in this format:
{
  "variants": [
    {
      "id": "cinematic",
      "label": "Emotional & Cinematic",
      "lyrics": "string",
      "lineSources": [{"line":"string","source":"string"}]
    },
    {
      "id": "conversational",
      "label": "Warm & Conversational",
      "lyrics": "string",
      "lineSources": [{"line":"string","source":"string"}]
    },
    {
      "id": "poetic",
      "label": "Poetic & Lyrical",
      "lyrics": "string",
      "lineSources": [{"line":"string","source":"string"}]
    }
  ]
}

Guidelines:
- Each variant must follow: Intro → Verse 1 → Hook → Verse 2 → Bridge → Outro.
- Use the provided genre + mood as the sonic + emotional target.
- Weave in specific memories and inside details; avoid generic platitudes.
- "lineSources" should briefly indicate which memory/detail inspired each line (one-to-one where possible).
`;

function safeParseModelJson(text: string) {
  // Handle empty or whitespace-only responses
  if (!text || !text.trim()) {
    throw new Error("Model returned empty response.");
  }

  const cleaned = text
    .replace(/```json\s*/g, "")
    .replace(/```\s*/g, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start)
    throw new Error("Model did not return JSON.");

  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as { variants: unknown[] };
  } catch (parseErr) {
    throw new Error(
      `JSON parse error: ${parseErr instanceof Error ? parseErr.message : "invalid JSON"}`,
    );
  }
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const admin = getSupabaseAdminClient();
  const { OPENAI_API_KEY, OPENAI_MODEL } = getServerEnv();

  const { supabaseUserId } = await requireAuthContext().catch(() =>
    Promise.reject(new Error("Unauthorized")),
  );

  const { data: song, error: songErr } = await admin
    .from("songs")
    .select("id,lyric_variants,memory_object,genre,mood")
    .eq("id", id)
    .eq("user_id", supabaseUserId)
    .single();

  if (songErr || !song) return jsonError("Song not found.", 404);

  if (song.lyric_variants) {
    return json({
      variants: (song.lyric_variants as any).variants ?? song.lyric_variants,
    });
  }

  // Validate memory_object has content
  const memories = song.memory_object as any;
  const hasMemories =
    memories &&
    ((Array.isArray(memories.memories) && memories.memories.length > 0) ||
      memories.recipient?.name ||
      memories.occasion?.label);

  if (!hasMemories) {
    return jsonError(
      "No memories captured. Complete the biographer session first.",
      400,
      {
        hint: "Go back to the biographer and share some memories before generating lyrics.",
      },
    );
  }

  const { data: userRow, error: userErr } = await admin
    .from("users")
    .select("credits")
    .eq("id", supabaseUserId)
    .single();
  if (userErr)
    return jsonError("Failed to read user credits.", 500, {
      details: userErr.message,
    });
  const credits = typeof userRow.credits === "number" ? userRow.credits : 0;
  if (credits < 1) return jsonError("Not enough credits.", 402);

  if (!OPENAI_API_KEY) return jsonError("Missing OPENAI_API_KEY.", 501);

  const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
  const result = await openai.chat.completions.create({
    model: OPENAI_MODEL || "gpt-4o",
    max_tokens: 4000,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Genre: ${song.genre}\nMood: ${song.mood}\n\nStructured memory (JSON):\n${JSON.stringify(song.memory_object)}`,
      },
    ],
  });

  const text = (result.choices[0]?.message?.content ?? "").trim();

  let parsed: { variants: unknown[] };
  try {
    parsed = safeParseModelJson(text);
  } catch (err) {
    const details = err instanceof Error ? err.message : "Unknown parse error";
    return jsonError("Failed to parse lyric variants as JSON.", 502, {
      details,
      raw: text.slice(0, 500),
    });
  }

  const variants = Array.isArray(parsed.variants) ? parsed.variants : [];
  if (variants.length !== 3) {
    return jsonError("Model did not return 3 variants.", 502, {
      count: variants.length,
    });
  }

  const { error: updateErr } = await admin
    .from("songs")
    .update({ lyric_variants: { variants } })
    .eq("id", id)
    .eq("user_id", supabaseUserId);

  if (updateErr)
    return jsonError("Failed to save lyric variants.", 500, {
      details: updateErr.message,
    });

  // Charge 1 credit after a successful save.
  const { data: refreshed, error: refreshErr } = await admin
    .from("users")
    .select("credits")
    .eq("id", supabaseUserId)
    .single();
  if (refreshErr)
    return jsonError("Failed to charge credits.", 500, {
      details: refreshErr.message,
    });
  const current = typeof refreshed.credits === "number" ? refreshed.credits : 0;
  if (current < 1) return jsonError("Not enough credits.", 402);

  const { error: chargeErr } = await admin
    .from("users")
    .update({ credits: current - 1 })
    .eq("id", supabaseUserId);
  if (chargeErr)
    return jsonError("Failed to charge credits.", 500, {
      details: chargeErr.message,
    });

  return json({ variants });
}
