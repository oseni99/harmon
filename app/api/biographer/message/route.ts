import OpenAI from "openai";
import { requireAuthContext } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import { json, jsonError } from "@/lib/api/response";

export const runtime = "nodejs";

type StoredMessage = {
  role: "harmony" | "user";
  content: string;
  createdAt: string;
};

type MemoryObject = {
  recipientName?: string;
  occasionLabel?: string;
  relationship?: string;
  memories?: Array<{ text: string; tags?: string[]; traits?: string[] }>;
  traits?: string[];
  tags?: string[];
};

const STARTER_REPLY =
  "Hey there. I'm Harmony, and I'm here to help you create something really special. Before we make any music, I want to hear the story. Let's start simple — who is this song for?";

const SYSTEM_PROMPT = `You are Harmony, an empathetic biographer helping a user create a personalized gift song.

Rules:
- Respond warmly and empathetically, like a close friend who really listens.
- Ask ONLY ONE follow-up question per response (never multiple questions).
- Probe for sensory details and specific moments (avoid generic prompts).
- After each user message, return JSON ONLY in this exact shape:

{
  "reply": "string",
  "extracted": {
    "memory": "string | null",
    "tags": ["string"],
    "traits": ["string"],
    "recipientName": "string | null",
    "occasionLabel": "string | null",
    "relationship": "string | null"
  }
}

Extraction guidance:
- "memory" should be a single, concise memory if one is present, else null.
- "tags" are emotional tags like devotion, nostalgia, protection, etc.
- "traits" are personality traits of the recipient.
- If the user reveals who the song is for / the occasion / relationship, populate those fields.
`;

function safeParseModelJson(text: string) {
  const cleaned = text
    .replace(/```json\s*/g, "")
    .replace(/```\s*/g, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model did not return JSON.");
  }
  return JSON.parse(cleaned.slice(start, end + 1)) as {
    reply: string;
    extracted: {
      memory: string | null;
      tags: string[];
      traits: string[];
      recipientName: string | null;
      occasionLabel: string | null;
      relationship: string | null;
    };
  };
}

function uniqStrings(values: unknown[]) {
  const out: string[] = [];
  for (const v of values) {
    if (typeof v !== "string") continue;
    const s = v.trim();
    if (!s) continue;
    if (!out.includes(s)) out.push(s);
  }
  return out;
}

export async function POST(req: Request) {
  const admin = getSupabaseAdminClient();
  const { OPENAI_API_KEY, OPENAI_MODEL } = getServerEnv();

  const { supabaseUserId } = await requireAuthContext().catch(() => {
    return Promise.reject(new Error("Unauthorized"));
  });

  const body = (await req.json().catch(() => ({}))) as {
    sessionId?: string;
    message?: string;
    name?: string;
  };
  const sessionId = body.sessionId?.trim();
  const message = body.message?.trim();
  const sessionName = body.name?.trim() || null;

  if (!sessionId) {
    const now = new Date().toISOString();
    const starterMessages: StoredMessage[] = [
      { role: "harmony", content: STARTER_REPLY, createdAt: now },
    ];

    const { data: created, error } = await admin
      .from("biographer_sessions")
      .insert({
        user_id: supabaseUserId,
        name: sessionName,
        messages: starterMessages,
        memory_object: {},
        memories_captured: 0,
        finalized: false,
      })
      .select("id")
      .single();

    if (error) {
      return jsonError("Failed to create biographer session.", 500, {
        details: error.message,
      });
    }

    await admin.from("activity").insert({
      user_id: supabaseUserId,
      song_id: null,
      type: "biographer_started",
      metadata: {},
    });

    return json({
      sessionId: created.id,
      reply: STARTER_REPLY,
      extracted: null,
      memoriesCaptured: 0,
      memoryObject: {},
    });
  }

  if (!message) {
    return jsonError("Missing message.", 400);
  }

  const { data: session, error: sessionErr } = await admin
    .from("biographer_sessions")
    .select("id,messages,memory_object,memories_captured")
    .eq("id", sessionId)
    .eq("user_id", supabaseUserId)
    .single();

  if (sessionErr) {
    return jsonError("Biographer session not found.", 404);
  }

  if (!OPENAI_API_KEY) {
    return jsonError("Missing OPENAI_API_KEY.", 501);
  }

  const storedMessages = (session.messages as StoredMessage[]) ?? [];
  const now = new Date().toISOString();

  const updatedMessages: StoredMessage[] = [
    ...storedMessages,
    { role: "user", content: message, createdAt: now },
  ];

  const memoryObject = (session.memory_object as MemoryObject) ?? {};

  const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
  const historyForModel = updatedMessages.slice(-20).map((m) => ({
    role: m.role === "user" ? ("user" as const) : ("assistant" as const),
    content: m.content,
  }));

  const result = await openai.chat.completions.create({
    model: OPENAI_MODEL || "gpt-4o",
    max_tokens: 900,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Current structured memory (JSON): ${JSON.stringify(memoryObject)}\n\nConversation so far:\n${historyForModel
          .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
          .join("\n")}\n\nLatest user message:\n${message}`,
      },
    ],
  });

  const text = (result.choices[0]?.message?.content ?? "").trim();

  let parsed: ReturnType<typeof safeParseModelJson>;
  try {
    parsed = safeParseModelJson(text);
  } catch (err) {
    const details = err instanceof Error ? err.message : "Unknown parse error";
    return jsonError("Failed to parse model response as JSON.", 502, {
      details,
      raw: text.slice(0, 500),
    });
  }

  const extracted = parsed.extracted;
  const newMemories = Array.isArray(memoryObject.memories)
    ? [...memoryObject.memories]
    : [];
  const memoryText =
    typeof extracted.memory === "string" ? extracted.memory.trim() : "";
  const hasNewMemory = memoryText.length > 0;

  if (hasNewMemory) {
    newMemories.push({
      text: memoryText,
      tags: uniqStrings(extracted.tags ?? []),
      traits: uniqStrings(extracted.traits ?? []),
    });
  }

  const mergedTraits = uniqStrings([
    ...(memoryObject.traits ?? []),
    ...(extracted.traits ?? []),
  ]);
  const mergedTags = uniqStrings([
    ...(memoryObject.tags ?? []),
    ...(extracted.tags ?? []),
  ]);

  const nextMemoryObject: MemoryObject = {
    ...memoryObject,
    recipientName: extracted.recipientName || memoryObject.recipientName,
    occasionLabel: extracted.occasionLabel || memoryObject.occasionLabel,
    relationship: extracted.relationship || memoryObject.relationship,
    memories: newMemories,
    traits: mergedTraits,
    tags: mergedTags,
  };

  const nextMemoriesCaptured =
    (session.memories_captured as number) + (hasNewMemory ? 1 : 0);

  const harmonyMessage: StoredMessage = {
    role: "harmony",
    content: parsed.reply,
    createdAt: new Date().toISOString(),
  };

  const { error: updateErr } = await admin
    .from("biographer_sessions")
    .update({
      messages: [...updatedMessages, harmonyMessage],
      memory_object: nextMemoryObject,
      memories_captured: nextMemoriesCaptured,
    })
    .eq("id", sessionId)
    .eq("user_id", supabaseUserId);

  if (updateErr) {
    return jsonError("Failed to save biographer session.", 500, {
      details: updateErr.message,
    });
  }

  return json({
    sessionId,
    reply: parsed.reply,
    extracted: extracted ?? null,
    memoriesCaptured: nextMemoriesCaptured,
    memoryObject: nextMemoryObject,
  });
}
