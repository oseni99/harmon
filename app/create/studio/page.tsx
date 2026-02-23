"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  ArrowLeft,
  Music,
  Play,
  Pause,
  Check,
  Pencil,
  RefreshCw,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Variant character descriptions
const VARIANT_CHARACTERS: Record<string, { label: string; subtitle: string }> =
  {
    A: { label: "Version A", subtitle: "Emotional & Cinematic" },
    B: { label: "Version B", subtitle: "Warm & Conversational" },
    C: { label: "Version C", subtitle: "Poetic & Lyrical" },
  };

// Parse lyrics into sections (Verse 1, Hook, etc.)
function parseLyricSections(
  lyrics: string,
): { label: string; lines: string[] }[] {
  const sections: { label: string; lines: string[] }[] = [];
  const lines = lyrics.split("\n");
  let currentSection = { label: "Intro", lines: [] as string[] };

  for (const line of lines) {
    const sectionMatch = line.match(/^\[(.*?)\]$/);
    if (sectionMatch) {
      if (currentSection.lines.length > 0) {
        sections.push(currentSection);
      }
      currentSection = { label: sectionMatch[1], lines: [] };
    } else if (line.trim()) {
      currentSection.lines.push(line);
    }
  }

  if (currentSection.lines.length > 0) {
    sections.push(currentSection);
  }

  return sections.length > 0
    ? sections
    : [{ label: "Lyrics", lines: lyrics.split("\n").filter(Boolean) }];
}

