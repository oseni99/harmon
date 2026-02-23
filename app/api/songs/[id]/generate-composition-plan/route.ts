import { requireAuthContext } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import { json, jsonError } from "@/lib/api/response";

export const runtime = "nodejs";

const GENRE_DESCRIPTIONS: Record<string, string> = {
  afrobeat:
    "Afrobeat with syncopated drums, bright guitars, and warm bass grooves",
  rap: "Hip hop/trap with punchy drums, 808 bass, and tight hi-hats",
  rnb: "R&B with smooth grooves, lush chords, and warm basslines",
  soul: "Soul music with live band feel, warm horns, and gospel-tinged harmonies",
};

const MOOD_DESCRIPTIONS: Record<string, string> = {
  nostalgic: "nostalgic, warm, reflective, and emotionally bittersweet",
  hype: "high energy, anthemic, uplifting, and celebratory",
  romantic: "romantic, tender, intimate, and heartfelt",
};

function buildCompositionPrompt(
  memories: any,
  genre: string,
  mood: string,
  lyrics?: string | null,
): string {
  const genreDesc = GENRE_DESCRIPTIONS[genre] || genre;
  const moodDesc = MOOD_DESCRIPTIONS[mood] || mood;

  const recipientName = memories?.recipient?.name || "someone special";
  const relationship = memories?.recipient?.relationship || "loved one";
  const occasion = memories?.occasion?.label || "a special moment";

  // Extract memory highlights
  const memoryHighlights = Array.isArray(memories?.memories)
    ? memories.memories
        .slice(0, 5)
        .map((m: any) => m.memory || m.text || m)
        .filter(Boolean)
        .join("; ")
    : "";

  const personalityTraits = Array.isArray(memories?.personalityTraits)
    ? memories.personalityTraits.join(", ")
    : "";

  let prompt = `Create a personalized ${genreDesc} song that feels ${moodDesc}. `;
  prompt += `This is a gift for ${recipientName} (${relationship}) celebrating ${occasion}. `;

  if (memoryHighlights) {
    prompt += `The song should weave in these personal memories and details: ${memoryHighlights}. `;
  }

  if (personalityTraits) {
    prompt += `Capture the essence of someone who is ${personalityTraits}. `;
  }

  prompt += `The song should have sung vocals with clear melody and modern production. `;
  prompt += `Structure: Intro → Verse 1 → Chorus → Verse 2 → Bridge → Outro. `;
  prompt += `Avoid spoken word, robotic text-to-speech, or monotone narration. `;
  prompt += `Make it feel authentic, emotional, and musically engaging.`;

  // If we have lyrics, include them in the prompt
  if (lyrics) {
    prompt += `\n\nLyrics to set to music:\n${lyrics}`;
  }

  return prompt;
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const admin = getSupabaseAdminClient();
  const { ELEVENLABS_API_KEY } = getServerEnv();

  const { supabaseUserId } = await requireAuthContext().catch(() =>
    Promise.reject(new Error("Unauthorized")),
  );

  // Fetch song with memory object and selected lyrics
  const { data: song, error: songErr } = await admin
    .from("songs")
    .select("id,memory_object,genre,mood,selected_lyrics,composition_plan")
    .eq("id", id)
    .eq("user_id", supabaseUserId)
    .single();

  if (songErr || !song) return jsonError("Song not found.", 404);

  // Return existing plan if already generated
  if (song.composition_plan) {
    return json({
      compositionPlan: song.composition_plan,
      cached: true,
    });
  }

  if (!ELEVENLABS_API_KEY) {
    return jsonError("ElevenLabs API not configured.", 501);
  }

  const memories = song.memory_object as any;
  const selectedLyrics = song.selected_lyrics as any;
  const lyricsText =
    typeof selectedLyrics?.lyrics === "string" ? selectedLyrics.lyrics : null;

  // Build a rich prompt from memories and song context
  const prompt = buildCompositionPrompt(
    memories,
    song.genre,
    song.mood,
    lyricsText,
  );

  // Default song length: 90 seconds (1:30) - optimized for credits
  const musicLengthMs = 90000;

  try {
    // Call ElevenLabs Composition Plan API
    const response = await fetch(
      "https://api.elevenlabs.io/v1/music/composition-plan",
      {
        method: "POST",
        headers: {
          "xi-api-key": ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt,
          music_length_ms: musicLengthMs,
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");

      // Try alternative endpoint if this one doesn't exist
      if (response.status === 404) {
        const altResponse = await fetch(
          "https://api.elevenlabs.io/v1/music/compositionPlan",
          {
            method: "POST",
            headers: {
              "xi-api-key": ELEVENLABS_API_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              prompt,
              musicLengthMs,
            }),
          },
        );

        if (!altResponse.ok) {
          const altError = await altResponse.text().catch(() => "");
          return jsonError("Failed to generate composition plan.", 502, {
            status: altResponse.status,
            details: altError.slice(0, 500),
          });
        }

        const altPlan = await altResponse.json();
        await admin
          .from("songs")
          .update({ composition_plan: altPlan })
          .eq("id", id)
          .eq("user_id", supabaseUserId);

        return json({ compositionPlan: altPlan, cached: false });
      }

      return jsonError("Failed to generate composition plan.", 502, {
        status: response.status,
        details: errorText.slice(0, 500),
      });
    }

    const compositionPlan = await response.json();

    // Store the composition plan
    const { error: updateErr } = await admin
      .from("songs")
      .update({ composition_plan: compositionPlan })
      .eq("id", id)
      .eq("user_id", supabaseUserId);

    if (updateErr) {
      return jsonError("Failed to save composition plan.", 500, {
        details: updateErr.message,
      });
    }

    return json({ compositionPlan, cached: false });
  } catch (err) {
    const details = err instanceof Error ? err.message : "Unknown error";
    return jsonError("Failed to generate composition plan.", 500, { details });
  }
}
