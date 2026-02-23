"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { Play, Pause, Music, QrCode, Heart, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import Link from "next/link";

// ==================== LOCKED PAGE COMPONENTS ====================

function CountdownTimer({ dropAt }: { dropAt: string }) {
  const target = useMemo(() => new Date(dropAt).getTime(), [dropAt]);
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, target - Date.now()),
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setRemaining(Math.max(0, target - Date.now()));
    }, 250);
    return () => window.clearInterval(id);
  }, [target]);

  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return (
    <div className="flex items-center justify-center gap-4 sm:gap-8">
      <div className="text-center">
        <div className="text-4xl sm:text-6xl font-light text-foreground tabular-nums">
          {String(days).padStart(2, "0")}
        </div>
        <div className="text-xs sm:text-sm text-muted-foreground uppercase tracking-widest mt-2">
          Days
        </div>
      </div>
      <div className="text-3xl sm:text-5xl text-muted-foreground/30">·</div>
      <div className="text-center">
        <div className="text-4xl sm:text-6xl font-light text-foreground tabular-nums">
          {String(hours).padStart(2, "0")}
        </div>
        <div className="text-xs sm:text-sm text-muted-foreground uppercase tracking-widest mt-2">
          Hours
        </div>
      </div>
      <div className="text-3xl sm:text-5xl text-muted-foreground/30">·</div>
      <div className="text-center">
        <div className="text-4xl sm:text-6xl font-light text-foreground tabular-nums">
          {String(minutes).padStart(2, "0")}
        </div>
        <div className="text-xs sm:text-sm text-muted-foreground uppercase tracking-widest mt-2">
          Minutes
        </div>
      </div>
      <div className="text-3xl sm:text-5xl text-muted-foreground/30">·</div>
      <div className="text-center">
        <div className="text-4xl sm:text-6xl font-light text-foreground tabular-nums">
          {String(seconds).padStart(2, "0")}
        </div>
        <div className="text-xs sm:text-sm text-muted-foreground uppercase tracking-widest mt-2">
          Seconds
        </div>
      </div>
    </div>
  );
}

function MuffledWaveform() {
  // Static heights for the teaser waveform
  const heights = [
    20, 35, 25, 40, 30, 45, 35, 50, 40, 55, 45, 60, 50, 55, 45, 50, 40, 45, 35,
    40, 30, 35, 25, 30,
  ];

  return (
    <div className="flex items-center justify-center gap-[3px] h-8 opacity-40">
      {heights.map((h, i) => (
        <div
          key={i}
          className="w-1 rounded-full bg-primary/50 animate-pulse"
          style={{
            height: `${h}%`,
            animationDelay: `${i * 100}ms`,
            animationDuration: "2s",
          }}
        />
      ))}
    </div>
  );
}

