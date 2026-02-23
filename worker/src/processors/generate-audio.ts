import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import ffmpegPath from "ffmpeg-static";
import { nanoid } from "nanoid";
import { createWriteStream, existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { spawn } from "node:child_process";
import { supabaseAdmin } from "../supabase";
import { getR2Bucket, getR2Client, getR2PublicUrl } from "../r2";
import { workerEnv } from "../env";

type Genre = "afrobeat" | "rap" | "rnb" | "soul";
type Mood = "nostalgic" | "hype" | "romantic";

async function streamToFile(body: any, path: string) {
  if (!body) throw new Error("Missing object body.");
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  await pipeline(body, createWriteStream(path));
}

function resolveFfmpegBin() {
  const override = process.env.FFMPEG_PATH;
  if (override && existsSync(override)) return override;

  if (ffmpegPath && existsSync(ffmpegPath)) return ffmpegPath;

  // Fallback to system ffmpeg (common in dev/prod images).
  return "ffmpeg";
}

async function runFfmpeg(args: string[]) {
  const bin = resolveFfmpegBin();

  await new Promise<void>((resolve, reject) => {
    const child = spawn(bin, args, { stdio: "pipe" });
    let stderr = "";
    child.stderr.on("data", (d) => (stderr += String(d)));
    child.on("error", (err) => {
      reject(
        new Error(
          `Failed to run ffmpeg (${bin}). ${
            err instanceof Error ? err.message : String(err)
          }`,
        ),
      );
    });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else
        reject(new Error(`ffmpeg failed (${code}): ${stderr.slice(0, 800)}`));
    });
  });
}

async function getMaxVolumeDb(path: string) {
  const bin = resolveFfmpegBin();
  return await new Promise<number>((resolve, reject) => {
    const child = spawn(
      bin,
      ["-hide_banner", "-i", path, "-af", "volumedetect", "-f", "null", "-"],
      { stdio: "pipe" },
    );

    let stderr = "";
    child.stderr.on("data", (d) => (stderr += String(d)));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`ffmpeg volumedetect failed (${code}).`));
        return;
      }

      const infMatch = /max_volume:\s*-inf\s*dB/i.exec(stderr);
      if (infMatch) {
        resolve(Number.NEGATIVE_INFINITY);
        return;
      }

      const match = /max_volume:\s*(-?\d+(?:\.\d+)?)\s*dB/i.exec(stderr);
      if (!match) {
        reject(new Error("Failed to parse volumedetect output."));
        return;
      }
      resolve(Number.parseFloat(match[1]!));
    });
  });
}

async function getBeatFile(beatId: string, outPath: string) {
  const r2 = getR2Client();
  const bucket = getR2Bucket();

  const res = await r2.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: `beats/${beatId}.mp3`,
    }),
  );
  await streamToFile(res.Body, outPath);
}

type ElevenMusicCompositionPlan = {
  // Matches the composition plan shape shown in ElevenLabs docs (camelCase).
  positiveGlobalStyles: string[];
  negativeGlobalStyles: string[];
  sections: Array<{
    sectionName: string;
    positiveLocalStyles: string[];
    negativeLocalStyles: string[];
    durationMs: number;
    lines: string[];
  }>;
};

type ElevenMusicCompositionPlanWire = {
  // Some ElevenLabs endpoints use snake_case; we support both to avoid SDK dependency.
  positive_global_styles: string[];
  negative_global_styles: string[];
  sections: Array<{
    section_name: string;
    positive_local_styles: string[];
    negative_local_styles: string[];
    duration_ms: number;
    lines: string[];
  }>;
};

function toWireCompositionPlan(
  plan: ElevenMusicCompositionPlan,
): ElevenMusicCompositionPlanWire {
  return {
    positive_global_styles: plan.positiveGlobalStyles,
    negative_global_styles: plan.negativeGlobalStyles,
    sections: plan.sections.map((s) => ({
      section_name: s.sectionName,
      positive_local_styles: s.positiveLocalStyles,
      negative_local_styles: s.negativeLocalStyles,
      duration_ms: s.durationMs,
      lines: s.lines,
    })),
  };
}

function totalMusicLengthMs(plan: ElevenMusicCompositionPlan) {
  return plan.sections.reduce((sum, s) => sum + s.durationMs, 0);
}

type LyricsSectionType =
  | "intro"
  | "verse"
  | "chorus"
  | "bridge"
  | "outro"
  | "prechorus"
  | "refrain"
  | "other";

type ParsedLyricsSection = {
  type: LyricsSectionType;
  name: string;
  lines: string[];
};

function stripInlineSectionPrefix(line: string) {
  return line
    .replace(
      /^\s*[\[(]?\s*(intro|outro|hook|chorus|bridge|verse|pre-?chorus|refrain)\s*\d*\s*[\])]?[\s:.\-–—]+\s*/i,
      "",
    )
    .trim();
}

function parseLyricsHeading(
  line: string,
): null | { type: LyricsSectionType; name: string } {
  const cleaned = line
    .trim()
    .replace(/^[\[(]+/g, "")
    .replace(/[\])]+$/g, "")
    .replace(/[:.\-–—]+$/g, "")
    .trim();

  if (!cleaned) return null;

  const m =
    /^(intro|outro|hook|chorus|bridge|verse|pre-?chorus|refrain)\s*(\d+)?$/i.exec(
      cleaned,
    );
  if (!m) return null;

  const raw = m[1]!.toLowerCase();
  const num = m[2] ? Number.parseInt(m[2], 10) : null;

  if (raw === "hook" || raw === "chorus") {
    return { type: "chorus", name: num ? `Chorus ${num}` : "Chorus" };
  }
  if (raw === "verse") {
    return { type: "verse", name: num ? `Verse ${num}` : "Verse" };
  }
  if (raw === "intro")
    return { type: "intro", name: num ? `Intro ${num}` : "Intro" };
  if (raw === "outro")
    return { type: "outro", name: num ? `Outro ${num}` : "Outro" };
  if (raw === "bridge")
    return { type: "bridge", name: num ? `Bridge ${num}` : "Bridge" };
  if (raw === "pre-chorus" || raw === "prechorus") {
    return {
      type: "prechorus",
      name: num ? `Pre-Chorus ${num}` : "Pre-Chorus",
    };
  }
  if (raw === "refrain")
    return { type: "refrain", name: num ? `Refrain ${num}` : "Refrain" };

  return { type: "other", name: cleaned };
}

