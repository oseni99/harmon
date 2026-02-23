import { notFound, redirect } from "next/navigation";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { GiftPageClient } from "./client";

export const runtime = "nodejs";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function GiftPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug: slugOrId } = await params;
  const admin = getSupabaseAdminClient();

  // Accept either a short slug or a UUID. If a UUID is visited, redirect to the real slug.
  if (UUID_RE.test(slugOrId)) {
    const { data: byId, error } = await admin
      .from("songs")
      .select("slug")
      .eq("id", slugOrId)
      .maybeSingle();

    if (error) {
      // eslint-disable-next-line no-console
      console.error("[GiftPage] Lookup by id failed:", error);
    }

    if (byId?.slug) {
      redirect(`/s/${byId.slug as string}`);
    }
  }

  const { data: baseSong, error: baseErr } = await admin
    .from("songs")
    .select(
      `
        id,
        title,
        slug,
        drop_at,
        creator_note,
        genre,
        mood,
        recipient:recipients(name),
        occasion:occasions(label),
        user:users(name)
      `,
    )
    .eq("slug", slugOrId)
    .maybeSingle();

  if (baseErr) {
    // eslint-disable-next-line no-console
    console.error("[GiftPage] Base query failed:", baseErr);
  }

  if (!baseSong) notFound();

  const dropAt = baseSong.drop_at ? new Date(baseSong.drop_at as string) : null;
  const locked = dropAt ? Date.now() < dropAt.getTime() : false;

  const recipientName =
    (baseSong.recipient as any)?.name ?? "Someone special";
  const occasionLabel =
    (baseSong.occasion as any)?.label ?? "A special occasion";
  const creatorName = (baseSong.user as any)?.name ?? "Someone who loves you";
  const title = baseSong.title ?? "A Song For You";

  if (locked) {
    return (
      <GiftPageClient
        slug={baseSong.slug as string}
        songId={baseSong.id as string}
        title={title}
        recipientName={recipientName}
        creatorName={creatorName}
        occasionLabel={occasionLabel}
        audioUrl={null}
        dedicationUrl={null}
        lyrics={null}
        genre={baseSong.genre as string | null}
        mood={baseSong.mood as string | null}
        memories={[]}
        traits={[]}
        photos={[]}
        locked={true}
        dropAt={dropAt?.toISOString() ?? null}
        creatorNote={baseSong.creator_note as string | null}
      />
    );
  }

  const { data: fullSong, error: fullErr } = await admin
    .from("songs")
    .select("audio_url,dedication_url,selected_lyrics,photos,memory_object")
    .eq("id", baseSong.id as string)
    .maybeSingle();

  if (fullErr) {
    // eslint-disable-next-line no-console
    console.error("[GiftPage] Full query failed:", fullErr);
  }

  // Extract memories from structured memory
  const memoryObject = (fullSong as any)?.memory_object ?? {};
  const memories = Array.isArray(memoryObject?.memories)
    ? memoryObject.memories
    : [];
  const traits = Array.isArray(memoryObject?.traits) ? memoryObject.traits : [];

  // Extract selected lyrics
  const selectedLyrics = (fullSong as any)?.selected_lyrics as any;
  const lyrics =
    typeof selectedLyrics?.lyrics === "string" ? selectedLyrics.lyrics : null;

  // Photos array
  const photos = Array.isArray((fullSong as any)?.photos)
    ? (fullSong as any).photos
    : [];

  return (
    <GiftPageClient
      slug={baseSong.slug as string}
      songId={baseSong.id as string}
      title={title}
      recipientName={recipientName}
      creatorName={creatorName}
      occasionLabel={occasionLabel}
      audioUrl={(fullSong as any)?.audio_url ?? null}
      dedicationUrl={(fullSong as any)?.dedication_url ?? null}
      lyrics={lyrics}
      genre={baseSong.genre as string | null}
      mood={baseSong.mood as string | null}
      memories={memories}
      traits={traits}
      photos={photos}
      locked={false}
      dropAt={dropAt?.toISOString() ?? null}
      creatorNote={baseSong.creator_note as string | null}
    />
  );
}