function LockedPage({
  recipientName,
  creatorName,
  dropAt,
  creatorNote,
  songId,
}: {
  recipientName: string;
  creatorName: string;
  dropAt: string;
  creatorNote: string | null;
  songId: string;
}) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const dropDate = new Date(dropAt);
  const formattedDate = dropDate.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  async function handleNotify(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/songs/${songId}/notify`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error("Failed to subscribe");
      toast.success("We'll notify you when the gift unlocks!");
      setEmail("");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#0D0D0D] flex flex-col">
      {/* Minimal logo */}
      <div className="p-6">
        <div className="flex items-center gap-2 opacity-40">
          <div className="size-6 rounded-md bg-primary/20 flex items-center justify-center">
            <Music className="size-3 text-primary" />
          </div>
          <span className="text-xs font-medium text-foreground/60">
            HarmonyGift
          </span>
        </div>
      </div>

      {/* Main content - centered */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        {/* Sealed envelope icon */}
        <div className="relative mb-8">
          <div className="size-24 rounded-full bg-primary/10 flex items-center justify-center animate-pulse">
            <Heart className="size-10 text-primary" />
          </div>
          <div
            className="absolute inset-0 rounded-full bg-primary/5 animate-ping"
            style={{ animationDuration: "3s" }}
          />
        </div>

        {/* Main heading */}
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-light text-foreground text-center mb-3">
          Something's Coming, {recipientName}
        </h1>
        <p className="text-lg text-muted-foreground text-center mb-12">
          {creatorName} made you something special. It unlocks at midnight on
          your special day.
        </p>

        {/* Countdown */}
        <div className="mb-12">
          <CountdownTimer dropAt={dropAt} />
        </div>

        {/* Muffled audio teaser */}
        <div className="mb-12 text-center space-y-3">
          <MuffledWaveform />
          <p className="text-sm text-muted-foreground/60 italic">
            You can almost hear it…
          </p>
        </div>

        {/* Creator note */}
        {creatorNote && (
          <div className="max-w-md w-full mb-12">
            <p className="text-sm text-muted-foreground mb-2">
              {creatorName} left you a note:
            </p>
            <div className="border-l-2 border-primary/30 pl-4 py-2">
              <p className="text-foreground/80 italic leading-relaxed">
                {creatorNote}
              </p>
            </div>
          </div>
        )}

        {/* Email notification signup */}
        <div className="max-w-md w-full space-y-3">
          <p className="text-sm text-muted-foreground text-center">
            We'll notify you the moment it unlocks
          </p>
          <form onSubmit={handleNotify} className="flex gap-2">
            <Input
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1 bg-[#1A1A1A] border-border"
              disabled={submitting}
            />
            <Button
              type="submit"
              disabled={submitting || !email}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {submitting ? "..." : "Notify me"}
            </Button>
          </form>
        </div>

        {/* Return date */}
        <p className="text-xs text-muted-foreground/40 mt-8">
          Come back at midnight · {formattedDate}
        </p>
      </main>
    </div>
  );
}

// ==================== UNLOCKED PAGE COMPONENTS ====================

function AudioWaveform({
  isPlaying,
  progress,
}: {
  isPlaying: boolean;
  progress: number;
}) {
  // Generate deterministic bar heights
  const bars = 60;
  const heights = Array.from({ length: bars }, (_, i) => {
    // Create a wave pattern
    const base = 30 + Math.sin(i * 0.3) * 20;
    const variation = ((i * 7) % 30) + 20;
    return Math.min(100, base + variation * 0.5);
  });

  return (
    <div className="flex items-center justify-center gap-[2px] h-16 w-full">
      {heights.map((h, i) => {
        const isActive = i / bars <= progress;
        return (
          <div
            key={i}
            className={cn(
              "w-1 rounded-full transition-all duration-150",
              isActive ? "bg-primary" : "bg-white/20",
              isPlaying && isActive && "animate-pulse",
            )}
            style={{
              height: `${h}%`,
              animationDelay: `${i * 30}ms`,
            }}
          />
        );
      })}
    </div>
  );
}

function LyricLine({
  line,
  isActive,
  isPast,
}: {
  line: string;
  isActive: boolean;
  isPast: boolean;
}) {
  return (
    <p
      className={cn(
        "text-center transition-all duration-500 leading-relaxed",
        isActive &&
          "text-2xl sm:text-3xl lg:text-4xl font-medium text-foreground",
        isPast && "text-sm text-muted-foreground/40",
        !isActive && !isPast && "text-sm text-muted-foreground/60",
      )}
    >
      {line}
    </p>
  );
}

function MemoryCard({
  memory,
}: {
  memory: { what: string; where?: string; when?: string };
}) {
  return (
    <div className="border-l-2 border-primary/40 pl-4 py-3 bg-[#1A1A1A]/50 rounded-r-lg">
      <p className="text-foreground/90 leading-relaxed">{memory.what}</p>
      {(memory.where || memory.when) && (
        <p className="text-xs text-muted-foreground mt-2">
          {memory.where && <span>{memory.where}</span>}
          {memory.where && memory.when && <span> · </span>}
          {memory.when && <span>{memory.when}</span>}
        </p>
      )}
    </div>
  );
}

function PhotoGallery({ photos }: { photos: string[] }) {
  if (photos.length === 0) return null;

  return (
    <div className="overflow-x-auto pb-4">
      <div className="flex gap-4 min-w-max px-6">
        {photos.map((photo, i) => (
          <div
            key={i}
            className="relative w-48 h-64 rounded-xl overflow-hidden shrink-0"
            style={{
              animation: `kenburns ${20 + i * 5}s ease-in-out infinite alternate`,
            }}
          >
            {/* Placeholder for actual images */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
              <span className="text-5xl opacity-30">📷</span>
            </div>
          </div>
        ))}
      </div>
      <p className="text-center text-xs text-muted-foreground mt-4">
        A few moments worth remembering
      </p>
    </div>
  );
}

function UnlockedPage({
  slug,
  title,
  recipientName,
  creatorName,
  occasionLabel,
  audioUrl,
  dedicationUrl,
  lyrics,
  genre,
  mood,
  memories,
  traits,
  photos,
}: {
  slug: string;
  title: string;
  recipientName: string;
  creatorName: string;
  occasionLabel: string;
  audioUrl: string | null;
  dedicationUrl: string | null;
  lyrics: string | null;
  genre: string | null;
  mood: string | null;
  memories: any[];
  traits: string[];
  photos: string[];
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const dedicationRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playedDedication, setPlayedDedication] = useState(false);
  const [currentLyricIndex, setCurrentLyricIndex] = useState(0);
  const [reported, setReported] = useState(false);

  const lyricLines =
    lyrics?.split("\n").filter((l) => l.trim() && !l.startsWith("[")) ?? [];

  // Determine mood color
  const moodColor =
    mood === "nostalgic" || mood === "reflective"
      ? "from-amber-900/40 via-orange-900/20 to-[#0D0D0D]"
      : mood === "happy" || mood === "celebratory"
        ? "from-yellow-900/30 via-orange-900/20 to-[#0D0D0D]"
        : "from-primary/20 via-primary/5 to-[#0D0D0D]";

  function formatTime(seconds: number) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  async function handlePlay() {
    if (!reported) {
      setReported(true);
      fetch(`/api/public/songs/${slug}/play`, { method: "POST" }).catch(
        () => {},
      );
    }

    // If dedication exists and hasn't played, play it first
    if (dedicationUrl && !playedDedication && dedicationRef.current) {
      dedicationRef.current.play();
      setPlayedDedication(true);
      setIsPlaying(true);
      return;
    }

    // Otherwise play the main audio
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play();
        setIsPlaying(true);
      }
    }
  }

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      setProgress(audio.duration ? audio.currentTime / audio.duration : 0);

      // Update current lyric based on progress
      if (lyricLines.length > 0) {
        const newIndex = Math.floor(
          (audio.currentTime / audio.duration) * lyricLines.length,
        );
        setCurrentLyricIndex(Math.min(newIndex, lyricLines.length - 1));
      }
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const handleEnded = () => {
      setIsPlaying(false);
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [lyricLines.length]);

  // Handle dedication ending -> start main song
  useEffect(() => {
    const dedication = dedicationRef.current;
    if (!dedication) return;

    const handleDedicationEnd = () => {
      if (audioRef.current) {
        audioRef.current.play();
      }
    };

    dedication.addEventListener("ended", handleDedicationEnd);
    return () => dedication.removeEventListener("ended", handleDedicationEnd);
  }, []);

  return (
    <div className="min-h-dvh bg-[#0D0D0D]">
      {/* Hidden audio elements */}
      {audioUrl && <audio ref={audioRef} src={audioUrl} preload="metadata" />}
      {dedicationUrl && (
        <audio ref={dedicationRef} src={dedicationUrl} preload="metadata" />
      )}

      {/* Hero Section */}
      <section
        className={cn(
          "min-h-dvh flex flex-col items-center justify-center px-6 py-20 relative",
          "bg-gradient-to-b",
          moodColor,
        )}
      >
        {/* Ambient glow */}
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at 50% 30%, rgba(249, 115, 22, 0.2), transparent 70%)",
          }}
        />

        <div className="relative z-10 text-center max-w-2xl mx-auto space-y-8">
          {/* Recipient name - warm serif feel */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-light text-foreground">
            This is for You,{" "}
            <span className="text-primary">{recipientName}</span>
          </h1>

          <p className="text-lg text-muted-foreground">
            From {creatorName} · {occasionLabel}
          </p>

          {/* Large play button */}
          <button
            type="button"
            onClick={handlePlay}
            className={cn(
              "group relative size-28 sm:size-32 rounded-full mx-auto flex items-center justify-center transition-all duration-300",
              "bg-primary hover:bg-primary/90 hover:scale-105",
              "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50",
            )}
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <Pause className="size-12 sm:size-14 text-primary-foreground" />
            ) : (
              <Play className="size-12 sm:size-14 text-primary-foreground ml-2" />
            )}

            {/* Pulse ring */}
            {!isPlaying && (
              <div className="absolute inset-0 rounded-full border-2 border-primary animate-ping opacity-30" />
            )}
          </button>

          {/* Play instruction */}
          {dedicationUrl && !playedDedication && (
            <p className="text-sm text-muted-foreground flex items-center justify-center gap-2">
              <span>🎤</span>
              <span>
                Press play — {creatorName} has a message for you first
              </span>
            </p>
          )}
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 rounded-full border-2 border-white/20 flex items-start justify-center p-2">
            <div className="w-1 h-2 rounded-full bg-white/40 animate-pulse" />
          </div>
        </div>
      </section>

      {/* Now Playing Section */}
      {isPlaying && audioUrl && (
        <section className="py-20 px-6 bg-[#0D0D0D]">
          <div className="max-w-3xl mx-auto space-y-8">
            {/* Song title */}
            <h2 className="text-2xl sm:text-3xl font-semibold text-center text-foreground">
              {title}
            </h2>

            {/* Waveform */}
            <AudioWaveform isPlaying={isPlaying} progress={progress} />

            {/* Time display */}
            <div className="flex justify-between text-xs text-muted-foreground font-mono">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>

            {/* Karaoke lyrics */}
            {lyricLines.length > 0 && (
              <div className="space-y-4 py-8">
                {lyricLines
                  .slice(
                    Math.max(0, currentLyricIndex - 2),
                    currentLyricIndex + 4,
                  )
                  .map((line, i) => {
                    const actualIndex = Math.max(0, currentLyricIndex - 2) + i;
                    return (
                      <LyricLine
                        key={actualIndex}
                        line={line}
                        isActive={actualIndex === currentLyricIndex}
                        isPast={actualIndex < currentLyricIndex}
                      />
                    );
                  })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Story Section */}
      {(memories.length > 0 || traits.length > 0) && (
        <section className="py-20 px-6 bg-[#0D0D0D]">
          <div className="max-w-2xl mx-auto space-y-8">
            <h2 className="text-xl font-semibold text-foreground text-center">
              The Story Behind This Song
            </h2>

            {/* Memory cards */}
            {memories.length > 0 && (
              <div className="space-y-4">
                {memories.slice(0, 3).map((memory, i) => (
                  <MemoryCard key={i} memory={memory} />
                ))}
              </div>
            )}

            {/* Personality traits */}
            {traits.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2 pt-4">
                {traits.map((trait, i) => (
                  <span
                    key={i}
                    className="px-3 py-1.5 text-sm rounded-full bg-primary/10 text-primary/80"
                  >
                    {trait}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Photo Gallery Section */}
      {photos.length > 0 && (
        <section className="py-20 bg-[#0D0D0D]">
          <PhotoGallery photos={photos} />
        </section>
      )}

      {/* Footer */}
      <footer className="py-16 px-6 bg-[#0D0D0D] border-t border-border/20">
        <div className="max-w-2xl mx-auto text-center space-y-8">
          {/* Branding */}
          <div className="flex items-center justify-center gap-2 opacity-60">
            <div className="size-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <Music className="size-4 text-primary" />
            </div>
            <span className="text-sm font-medium text-foreground/80">
              Made with HarmonyGift
            </span>
          </div>

          {/* CTA */}
          <div className="space-y-3">
            <p className="text-muted-foreground">
              Know someone who deserves a song like this?
            </p>
            <Button
              asChild
              className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
            >
              <Link href="/create/biographer">
                Create a song for someone you love
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>

          {/* QR Code */}
          <div className="pt-8 space-y-2">
            <div className="size-20 mx-auto rounded-lg bg-white flex items-center justify-center">
              <QrCode className="size-12 text-[#0D0D0D]" />
            </div>
            <p className="text-xs text-muted-foreground/60">
              Scan to share this gift
            </p>
          </div>
        </div>
      </footer>

      {/* CSS for Ken Burns effect */}
      <style jsx global>{`
        @keyframes kenburns {
          0% {
            transform: scale(1) translate(0, 0);
          }
          100% {
            transform: scale(1.1) translate(-2%, -2%);
          }
        }
      `}</style>
    </div>
  );
}

// ==================== MAIN COMPONENT ====================

export function GiftPageClient({
  slug,
  songId,
  title,
  recipientName,
  creatorName,
  occasionLabel,
  audioUrl,
  dedicationUrl,
  lyrics,
  genre,
  mood,
  memories,
  traits,
  photos,
  locked,
  dropAt,
  creatorNote,
}: {
  slug: string;
  songId: string;
  title: string;
  recipientName: string;
  creatorName: string;
  occasionLabel: string;
  audioUrl: string | null;
  dedicationUrl: string | null;
  lyrics: string | null;
  genre: string | null;
  mood: string | null;
  memories: any[];
  traits: string[];
  photos: string[];
  locked: boolean;
  dropAt: string | null;
  creatorNote: string | null;
}) {
  // If locked and has drop date, show countdown page
  if (locked && dropAt) {
    return (
      <LockedPage
        recipientName={recipientName}
        creatorName={creatorName}
        dropAt={dropAt}
        creatorNote={creatorNote}
        songId={songId}
      />
    );
  }

  // Otherwise show the full gift experience
  return (
    <UnlockedPage
      slug={slug}
      title={title}
      recipientName={recipientName}
      creatorName={creatorName}
      occasionLabel={occasionLabel}
      audioUrl={audioUrl}
      dedicationUrl={dedicationUrl}
      lyrics={lyrics}
      genre={genre}
      mood={mood}
      memories={memories}
      traits={traits}
      photos={photos}
    />
  );
}