function splitLineMaxChars(line: string, maxChars = 200) {
  const trimmed = line.trim();
  if (trimmed.length <= maxChars) return [trimmed];

  const words = trimmed.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) {
      current = next;
      continue;
    }
    if (current) out.push(current);
    if (word.length > maxChars) {
      // Worst case: hard split an extremely long token.
      for (let i = 0; i < word.length; i += maxChars) {
        out.push(word.slice(i, i + maxChars));
      }
      current = "";
    } else {
      current = word;
    }
  }

  if (current) out.push(current);
  return out.filter(Boolean);
}

function templateSectionsFromFlatLines(
  lines: string[],
  genre: Genre,
): ParsedLyricsSection[] {
  const cleaned = lines.map(stripInlineSectionPrefix).filter(Boolean);
  if (cleaned.length === 0) return [];

  const verseLines = genre === "rap" ? 14 : 10;
  const chorusLines = genre === "rap" ? 8 : 6;
  const introLines = 4;
  const bridgeLines = genre === "rap" ? 6 : 4;
  const outroLines = 4;

  const out: ParsedLyricsSection[] = [];
  let i = 0;

  function take(n: number) {
    const chunk = cleaned.slice(i, i + n);
    i += chunk.length;
    return chunk;
  }

  out.push({ type: "intro", name: "Intro", lines: take(introLines) });
  out.push({ type: "verse", name: "Verse 1", lines: take(verseLines) });
  out.push({ type: "chorus", name: "Chorus", lines: take(chorusLines) });
  out.push({ type: "verse", name: "Verse 2", lines: take(verseLines) });
  out.push({ type: "bridge", name: "Bridge", lines: take(bridgeLines) });

  const remaining = cleaned.slice(i);
  out.push({
    type: "outro",
    name: "Outro",
    lines: remaining.length ? remaining : take(outroLines),
  });

  return out.filter((s) => s.lines.length > 0);
}

function parseLyricsForMusicPlan(lyricsText: string, genre: Genre) {
  const rawLines = lyricsText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const sections: ParsedLyricsSection[] = [];
  let current: ParsedLyricsSection | null = null;
  let sawHeading = false;

  for (const raw of rawLines) {
    const heading = parseLyricsHeading(raw);
    if (heading) {
      sawHeading = true;
      current = { type: heading.type, name: heading.name, lines: [] };
      sections.push(current);
      continue;
    }

    const line = stripInlineSectionPrefix(raw);
    if (!line) continue;

    if (!current) {
      current = { type: "verse", name: "Verse 1", lines: [] };
      sections.push(current);
    }

    current.lines.push(line);
  }

  if (!sawHeading) {
    const flat = sections.flatMap((s) => s.lines);
    return templateSectionsFromFlatLines(flat, genre);
  }

  // Drop empty sections (can happen with back-to-back headings).
  return sections.filter((s) => s.lines.length > 0);
}

function moodStyles(mood: Mood) {
  switch (mood) {
    case "nostalgic":
      return ["nostalgic", "warm", "reflective", "bittersweet", "emotional"];
    case "hype":
      return ["high energy", "anthemic", "uplifting", "punchy", "dynamic"];
    case "romantic":
      return ["romantic", "tender", "intimate", "soft", "heartfelt"];
  }
}

function genreStyles(genre: Genre) {
  switch (genre) {
    case "afrobeat":
      return [
        "afrobeat",
        "afropop",
        "syncopated drums",
        "bright guitars",
        "warm bass",
      ];
    case "rap":
      return ["hip hop", "trap", "punchy drums", "808 bass", "tight hi-hats"];
    case "rnb":
      return [
        "R&B",
        "smooth groove",
        "lush chords",
        "warm bassline",
        "tight drums",
      ];
    case "soul":
      return [
        "soul",
        "live band feel",
        "warm horns",
        "gospel-tinged chords",
        "human groove",
      ];
  }
}

function sectionLocalStyles(type: LyricsSectionType, genre: Genre, mood: Mood) {
  const moodHints =
    mood === "hype"
      ? ["bigger drums", "more energy"]
      : mood === "romantic"
        ? ["softer dynamics", "intimate"]
        : ["warm", "gentle build"];

  switch (type) {
    case "intro":
      return {
        positive: ["intro build", "establish groove", ...moodHints],
        negative: ["monotone narration", "spoken word"],
      };
    case "verse":
      return {
        positive: [
          "storytelling",
          "clear lead vocal melody",
          "groove locked",
          ...moodHints,
        ],
        negative: ["spoken word", "robotic", "podcast"],
      };
    case "chorus":
      return {
        positive: [
          "catchy hook",
          "anthemic chorus",
          "lift in energy",
          "strong melody",
        ],
        negative: ["flat dynamics", "monotone"],
      };
    case "bridge":
      return {
        positive: [
          "contrast section",
          "harmonic shift",
          "breakdown then build",
          ...moodHints,
        ],
        negative: ["no change", "static loop"],
      };
    case "outro":
      return {
        positive: ["resolution", "final emotional lift", "tasteful ending"],
        negative: ["abrupt stop", "spoken word"],
      };
    case "prechorus":
      return {
        positive: ["build tension", "riser energy", "pre-chorus lift"],
        negative: ["drop immediately"],
      };
    case "refrain":
      return {
        positive: ["memorable refrain", "repeatable motif", "singable"],
        negative: ["monotone"],
      };
    default:
      return {
        positive: ["musical phrasing", ...moodHints],
        negative: ["spoken word"],
      };
  }
}

