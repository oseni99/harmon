"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { GenreCards } from "@/components/vibe/genre-cards";
import { MoodCards } from "@/components/vibe/mood-cards";
import { VibeFooter } from "@/components/vibe/vibe-footer";
import { useSearchParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/hooks/use-supabase-client";
import { toast } from "sonner";

export default function VibeSelectionPage() {
  const [selectedGenre, setSelectedGenre] = useState("rnb");
  const [selectedMood, setSelectedMood] = useState("nostalgic");
  const [recipientName, setRecipientName] = useState("—");
  const [occasionLabel, setOccasionLabel] = useState("—");
  const [memoriesCaptured, setMemoriesCaptured] = useState(0);
  const [generating, setGenerating] = useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = useMemo(
    () => searchParams.get("sessionId"),
    [searchParams],
  );
  const { supabase } = useSupabaseClient();

  const canGenerate = selectedGenre !== "" && selectedMood !== "";

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!supabase || !sessionId) return;

      const { data, error } = await supabase
        .from("biographer_sessions")
        .select("memory_object,memories_captured")
        .eq("id", sessionId)
        .single();

      if (cancelled) return;
      if (error) return;

      const mem = (data?.memory_object as any) ?? {};
      setRecipientName(mem.recipientName || mem.recipient?.name || "—");
      setOccasionLabel(mem.occasionLabel || mem.occasion?.label || "—");
      setMemoriesCaptured(
        typeof data?.memories_captured === "number"
          ? data.memories_captured
          : 0,
      );
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [sessionId, supabase]);

  async function handleGenerate() {
    if (!sessionId) {
      toast.error("Missing biographer session.");
      return;
    }

    if (!canGenerate) return;

    setGenerating(true);
    try {
      const finalizeRes = await fetch("/api/biographer/finalize", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      if (!finalizeRes.ok) {
        const data = (await finalizeRes.json().catch(() => null)) as any;
        throw new Error(
          data?.error ?? "Failed to finalize biographer session.",
        );
      }

      const createSongRes = await fetch("/api/songs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          biographerSessionId: sessionId,
          genre: selectedGenre,
          mood: selectedMood,
        }),
      });
      if (!createSongRes.ok) {
        const data = (await createSongRes.json().catch(() => null)) as any;
        throw new Error(data?.error ?? "Failed to create song.");
      }
      const createData = (await createSongRes.json()) as { songId: string };
      const songId = createData.songId;

      const lyricsRes = await fetch(`/api/songs/${songId}/generate-lyrics`, {
        method: "POST",
      });
      if (!lyricsRes.ok) {
        const data = (await lyricsRes.json().catch(() => null)) as any;
        throw new Error(data?.error ?? "Failed to generate lyrics.");
      }

      router.push(`/create/studio?songId=${songId}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";
      toast.error(message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="flex flex-col h-dvh bg-background">
      {/* Header */}
      <header className="flex items-center justify-between px-4 sm:px-8 py-3.5 border-b border-border bg-card/80 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-2 sm:gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-foreground"
            asChild
          >
            <Link href="/create/biographer">
              <ArrowLeft className="size-4" />
              <span className="sr-only">Back to biographer</span>
            </Link>
          </Button>
          <div
            className="h-5 w-px bg-border hidden sm:block"
            aria-hidden="true"
          />
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center size-7 rounded-md bg-primary">
              <Music className="size-3.5 text-primary-foreground" />
            </div>
            <span className="text-sm font-bold text-foreground hidden sm:inline">
              HarmonyGift
            </span>
          </div>
        </div>

        {/* Step indicator - hidden on mobile */}
        <div className="hidden md:flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center size-5 rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              1
            </span>
            <span className="text-xs text-muted-foreground">Biographer</span>
          </div>
          <div className="w-8 h-px bg-border" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center size-5 rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              2
            </span>
            <span className="text-xs text-foreground font-medium">
              Vibe Selection
            </span>
          </div>
          <div className="w-8 h-px bg-border" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center size-5 rounded-full bg-secondary text-[10px] font-bold text-muted-foreground">
              3
            </span>
            <span className="text-xs text-muted-foreground">Studio</span>
          </div>
        </div>

        {/* Mobile step indicator */}
        <div className="md:hidden text-xs text-muted-foreground">
          Step <span className="text-foreground font-medium">2</span> of 3
        </div>
      </header>

      {/* Main scrollable content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-8 py-12 space-y-16">
          <GenreCards selected={selectedGenre} onSelect={setSelectedGenre} />
          <MoodCards selected={selectedMood} onSelect={setSelectedMood} />
        </div>
      </main>

      {/* Sticky footer */}
      <div className="shrink-0">
        <VibeFooter
          canGenerate={canGenerate}
          recipientName={recipientName}
          occasionLabel={occasionLabel}
          memoriesCaptured={memoriesCaptured}
          onGenerate={handleGenerate}
          generating={generating}
        />
      </div>
    </div>
  );
}
