"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Play, Pause, Share2, Send, Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type SongStatus = "drafting" | "mastering" | "delivered";

export type DashboardSong = {
  id: string;
  title: string | null;
  slug: string;
  recipientName: string | null;
  occasionLabel: string | null;
  genre: string;
  status: SongStatus;
  coverHue: number;
  audioUrl: string | null;
  deliveredAt: string | null;
};

function displayTitle(song: Pick<DashboardSong, "title" | "recipientName" | "slug">) {
  return (
    song.title ||
    (song.recipientName ? `Song for ${song.recipientName}` : null) ||
    song.slug
  );
}

function SongCover({ hue, title }: { hue: number; title: string }) {
  return (
    <div
      className="size-11 rounded-lg shrink-0 flex items-center justify-center text-sm font-semibold"
      style={{
        background: `linear-gradient(135deg, hsl(${hue}, 60%, 25%), hsl(${hue + 30}, 50%, 15%))`,
        color: `hsl(${hue}, 70%, 75%)`,
      }}
      aria-hidden="true"
    >
      {title.charAt(0)}
    </div>
  );
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const el = document.createElement("textarea");
  el.value = text;
  el.style.position = "fixed";
  el.style.left = "-9999px";
  document.body.appendChild(el);
  el.focus();
  el.select();
  document.execCommand("copy");
  document.body.removeChild(el);
}