function durationMsForMusicSection(
  type: LyricsSectionType,
  lines: string[],
  genre: Genre,
) {
  const perLineMs =
    genre === "rap"
      ? 1050
      : genre === "afrobeat"
        ? 1350
        : genre === "rnb"
          ? 1600
          : 1700;
  const baseMs =
    type === "intro" || type === "outro"
      ? 6000
      : type === "chorus"
        ? 12000
        : type === "bridge"
          ? 9000
          : 14000;
  const computed = baseMs + lines.length * perLineMs;
  const rounded = Math.round(computed / 1000) * 1000;
  return Math.max(3000, Math.min(120000, rounded));
}

function scaleSectionDurationsToMaxTotal(
  sections: ElevenMusicCompositionPlan["sections"],
  maxTotalMs: number,
) {
  const minSectionMs = 3000;
  let total = sections.reduce((sum, s) => sum + s.durationMs, 0);
  if (total <= maxTotalMs) return sections;

  const factor = maxTotalMs / total;
  for (const s of sections) {
    const scaled = Math.round((s.durationMs * factor) / 1000) * 1000;
    s.durationMs = Math.max(minSectionMs, scaled);
  }

  total = sections.reduce((sum, s) => sum + s.durationMs, 0);
  // If mins prevented enough scaling, reduce the longest sections by 1s steps.
  while (total > maxTotalMs) {
    const candidate = sections
      .filter((s) => s.durationMs > minSectionMs)
      .sort((a, b) => b.durationMs - a.durationMs)[0];
    if (!candidate) break;
    candidate.durationMs -= 1000;
    total -= 1000;
  }

  return sections;
}

function buildElevenMusicCompositionPlan({
  lyricsText,
  genre,
  mood,
}: {
  lyricsText: string;
  genre: Genre;
  mood: Mood;
}): ElevenMusicCompositionPlan {
  const parsedSections = parseLyricsForMusicPlan(lyricsText, genre);
  if (parsedSections.length === 0) {
    throw new Error("No usable lyric lines found to build a composition plan.");
  }

  const positiveGlobal = [
    ...genreStyles(genre),
    ...moodStyles(mood),
    "sung vocals",
    "clear melody",
    "musical phrasing",
    "modern production",
  ];

  const negativeGlobal = [
    "spoken word",
    "robotic text-to-speech",
    "podcast",
    "monotone narration",
    "a cappella",
    "no vocals",
  ];

  const sections: ElevenMusicCompositionPlan["sections"] = parsedSections.map(
    (s) => {
      const local = sectionLocalStyles(s.type, genre, mood);
      const lines = s.lines
        .flatMap((l) => splitLineMaxChars(l, 200))
        .slice(0, 80);
      return {
        sectionName: s.name,
        positiveLocalStyles: local.positive,
        negativeLocalStyles: local.negative,
        durationMs: durationMsForMusicSection(s.type, lines, genre),
        lines,
      };
    },
  );

  // Cap total generation length to keep latency/cost sane.
  scaleSectionDurationsToMaxTotal(sections, 180_000);

  return {
    positiveGlobalStyles: Array.from(new Set(positiveGlobal)).slice(0, 32),
    negativeGlobalStyles: Array.from(new Set(negativeGlobal)).slice(0, 32),
    sections,
  };
}

/**
 * Sanitize text to avoid ElevenLabs ToS violations.
 * Removes relationship terms that trigger false positives.
 */
function sanitizeForElevenLabs(text: string): string {
  // Replace relationship terms that trigger ToS with neutral alternatives
  return text
    .replace(/\b(girlfriend|boyfriend)\b/gi, "partner")
    .replace(/\b(wife|husband)\b/gi, "spouse")
    .replace(/\b(lover)\b/gi, "beloved")
    .replace(/\b(baby|babe)\b/gi, "darling")
    .replace(/\b(sexy|sensual)\b/gi, "romantic")
    .replace(/\b(hot|steamy)\b/gi, "passionate");
}

/**
 * Build a rich music generation prompt from memories, genre, and mood.
 * This creates a descriptive prompt that guides the music generation.
 */
function buildMusicPrompt(memories: any, genre: Genre, mood: Mood): string {
  const parts: string[] = [];

  // Base style description
  const genreDescriptions: Record<Genre, string> = {
    afrobeat:
      "upbeat Afrobeat with rhythmic percussion, melodic guitars, and infectious groove",
    rap: "modern hip-hop with punchy drums, deep bass, and confident flow",
    rnb: "smooth R&B with soulful vocals, lush harmonies, and emotional depth",
    soul: "classic soul with warm organ, brass accents, and heartfelt delivery",
  };

  const moodDescriptions: Record<Mood, string> = {
    nostalgic: "warm nostalgic feeling with bittersweet undertones",
    hype: "high-energy celebration with infectious excitement",
    romantic: "tender romantic atmosphere with intimate expression",
  };

  parts.push(
    `Create a ${genreDescriptions[genre] || genre} song, featuring ${moodDescriptions[mood] || mood}.`,
  );

  // Add context from memories if available, but describe themes abstractly
  if (memories) {
    if (memories.occasion) {
      const sanitizedOccasion = sanitizeForElevenLabs(
        String(memories.occasion),
      );
      parts.push(`The theme celebrates: ${sanitizedOccasion}.`);
    }
    if (memories.keyMemories && Array.isArray(memories.keyMemories)) {
      const sanitizedMemories = memories.keyMemories
        .slice(0, 3)
        .map((m: string) => sanitizeForElevenLabs(m))
        .join(", ");
      if (sanitizedMemories) {
        parts.push(`The lyrics reference themes of: ${sanitizedMemories}.`);
      }
    }
    if (memories.emotionalTone) {
      const sanitizedTone = sanitizeForElevenLabs(
        String(memories.emotionalTone),
      );
      parts.push(`Emotional tone: ${sanitizedTone}.`);
    }
  }

  parts.push(
    "The vocals should be warm, expressive, and emotionally authentic.",
  );
  parts.push("Include professional production with full instrumentation.");

  return parts.join(" ");
}