// Highlight personal details in orange
function highlightPersonalDetails(
  text: string,
  highlights: string[],
): React.ReactNode {
  if (!highlights.length) return text;

  const pattern = new RegExp(
    `(${highlights.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
    "gi",
  );
  const parts = text.split(pattern);

  return parts.map((part, i) => {
    const isHighlight = highlights.some(
      (h) => h.toLowerCase() === part.toLowerCase(),
    );
    return isHighlight ? (
      <span key={i} className="text-primary font-medium">
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    );
  });
}

// Mini waveform visualization
function MiniWaveform({ isPlaying }: { isPlaying: boolean }) {
  // Use deterministic heights based on index instead of Math.random() to avoid hydration mismatch
  const heights = [
    40, 70, 55, 85, 45, 65, 75, 50, 80, 60, 45, 70, 55, 90, 40, 65, 75, 50, 85,
    60, 45, 70, 55, 80,
  ];

  return (
    <div className="flex items-center gap-[2px] h-6">
      {heights.map((height, i) => (
        <div
          key={i}
          className={cn(
            "w-[2px] rounded-full bg-primary/40 transition-all duration-150",
            isPlaying && "animate-pulse",
          )}
          style={{
            height: `${height}%`,
            animationDelay: `${i * 50}ms`,
          }}
        />
      ))}
    </div>
  );
}

// Mini audio player for each variant
function MiniAudioPlayer({
  variant,
  isSelected,
}: {
  variant: string;
  isSelected: boolean;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const duration = "2:45"; // Placeholder duration

  return (
    <div
      className={cn(
        "flex items-center gap-3 p-3 rounded-lg transition-colors",
        isSelected ? "bg-primary/10" : "bg-[#1A1A1A]",
      )}
    >
      <button
        type="button"
        onClick={() => setIsPlaying(!isPlaying)}
        className={cn(
          "flex items-center justify-center size-9 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          isSelected
            ? "bg-primary text-primary-foreground hover:bg-primary/90"
            : "bg-white/10 text-white hover:bg-white/20",
        )}
        aria-label={isPlaying ? "Pause preview" : "Play preview"}
      >
        {isPlaying ? (
          <Pause className="size-4" />
        ) : (
          <Play className="size-4 ml-0.5" />
        )}
      </button>
      <div className="flex-1 min-w-0">
        <MiniWaveform isPlaying={isPlaying} />
      </div>
      <span className="text-xs font-mono text-muted-foreground">
        {duration}
      </span>
    </div>
  );
}

// Lyric variant card
function LyricVariantCard({
  variant,
  lyrics,
  isSelected,
  onSelect,
  onEdit,
  highlights,
  loading,
}: {
  variant: string;
  lyrics: string;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  highlights: string[];
  loading: boolean;
}) {
  const character = VARIANT_CHARACTERS[variant] ?? {
    label: `Version ${variant}`,
    subtitle: "Custom variant",
  };
  const sections = parseLyricSections(lyrics);

  return (
    <div
      className={cn(
        "relative flex flex-col rounded-2xl border transition-all duration-300",
        isSelected
          ? "border-primary bg-[#1A1A1A] shadow-[0_0_30px_rgba(249,115,22,0.15)]"
          : "border-border bg-[#0D0D0D] hover:border-border/80",
      )}
    >
      {/* Selected badge */}
      {isSelected && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-semibold">
          <Check className="size-3" />
          Selected
        </div>
      )}

      {/* Header */}
      <div className="p-5 border-b border-border/50">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-foreground">
            {character.label}
          </h3>
          <p className="text-sm text-muted-foreground">{character.subtitle}</p>
        </div>
      </div>

      {/* Mini player */}
      <div className="px-5 pt-4">
        <MiniAudioPlayer variant={variant} isSelected={isSelected} />
      </div>

      {/* Lyrics */}
      <div className="flex-1 px-5 py-5 space-y-5 overflow-y-auto max-h-[400px]">
        {sections.map((section, idx) => (
          <div key={idx} className="space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-primary/70">
              {section.label}
            </span>
            <div className="space-y-1">
              {section.lines.map((line, lineIdx) => (
                <p
                  key={lineIdx}
                  className="text-sm text-foreground/85 leading-relaxed"
                >
                  {highlightPersonalDetails(line, highlights)}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="p-5 border-t border-border/50 space-y-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-full justify-center gap-2 text-muted-foreground hover:text-foreground"
          onClick={onEdit}
        >
          <Pencil className="size-3.5" />
          Edit lyrics
        </Button>
        {!isSelected && (
          <Button
            type="button"
            className="w-full bg-white/10 text-white hover:bg-white/20"
            onClick={onSelect}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              "Select this version"
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

export default function StudioPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const songId = useMemo(() => searchParams.get("songId"), [searchParams]);
  const [loading, setLoading] = useState(false);
  const [variants, setVariants] = useState<any[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    null,
  );
  const [generating, setGenerating] = useState(false);
  const [slug, setSlug] = useState<string | null>(null);
  const [songMeta, setSongMeta] = useState<{
    title: string;
    recipientName: string;
    genre: string;
    mood: string;
  } | null>(null);
  const [highlights, setHighlights] = useState<string[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function loadSong() {
    if (!songId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/songs/${songId}`);
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as any;
        throw new Error(data?.error ?? "Failed to load song.");
      }
      const data = (await res.json()) as any;
      const song = data.song;
      const container = song.lyric_variants;
      const v = Array.isArray(container?.variants)
        ? container.variants
        : Array.isArray(container)
          ? container
          : [];

      // Ensure variants have labels
      const labeledVariants = v.map((variant: any, idx: number) => ({
        ...variant,
        id: variant.id ?? `variant-${idx}`,
        label: variant.label ?? String.fromCharCode(65 + idx), // A, B, C...
      }));

      setVariants(labeledVariants);
      setSlug(song.slug ?? null);

      const memoryObject = (song.memory_object as any) ?? null;

      // Extract metadata
      setSongMeta({
        title: song.title ?? "Untitled",
        recipientName:
          memoryObject?.recipientName ||
          memoryObject?.recipient?.name ||
          "Someone special",
        genre: song.genre ?? "pop",
        mood: song.mood ?? "happy",
      });

      // Extract highlights from biographer data
      if (memoryObject) {
        const names = [memoryObject.recipientName].filter(Boolean);
        const traits = Array.isArray(memoryObject.traits)
          ? memoryObject.traits
          : [];
        const memories = Array.isArray(memoryObject.memories)
          ? memoryObject.memories.map((m: any) => m?.text).filter(Boolean)
          : [];
        setHighlights([...names, ...traits, ...memories].slice(0, 8));
      }

      // Set selected variant if exists (default to B if available)
      if (song.selected_lyrics?.selectedVariantId) {
        setSelectedVariantId(song.selected_lyrics.selectedVariantId);
      } else if (labeledVariants.length >= 2) {
        setSelectedVariantId(labeledVariants[1].id); // Default select B
      } else if (labeledVariants.length > 0) {
        setSelectedVariantId(labeledVariants[0].id);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function startPolling(songSlug: string) {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/songs/${songId}`);
        if (!res.ok) return;
        const data = (await res.json()) as any;
        const status = data.song?.status;
        if (status === "delivered" || status === "mastering") {
          if (data.song?.audio_url) {
            clearInterval(pollRef.current!);
            pollRef.current = null;
            setGenerating(false);
            toast.success("Audio ready! Opening your gift page…");
            router.push(`/s/${songSlug}`);
          }
        }
      } catch {
        // keep polling
      }
    }, 2500);
  }

  async function handleSelectVariant(variantId: string) {
    if (!songId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/songs/${songId}/select-variant`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ variantId }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as any;
        throw new Error(data?.error ?? "Failed to select variant.");
      }
      setSelectedVariantId(variantId);
      toast.success("Version selected!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleFinalize() {
    if (!songId || !selectedVariantId) return;
    setLoading(true);
    try {
      // First save the selected lyrics
      const selected = variants.find((v) => v.id === selectedVariantId);
      if (selected) {
        const res = await fetch(`/api/songs/${songId}/lyrics`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            selectedLyrics: {
              ...selected,
              selectedVariantId,
            },
          }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as any;
          throw new Error(data?.error ?? "Failed to save lyrics.");
        }
      }

      // Then trigger audio generation
      const res = await fetch(`/api/songs/${songId}/generate-audio`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as any;
        throw new Error(data?.error ?? "Failed to enqueue audio generation.");
      }

      const currentSlug = slug;
      if (!currentSlug) {
        throw new Error(
          "Missing song slug — cannot redirect after generation.",
        );
      }

      setGenerating(true);
      toast.info("Creating your song… This usually takes 30–60 seconds.");
      startPolling(currentSlug);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSong();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songId]);

  // Format context strip
  const contextStrip = songMeta
    ? `${songMeta.title} · For ${songMeta.recipientName} · ${songMeta.genre.charAt(0).toUpperCase() + songMeta.genre.slice(1)} · ${songMeta.mood.charAt(0).toUpperCase() + songMeta.mood.slice(1)}`
    : "";

  return (
    <div className="flex flex-col h-dvh bg-[#0D0D0D]">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border/50 bg-[#0D0D0D]/95 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-foreground"
            asChild
          >
            <Link href="/create/vibe">
              <ArrowLeft className="size-4" />
              <span className="sr-only">Back to vibe selection</span>
            </Link>
          </Button>
          <div className="h-5 w-px bg-border" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center size-8 rounded-lg bg-primary">
              <Music className="size-4 text-primary-foreground" />
            </div>
            <span className="text-sm font-bold text-foreground">
              HarmonyGift
            </span>
          </div>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center size-6 rounded-full bg-primary/20 text-xs font-bold text-primary">
              1
            </span>
            <span className="text-xs text-muted-foreground hidden sm:inline">
              Biographer
            </span>
          </div>
          <div className="w-8 h-px bg-border" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center size-6 rounded-full bg-primary/20 text-xs font-bold text-primary">
              2
            </span>
            <span className="text-xs text-muted-foreground hidden sm:inline">
              Vibe Selection
            </span>
          </div>
          <div className="w-8 h-px bg-border" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center size-6 rounded-full bg-primary text-xs font-bold text-primary-foreground">
              3
            </span>
            <span className="text-xs text-foreground font-medium hidden sm:inline">
              Studio
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Page heading */}
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold text-foreground">
              Choose Your Lyrics
            </h1>
            <p className="text-sm text-muted-foreground max-w-lg mx-auto">
              We created three unique versions of your song. Listen, compare,
              and select the one that captures your story best.
            </p>
          </div>

          {/* Generation progress */}
          {generating && (
            <div className="flex items-center justify-center gap-3 py-4">
              <div className="size-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              <span className="text-sm text-foreground">
                Creating your song…
              </span>
            </div>
          )}

          {/* No song ID error */}
          {!songId && (
            <div className="text-center py-12">
              <p className="text-sm text-destructive">
                Missing song ID. Please go back to{" "}
                <Link
                  href="/create/biographer"
                  className="underline hover:text-foreground"
                >
                  the biographer
                </Link>{" "}
                to start your song.
              </p>
            </div>
          )}

          {/* Loading state */}
          {loading && variants.length === 0 && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="size-8 animate-spin text-primary" />
            </div>
          )}

          {/* Lyric variants grid */}
          {variants.length > 0 && (
            <div className="grid gap-6 lg:grid-cols-3">
              {variants.map((v, idx) => (
                <LyricVariantCard
                  key={v.id}
                  variant={v.label ?? String.fromCharCode(65 + idx)}
                  lyrics={typeof v.lyrics === "string" ? v.lyrics : ""}
                  isSelected={selectedVariantId === v.id}
                  onSelect={() => handleSelectVariant(v.id)}
                  onEdit={() => toast.info("Inline editor coming soon!")}
                  highlights={highlights}
                  loading={loading}
                />
              ))}
            </div>
          )}

          {/* Empty state */}
          {!loading && variants.length === 0 && songId && (
            <div className="text-center py-12 space-y-4">
              <p className="text-sm text-muted-foreground">
                No lyric variants available yet. The AI might still be
                generating them.
              </p>
              <Button type="button" variant="outline" onClick={loadSong}>
                <RefreshCw className="size-4 mr-2" />
                Refresh
              </Button>
            </div>
          )}
        </div>
      </main>

      {/* Bottom bar */}
      <footer className="shrink-0 border-t border-border/50 bg-[#0D0D0D]/95 backdrop-blur-sm px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          {/* Context strip */}
          <div className="hidden sm:block">
            {contextStrip && (
              <p className="text-sm text-muted-foreground">{contextStrip}</p>
            )}
          </div>

          {/* Center action */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground"
            disabled={loading || generating}
            onClick={() => toast.info("Regeneration coming soon!")}
          >
            <RefreshCw className="size-4 mr-2" />
            <span className="hidden sm:inline">Regenerate all versions</span>
            <span className="sm:hidden">Regenerate</span>
          </Button>

          {/* Primary action */}
          <Button
            type="button"
            className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
            disabled={!selectedVariantId || loading || generating}
            onClick={handleFinalize}
          >
            {generating ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Creating…
              </>
            ) : (
              <>
                Finalize & Continue
                <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </div>
      </footer>
    </div>
  );
}