export function SongLibrary({
  songs,
  loading,
}: {
  songs: DashboardSong[];
  loading?: boolean;
}) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [queuedDeliveries, setQueuedDeliveries] = useState<Record<string, boolean>>(
    {},
  );
  const [confirmSong, setConfirmSong] = useState<DashboardSong | null>(null);
  const [sending, setSending] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadedSongIdRef = useRef<string | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    const onEnded = () => setPlayingId(null);
    const onError = () => setPlayingId(null);

    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      audio.pause();
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audioRef.current = null;
    };
  }, []);

  const recentSongs = useMemo(() => songs.slice(0, 6), [songs]);

  const handlePlay = async (song: DashboardSong) => {
    if (!song.audioUrl) return;
    const audio = audioRef.current;
    if (!audio) return;

    if (playingId === song.id) {
      audio.pause();
      setPlayingId(null);
      return;
    }

    if (loadedSongIdRef.current !== song.id) {
      audio.pause();
      audio.currentTime = 0;
      audio.src = song.audioUrl;
      loadedSongIdRef.current = song.id;
    }

    try {
      await audio.play();
      setPlayingId(song.id);
    } catch {
      setPlayingId(null);
    }
  };

  const handleShare = async (song: DashboardSong) => {
    const url = `${window.location.origin}/s/${song.slug}`;
    const title = displayTitle(song);

    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await copyText(url);
        toast.success("Link copied.");
      }
    } catch {
      // User cancelled or share failed; ignore.
    }
  };

  const renderRows = (list: DashboardSong[]) => {
    if (loading) {
      return (
        <div className="px-4 py-6 text-sm text-[#888]">Loading songs…</div>
      );
    }

    if (list.length === 0) {
      return (
        <div className="px-4 py-10 text-sm text-[#888] text-center">
          No songs yet.
        </div>
      );
    }

    return (
      <div className="divide-y divide-white/10">
        {list.map((song) => {
          const title = displayTitle(song);
          const isDelivered = Boolean(song.deliveredAt);
          const isPlaying = playingId === song.id;
          const leftBar = isDelivered ? "#22C55E" : "#FF6B2B";
          const canSend =
            !isDelivered && Boolean(song.audioUrl) && !queuedDeliveries[song.id];

          return (
            <div
              key={song.id}
              className={cn(
                "group flex items-center gap-3 px-4 py-3 min-h-[64px] border-l-2",
                "hover:bg-white/5 transition-colors",
                isPlaying && "bg-white/5",
              )}
              style={{ borderLeftColor: leftBar }}
            >
              <SongCover hue={song.coverHue} title={title} />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0">
                  <p className="text-[15px] text-white font-medium truncate">
                    {title}
                  </p>
                  {isDelivered ? (
                    <span className="text-[11px] font-medium text-[#22C55E] border border-[#22C55E]/30 bg-[#22C55E]/10 rounded-full px-2 py-0.5 shrink-0">
                      Delivered
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#888] border border-white/10 bg-white/5 rounded-full px-2 py-0.5 shrink-0">
                      In progress
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#888] truncate mt-1">
                  {song.recipientName ? `For ${song.recipientName}` : "—"} ·{" "}
                  {song.occasionLabel ?? "—"} · {song.genre}
                </p>
              </div>

              <div
                className={cn(
                  "flex items-center gap-2 shrink-0",
                  "opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity",
                )}
              >
                {song.audioUrl ? (
                  <button
                    type="button"
                    onClick={() => void handlePlay(song)}
                    className={cn(
                      "inline-flex items-center justify-center size-9 rounded-full border border-white/10 bg-white/5 text-[#ccc] hover:text-white hover:bg-white/10 transition-colors",
                      isPlaying && "text-[#FF6B2B]",
                    )}
                    aria-label={isPlaying ? "Pause" : "Play"}
                  >
                    {isPlaying ? (
                      <Pause className="size-4" />
                    ) : (
                      <Play className="size-4 ml-0.5" />
                    )}
                  </button>
                ) : null}

                {isDelivered ? (
                  <button
                    type="button"
                    onClick={() => void handleShare(song)}
                    className="inline-flex items-center justify-center size-9 rounded-full border border-white/10 bg-white/5 text-[#ccc] hover:text-white hover:bg-white/10 transition-colors"
                    aria-label="Share"
                  >
                    <Share2 className="size-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmSong(song)}
                    disabled={!canSend}
                    title={
                      queuedDeliveries[song.id]
                        ? "Delivery queued"
                        : !song.audioUrl
                          ? "Generate audio before sending"
                          : undefined
                    }
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                      canSend
                        ? "bg-[#FF6B2B] text-white hover:bg-[#ff7a45]"
                        : "bg-white/10 text-white/40 cursor-not-allowed",
                    )}
                  >
                    {queuedDeliveries[song.id] ? (
                      <>
                        <Check className="size-4" />
                        Queued
                      </>
                    ) : (
                      <>
                        <Send className="size-4" />
                        Send
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      <Tabs defaultValue="recent">
        <section className="rounded-xl border border-white/10 bg-[#1c1c1c] overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-white/10">
            <h3 className="text-[13px] uppercase tracking-wider text-[#888]">
              Song Library
            </h3>
            <TabsList className="bg-[#141414] border border-white/10 rounded-full p-1 h-9">
              <TabsTrigger
                value="recent"
                className="rounded-full px-4 text-xs text-[#ccc] data-[state=active]:bg-[#FF6B2B]/15 data-[state=active]:text-white"
              >
                Recent
              </TabsTrigger>
              <TabsTrigger
                value="all"
                className="rounded-full px-4 text-xs text-[#ccc] data-[state=active]:bg-[#FF6B2B]/15 data-[state=active]:text-white"
              >
                View all
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="recent">{renderRows(recentSongs)}</TabsContent>
          <TabsContent value="all">{renderRows(songs)}</TabsContent>
        </section>
      </Tabs>

      {/* Confirmation dialog */}
      <AlertDialog
        open={Boolean(confirmSong)}
        onOpenChange={(open) => {
          if (!open) setConfirmSong(null);
        }}
      >
        <AlertDialogContent className="bg-[#1c1c1c] border border-white/10 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Send this gift now?</AlertDialogTitle>
            <AlertDialogDescription className="text-[#ccc]">
              This will email the recipient (and anyone who requested an unlock
              notification) that the HarmonyGift is ready.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="text-sm text-[#ccc]">
            <span className="text-white font-medium">
              {confirmSong ? displayTitle(confirmSong) : ""}
            </span>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={sending}
              className="border-white/15 bg-transparent text-white hover:bg-white/5"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={sending || !confirmSong}
              className="bg-[#FF6B2B] text-white hover:bg-[#ff7a45]"
              onClick={async (e) => {
                e.preventDefault();
                if (!confirmSong) return;

                setSending(true);
                try {
                  const res = await fetch(
                    `/api/songs/${confirmSong.id}/deliver-now`,
                    { method: "POST" },
                  );

                  if (!res.ok) {
                    const body = (await res.json().catch(() => null)) as
                      | { error?: string }
                      | null;
                    toast.error(body?.error ?? "Failed to send.");
                    return;
                  }

                  setQueuedDeliveries((prev) => ({
                    ...prev,
                    [confirmSong.id]: true,
                  }));
                  toast.success("Delivery queued.");
                  setConfirmSong(null);
                } catch {
                  toast.error("Failed to send.");
                } finally {
                  setSending(false);
                }
              }}
            >
              {sending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Sending…
                </>
              ) : (
                "Send"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