/**
 * Generate music using ElevenLabs SDK with composition plan.
 * This creates actual sung music, not TTS.
 */
async function generateMusicWithElevenLabsSDK(
  prompt: string,
  lyrics: string,
  outPath: string,
  durationSeconds = 120,
) {
  if (!workerEnv.ELEVENLABS_API_KEY) {
    throw new Error("Missing ELEVENLABS_API_KEY (required for Eleven Music).");
  }

  const elevenlabs = new ElevenLabsClient({
    apiKey: workerEnv.ELEVENLABS_API_KEY,
  });

  // Clean lyrics - remove section headers that shouldn't be sung
  const cleanedLyrics = stripSectionHeaders(lyrics);

  // Sanitize prompt and lyrics to avoid ToS violations
  const sanitizedPrompt = sanitizeForElevenLabs(prompt);
  const sanitizedLyrics = sanitizeForElevenLabs(cleanedLyrics);

  // Build the full prompt including sanitized lyrics
  const fullPrompt = `${sanitizedPrompt}\n\nLyrics:\n${sanitizedLyrics}`;

  console.log("[ElevenLabs Music] Generating composition plan...");
  console.log(`[ElevenLabs Music] Full prompt: ${fullPrompt.slice(0, 300)}...`);

  // Step 1: Generate a composition plan from the prompt
  const compositionPlan = await elevenlabs.music.compositionPlan.create({
    prompt: fullPrompt,
    musicLengthMs: durationSeconds * 1000,
  });

  console.log(
    "[ElevenLabs Music] Composition plan created, composing music...",
  );

  // Step 2: Generate music from the composition plan
  const composition = await elevenlabs.music.compose({
    compositionPlan,
  });

  // The composition should contain audio data
  if (!composition) {
    throw new Error("ElevenLabs Music returned empty composition.");
  }

  // Handle different response formats
  if (typeof composition === "object" && "audio" in composition) {
    const audioData = (composition as any).audio;
    if (typeof audioData === "string") {
      // Base64 encoded audio
      const buf = Buffer.from(audioData, "base64");
      await writeFile(outPath, buf);
      return;
    }
    if (Buffer.isBuffer(audioData)) {
      await writeFile(outPath, audioData);
      return;
    }
  }

  // If it's a readable stream or async iterable, collect it
  if (
    composition &&
    typeof (composition as any)[Symbol.asyncIterator] === "function"
  ) {
    const chunks: Buffer[] = [];
    for await (const chunk of composition as unknown as AsyncIterable<Uint8Array>) {
      chunks.push(Buffer.from(chunk));
    }
    const buf = Buffer.concat(chunks);
    if (buf.length === 0) {
      throw new Error("ElevenLabs Music returned empty audio stream.");
    }
    await writeFile(outPath, buf);
    return;
  }

  // If composition is already a buffer or similar
  if (Buffer.isBuffer(composition)) {
    await writeFile(outPath, composition);
    return;
  }

  // Try to get the audio from various possible properties
  const audioBlob =
    (composition as any)?.audio_base64 ??
    (composition as any)?.audioBase64 ??
    (composition as any)?.data;

  if (typeof audioBlob === "string" && audioBlob.length > 0) {
    const buf = Buffer.from(audioBlob, "base64");
    await writeFile(outPath, buf);
    return;
  }

  throw new Error(
    `ElevenLabs Music returned unexpected format: ${JSON.stringify(composition).slice(0, 500)}`,
  );
}

/**
 * Legacy function for backward compatibility - now uses SDK internally
 */
async function composeElevenMusicFromPlan(
  plan: ElevenMusicCompositionPlan,
  outPath: string,
) {
  if (!workerEnv.ELEVENLABS_API_KEY) {
    throw new Error("Missing ELEVENLABS_API_KEY (required for Eleven Music).");
  }

  const elevenlabs = new ElevenLabsClient({
    apiKey: workerEnv.ELEVENLABS_API_KEY,
  });

  // Calculate total duration from plan sections
  const musicLengthMs = Math.max(60000, totalMusicLengthMs(plan));
  console.log(
    `[ElevenLabs Music] Composing from plan using SDK (${musicLengthMs}ms)...`,
  );

  try {
    // Try using the SDK's compose method with the plan and explicit duration
    const composition = await elevenlabs.music.compose({
      compositionPlan: plan as any,
      musicLengthMs,
    });

    // Handle the response
    if (
      composition &&
      typeof (composition as any)[Symbol.asyncIterator] === "function"
    ) {
      const chunks: Buffer[] = [];
      for await (const chunk of composition as unknown as AsyncIterable<Uint8Array>) {
        chunks.push(Buffer.from(chunk));
      }
      const buf = Buffer.concat(chunks);
      if (buf.length > 0) {
        await writeFile(outPath, buf);
        return;
      }
    }

    if (Buffer.isBuffer(composition)) {
      await writeFile(outPath, composition);
      return;
    }

    const audioData =
      (composition as any)?.audio ?? (composition as any)?.audio_base64;
    if (typeof audioData === "string" && audioData.length > 0) {
      const buf = Buffer.from(audioData, "base64");
      await writeFile(outPath, buf);
      return;
    }

    throw new Error("SDK compose returned unexpected format");
  } catch (sdkErr) {
    console.log(
      "[ElevenLabs Music] SDK compose failed, trying REST API fallback...",
    );

    // Fallback to REST API
    const musicLengthMs = totalMusicLengthMs(plan);
    const wirePlan = toWireCompositionPlan(plan);

    const attempts: Array<{ url: string; body: unknown }> = [
      {
        url: "https://api.elevenlabs.io/v1/music/compose",
        body: { compositionPlan: plan, musicLengthMs },
      },
      {
        url: "https://api.elevenlabs.io/v1/music/compose",
        body: { composition_plan: wirePlan, music_length_ms: musicLengthMs },
      },
    ];

    const errors: string[] = [(sdkErr as Error).message];

    for (const attempt of attempts) {
      const res = await fetch(attempt.url, {
        method: "POST",
        headers: {
          "xi-api-key": workerEnv.ELEVENLABS_API_KEY,
          "content-type": "application/json",
          accept: "audio/mpeg",
        },
        body: JSON.stringify(attempt.body),
      });

      if (res.ok) {
        const contentType = res.headers.get("content-type") ?? "";
        if (contentType.includes("application/json")) {
          const json = (await res.json().catch(() => null)) as any;
          const audioString =
            json?.audio_base64 ?? json?.audioBase64 ?? json?.audio;
          if (typeof audioString === "string" && audioString.length > 0) {
            const buf = Buffer.from(audioString, "base64");
            if (buf.length > 0) {
              await writeFile(outPath, buf);
              return;
            }
          }
        } else {
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length > 0) {
            await writeFile(outPath, buf);
            return;
          }
        }
      }

      const text = await res.text().catch(() => "");
      errors.push(`${attempt.url} (${res.status}): ${text.slice(0, 200)}`);

      if ([401, 403, 429].includes(res.status)) {
        throw new Error(
          `Eleven Music auth/rate error (${res.status}): ${text.slice(0, 200)}`,
        );
      }
    }

    throw new Error(`Eleven Music failed:\n- ${errors.join("\n- ")}`);
  }
}

function stripSectionHeaders(lyricsText: string) {
  const lines = lyricsText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim());

  const out: string[] = [];

  for (const line of lines) {
    if (!line) continue;

    // Common lyric section markers that sound terrible when spoken by TTS.
    const normalized = line
      .replace(/^[\[(]+/g, "")
      .replace(/[\])]+$/g, "")
      .trim()
      .toLowerCase();

    if (
      normalized === "intro" ||
      normalized === "outro" ||
      normalized === "hook" ||
      normalized === "chorus" ||
      normalized === "bridge" ||
      normalized === "verse" ||
      /^verse\s*\d+$/.test(normalized) ||
      /^hook\s*\d+$/.test(normalized) ||
      /^chorus\s*\d+$/.test(normalized) ||
      /^bridge\s*\d+$/.test(normalized) ||
      /^intro\s*\d+$/.test(normalized) ||
      /^outro\s*\d+$/.test(normalized) ||
      /^pre-?chorus\s*\d*$/.test(normalized) ||
      /^refrain\s*\d*$/.test(normalized) ||
      /^[=*_\-]{3,}$/.test(normalized)
    ) {
      continue;
    }

    // Also skip labels like "Verse 1:" / "Hook:".
    if (/^(intro|outro|hook|chorus|bridge|verse)\s*\d*\s*:\s*$/i.test(line)) {
      continue;
    }

    // Strip inline section prefixes like "Verse 1: <lyrics...>"
    const stripped = line
      .replace(
        /^\s*[\[(]?\s*(intro|outro|hook|chorus|bridge|verse|pre-?chorus|refrain)\s*\d*\s*[\])]?[\s:.\-–—]+\s*/i,
        "",
      )
      .trim();

    if (!stripped) continue;
    out.push(stripped);
  }

  return out.join("\n").trim();
}

function lyricChunksForTts(lyricsText: string, genre: Genre) {
  const cleaned = stripSectionHeaders(lyricsText);
  const lines = cleaned
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  // Keep API calls manageable; merge short lines into chunks.
  const baseMaxWords = genre === "rap" ? 26 : 20;
  const baseMaxChars = 220;
  const maxChunks = 24;

  function chunkWithLimits(maxWords: number, maxChars: number) {
    const chunks: string[] = [];
    let current: string[] = [];
    let currentWords = 0;
    let currentChars = 0;

    function flush() {
      if (current.length === 0) return;
      chunks.push(current.join("\n").trim());
      current = [];
      currentWords = 0;
      currentChars = 0;
    }

    for (const line of lines) {
      const words = line.split(/\s+/).filter(Boolean).length;
      const nextChars = currentChars + (current.length ? 1 : 0) + line.length;
      if (
        current.length > 0 &&
        (currentWords + words > maxWords || nextChars > maxChars)
      ) {
        flush();
      }

      current.push(line);
      currentWords += words;
      currentChars = nextChars;
    }

    flush();
    return chunks;
  }

  let maxWords = baseMaxWords;
  let maxChars = baseMaxChars;
  let chunks = chunkWithLimits(maxWords, maxChars);
  for (let i = 0; i < 3 && chunks.length > maxChunks; i++) {
    maxWords = Math.round(maxWords * 1.35);
    maxChars = Math.round(maxChars * 1.35);
    chunks = chunkWithLimits(maxWords, maxChars);
  }

  return chunks.length > maxChunks ? chunks.slice(0, maxChunks) : chunks;
}

function defaultBpmForBeat(beatId: string, genre: Genre) {
  // These are reasonable defaults for the built-in beat IDs.
  if (beatId === "rap-001") return 140;
  if (beatId === "afrobeat-001") return 104;
  if (beatId === "rnb-001") return 92;
  if (beatId === "soul-001") return 86;

  // Fallback by genre.
  switch (genre) {
    case "rap":
      return 140;
    case "afrobeat":
      return 104;
    case "rnb":
      return 92;
    case "soul":
      return 86;
  }
}

function planChunkDurationSec(
  chunk: string,
  bpm: number,
  genre: Genre,
): number {
  const barSec = (60 / bpm) * 4;
  const words = chunk.split(/\s+/).filter(Boolean).length;

  // Approx words/sec for the "performance" (still TTS, but we allocate musically).
  const wps = genre === "rap" ? 2.9 : genre === "afrobeat" ? 2.5 : 2.2;
  const approx = Math.max(1.6, words / wps + 0.6);

  // Snap up to a bar boundary to keep phrasing musical.
  const bars = Math.min(12, Math.max(1, Math.ceil(approx / barSec)));
  return bars * barSec;
}

async function synthesizeSpeech(text: string, outPath: string, genre: Genre) {
  if (!workerEnv.ELEVENLABS_API_KEY || !workerEnv.ELEVENLABS_VOICE_ID) {
    throw new Error("Missing ELEVENLABS_API_KEY / ELEVENLABS_VOICE_ID.");
  }

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${workerEnv.ELEVENLABS_VOICE_ID}`;
  const stability = genre === "rap" ? 0.28 : genre === "afrobeat" ? 0.35 : 0.4;
  const similarityBoost = genre === "rap" ? 0.85 : 0.75;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": workerEnv.ELEVENLABS_API_KEY,
      "content-type": "application/json",
      accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text,
      model_id: "eleven_multilingual_v2",
      voice_settings: { stability, similarity_boost: similarityBoost },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `ElevenLabs TTS failed (${res.status}): ${errText.slice(0, 200)}`,
    );
  }

  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(outPath, buf);
}

async function renderVocalTrack({
  lyricsText,
  genre,
  beatId,
  workdir,
}: {
  lyricsText: string;
  genre: Genre;
  beatId: string;
  workdir: string;
}) {
  const bpm = defaultBpmForBeat(beatId, genre);
  const barSec = (60 / bpm) * 4;
  const introBars = genre === "rap" ? 2 : 4;
  const introSec = introBars * barSec;

  const chunks = lyricChunksForTts(lyricsText, genre);
  if (chunks.length === 0) {
    throw new Error(
      "Lyrics are empty after cleaning (did you only have section headings?).",
    );
  }

  const segmentPaths: string[] = [];
  let durationSec = 0;

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i]!;
    const targetSec = planChunkDurationSec(chunk, bpm, genre);

    const ttsPath = join(workdir, `tts-${String(i).padStart(2, "0")}.mp3`);
    const segPath = join(workdir, `seg-${String(i).padStart(2, "0")}.wav`);

    // Keep it from sounding like a robot reading headings: add a little punctuation.
    const ttsText =
      chunk.replace(/\s+$/g, "") + (/[.!?]$/.test(chunk) ? "" : ".");
    await synthesizeSpeech(ttsText, ttsPath, genre);

    // Stretch/pad each chunk into a musical "bar-aligned" segment.
    // We intentionally avoid heavy atempo/pitch tricks here; the musical feel comes from
    // bar snapping + beat loop + mix effects later.
    const fadeOutStart = Math.max(0, targetSec - 0.06);
    await runFfmpeg([
      "-y",
      "-i",
      ttsPath,
      "-filter:a",
      [
        "aresample=44100",
        "apad",
        `atrim=duration=${targetSec.toFixed(3)}`,
        "afade=t=in:st=0:d=0.02",
        `afade=t=out:st=${fadeOutStart.toFixed(3)}:d=0.06`,
      ].join(","),
      "-ac",
      "1",
      "-c:a",
      "pcm_s16le",
      segPath,
    ]);

    segmentPaths.push(segPath);
    durationSec += targetSec;
  }

  // Concatenate segments into one vocal track.
  const concatListPath = join(workdir, "vocal-concat.txt");
  await writeFile(
    concatListPath,
    segmentPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join("\n"),
    "utf8",
  );

  const vocalPath = join(workdir, "vocal.wav");
  await runFfmpeg([
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    concatListPath,
    "-c:a",
    "pcm_s16le",
    vocalPath,
  ]);

  return { vocalPath, durationSec, introSec, bpm };
}

async function mixAudio({
  beatPath,
  vocalPath,
  outPath,
  introSec,
  durationSec,
  bpm,
  genre,
}: {
  beatPath: string;
  vocalPath: string;
  outPath: string;
  introSec: number;
  durationSec: number;
  bpm: number;
  genre: Genre;
}) {
  const outroBars = genre === "rap" ? 2 : 4;
  const barSec = (60 / bpm) * 4;
  const totalSec = introSec + durationSec + outroBars * barSec;
  const introMs = Math.round(introSec * 1000);

  const harmonyUp = 2 ** (3 / 12); // +3 semitones
  const harmonyDown = 2 ** (-5 / 12); // -5 semitones

  // Loop beat to cover the whole song. Mix in a "music-like" vocal chain (EQ/comp/reverb + subtle harmonies).
  await runFfmpeg([
    "-y",
    "-stream_loop",
    "-1",
    "-i",
    beatPath,
    "-i",
    vocalPath,
    "-t",
    totalSec.toFixed(3),
    "-filter_complex",
    [
      // Beat bed
      "[0:a]aresample=44100,highpass=f=30,lowpass=f=16000,volume=0.85[beat]",

      // Lead vocal (delayed to start after intro bars)
      `[1:a]aresample=44100,adelay=${introMs}|${introMs},highpass=f=120,acompressor=threshold=-20dB:ratio=4:attack=10:release=220,volume=1.25[vlead]`,

      // Add two subtle harmony layers (pitch-shifted speech is not "singing", but it helps it feel like a track)
      "[vlead]asplit=3[v0][v1][v2]",
      `[v1]asetrate=44100*${harmonyUp.toFixed(6)},atempo=${(1 / harmonyUp).toFixed(6)},aresample=44100,volume=0.22[vhi]`,
      `[v2]asetrate=44100*${harmonyDown.toFixed(6)},atempo=${(1 / harmonyDown).toFixed(6)},aresample=44100,volume=0.18[vlo]`,
      "[v0][vhi][vlo]amix=inputs=3:duration=longest:dropout_transition=2[vstack]",

      // Space + polish
      genre === "rap"
        ? "[vstack]aecho=0.7:0.75:80|140:0.10|0.08[vocal]"
        : "[vstack]chorus=0.35:0.45:40|55:0.40|0.30:0.25|0.18:1.6|2.2:0.25|0.30,aecho=0.8:0.88:70|120:0.25|0.18,vibrato=f=5.5:d=0.03[vocal]",

      // Duck beat slightly under vocals (if filter is available). If not, the mix still works.
      "[beat][vocal]sidechaincompress=threshold=0.08:ratio=8:attack=15:release=240[ducked]",

      // Final mix + limiter
      "[ducked][vocal]amix=inputs=2:duration=longest:dropout_transition=2,alimiter=limit=0.97[out]",
    ].join(";"),
    "-map",
    "[out]",
    "-c:a",
    "libmp3lame",
    "-b:a",
    "192k",
    outPath,
  ]);
}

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

  if (lyrics) {
    prompt += `\n\nLyrics to set to music:\n${lyrics}`;
  }

  return prompt;
}

async function generateCompositionPlanViaAPI(
  memories: any,
  genre: string,
  mood: string,
  lyrics: string | null,
  musicLengthMs = 120000,
): Promise<ElevenMusicCompositionPlan | null> {
  if (!workerEnv.ELEVENLABS_API_KEY) return null;

  const prompt = buildCompositionPrompt(memories, genre, mood, lyrics);

  // Try multiple endpoint variations (ElevenLabs API evolves)
  const endpoints = [
    {
      url: "https://api.elevenlabs.io/v1/music/composition-plan",
      snakeCase: true,
    },
    {
      url: "https://api.elevenlabs.io/v1/music/compositionPlan",
      snakeCase: false,
    },
  ];

  for (const { url, snakeCase } of endpoints) {
    try {
      const body = snakeCase
        ? { prompt, music_length_ms: musicLengthMs }
        : { prompt, musicLengthMs };

      const res = await fetch(url, {
        method: "POST",
        headers: {
          "xi-api-key": workerEnv.ELEVENLABS_API_KEY,
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const planData = (await res.json()) as any;
        // Normalize to our internal format
        return normalizeCompositionPlan(planData);
      }

      // Skip 404s (endpoint doesn't exist), continue to next
      if (res.status === 404) continue;

      // Auth/rate limit errors - don't retry
      if ([401, 403, 429].includes(res.status)) {
        const errText = await res.text().catch(() => "");
        throw new Error(
          `ElevenLabs API error (${res.status}): ${errText.slice(0, 200)}`,
        );
      }
    } catch (err) {
      // Re-throw auth errors, continue on others
      if (
        err instanceof Error &&
        err.message.includes("ElevenLabs API error")
      ) {
        throw err;
      }
      continue;
    }
  }

  return null;
}

function normalizeCompositionPlan(planData: any): ElevenMusicCompositionPlan {
  // Handle both snake_case and camelCase responses from ElevenLabs
  const positiveGlobal =
    planData.positiveGlobalStyles || planData.positive_global_styles || [];
  const negativeGlobal =
    planData.negativeGlobalStyles || planData.negative_global_styles || [];

  const rawSections = planData.sections || [];
  const sections = rawSections.map((s: any) => ({
    sectionName: s.sectionName || s.section_name || "Section",
    positiveLocalStyles: s.positiveLocalStyles || s.positive_local_styles || [],
    negativeLocalStyles: s.negativeLocalStyles || s.negative_local_styles || [],
    durationMs: s.durationMs || s.duration_ms || 10000,
    lines: s.lines || [],
  }));

  return {
    positiveGlobalStyles: positiveGlobal,
    negativeGlobalStyles: negativeGlobal,
    sections,
  };
}

export async function processGenerateAudio(songId: string) {
  const { data: song, error } = await supabaseAdmin
    .from("songs")
    .select(
      "id,user_id,genre,mood,beat_id,selected_lyrics,composition_plan,memory_object",
    )
    .eq("id", songId)
    .single();

  if (error || !song) throw new Error("Song not found.");

  const genre = song.genre as Genre;
  const mood = song.mood as Mood;
  const memories = song.memory_object as any;
  const storedPlan = song.composition_plan as ElevenMusicCompositionPlan | null;

  const selected = song.selected_lyrics as any;
  const lyricsText =
    typeof selected?.lyrics === "string" ? selected.lyrics : null;
  if (!lyricsText) throw new Error("Missing selected lyrics text.");

  const workdir = join(tmpdir(), `harmonygift-${songId}-${nanoid(6)}`);
  await mkdir(workdir, { recursive: true });

  const outPath = join(workdir, "final.mp3");

  const preferElevenMusic = process.env.ELEVEN_MUSIC_ENABLED !== "false";

  if (preferElevenMusic && workerEnv.ELEVENLABS_API_KEY) {
    try {
      // Build a rich prompt from memories, genre, and mood
      const prompt = buildMusicPrompt(memories, genre, mood);

      console.log(
        `[Audio] Generating music with ElevenLabs SDK for song ${songId}`,
      );
      console.log(`[Audio] Prompt: ${prompt.slice(0, 200)}...`);
      console.log(`[Audio] Lyrics length: ${lyricsText.length} chars`);

      // Use the new SDK-based music generation which:
      // 1. Creates a composition plan from prompt
      // 2. Generates actual sung music (not TTS)
      await generateMusicWithElevenLabsSDK(prompt, lyricsText, outPath, 120);

      console.log(`[Audio] ElevenLabs Music SDK succeeded for song ${songId}`);
    } catch (err) {
      console.error(`[Audio] ElevenLabs Music SDK failed:`, err);

      // Try legacy composition plan approach as fallback
      try {
        console.log(`[Audio] Attempting legacy composition plan approach...`);

        let plan: ElevenMusicCompositionPlan;

        if (storedPlan && storedPlan.sections?.length > 0) {
          plan = normalizeCompositionPlan(storedPlan);
        } else {
          // Try to generate via ElevenLabs API
          const apiPlan = await generateCompositionPlanViaAPI(
            memories,
            genre,
            mood,
            lyricsText,
          );
          if (apiPlan && apiPlan.sections?.length > 0) {
            plan = apiPlan;
            // Store for future reference
            await supabaseAdmin
              .from("songs")
              .update({ composition_plan: plan })
              .eq("id", songId);
          } else {
            // Fall back to local plan builder
            plan = buildElevenMusicCompositionPlan({ lyricsText, genre, mood });
          }
        }

        await composeElevenMusicFromPlan(plan, outPath);
        console.log(`[Audio] Legacy composition plan approach succeeded`);
      } catch (planErr) {
        console.error(`[Audio] Legacy composition plan also failed:`, planErr);

        // Fall back to beat+TTS pipeline if configured.
        if (!workerEnv.ELEVENLABS_VOICE_ID) {
          throw planErr instanceof Error ? planErr : new Error(String(planErr));
        }

        console.log(`[Audio] Falling back to beat+TTS pipeline...`);

        const beatId =
          (song.beat_id as string | null) ?? defaultBeatForGenre(genre);
        if (!beatId) {
          throw new Error("Missing beat_id and no default beat for genre.");
        }

        const beatPath = join(workdir, "beat.mp3");
        await getBeatFile(beatId, beatPath);

        // If you uploaded placeholder beats, the result will sound like pure TTS. Fail fast with a clear message.
        const maxVol = await getMaxVolumeDb(beatPath).catch(() => null);
        if (
          maxVol === Number.NEGATIVE_INFINITY ||
          (typeof maxVol === "number" && maxVol < -45)
        ) {
          throw new Error(
            "Beat audio looks silent/near-silent. Did you upload placeholder beats? Upload real MP3 beats to R2 under beats/<id>.mp3.",
          );
        }

        const { vocalPath, durationSec, introSec, bpm } =
          await renderVocalTrack({
            lyricsText,
            genre,
            beatId,
            workdir,
          });

        await mixAudio({
          beatPath,
          vocalPath,
          outPath,
          introSec,
          durationSec,
          bpm,
          genre,
        });
      }
    }
  } else {
    const beatId =
      (song.beat_id as string | null) ?? defaultBeatForGenre(genre);
    if (!beatId) {
      throw new Error("Missing beat_id and no default beat for genre.");
    }

    const beatPath = join(workdir, "beat.mp3");
    await getBeatFile(beatId, beatPath);

    // If you uploaded placeholder beats, the result will sound like pure TTS. Fail fast with a clear message.
    const maxVol = await getMaxVolumeDb(beatPath).catch(() => null);
    if (
      maxVol === Number.NEGATIVE_INFINITY ||
      (typeof maxVol === "number" && maxVol < -45)
    ) {
      throw new Error(
        "Beat audio looks silent/near-silent. Did you upload placeholder beats? Upload real MP3 beats to R2 under beats/<id>.mp3.",
      );
    }

    const { vocalPath, durationSec, introSec, bpm } = await renderVocalTrack({
      lyricsText,
      genre,
      beatId,
      workdir,
    });

    await mixAudio({
      beatPath,
      vocalPath,
      outPath,
      introSec,
      durationSec,
      bpm,
      genre,
    });
  }

  const r2 = getR2Client();
  const bucket = getR2Bucket();
  const key = `songs/${songId}/final.mp3`;
  const buf = await readFile(outPath);

  await r2.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buf,
      ContentType: "audio/mpeg",
    }),
  );

  const audioUrl = `${getR2PublicUrl()}/${key}`;
  await supabaseAdmin
    .from("songs")
    .update({ audio_url: audioUrl, status: "delivered" })
    .eq("id", songId);

  const { count } = await supabaseAdmin
    .from("activity")
    .select("id", { count: "exact", head: true })
    .eq("song_id", songId)
    .eq("type", "song_delivered");

  if ((count ?? 0) === 0) {
    await supabaseAdmin.from("activity").insert({
      user_id: song.user_id,
      song_id: songId,
      type: "song_delivered",
      metadata: { audioReadyAt: new Date().toISOString() },
    });
  }
}

function defaultBeatForGenre(genre: Genre) {
  switch (genre) {
    case "afrobeat":
      return "afrobeat-001";
    case "rap":
      return "rap-001";
    case "rnb":
      return "rnb-001";
    case "soul":
      return "soul-001";
    default:
      return null;
  }
}
