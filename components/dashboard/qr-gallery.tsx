"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy, Download, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SongStatus } from "@/lib/dashboard/queries";

type QrGallerySong = {
  id: string;
  slug: string;
  title: string | null;
  recipientName: string | null;
  deliveredAt: string | null;
  status: SongStatus;
  createdAt: string;
};

function displayTitle(
  song: Pick<QrGallerySong, "title" | "recipientName" | "slug">,
) {
  return (
    song.title ||
    (song.recipientName ? `Song for ${song.recipientName}` : null) ||
    song.slug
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

function QrCard({ song, baseUrl }: { song: QrGallerySong; baseUrl: string }) {
  const giftUrl = `${baseUrl}/s/${song.slug}`;
  const titleMissing = !song.title || !song.title.trim();
  const isDelivered = Boolean(song.deliveredAt);
  const title = displayTitle(song);
  const recipientLabel = song.recipientName?.trim()
    ? `for ${song.recipientName.trim()}`
    : "for Someone Special";

  return (
    <div className="group rounded-xl border border-white/10 bg-[#1c1c1c] overflow-hidden transition-all duration-200 hover:border-[#FF6B2B]/40 hover:shadow-[0_0_20px_rgba(255,107,43,0.15)]">
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              className={cn(
                "text-[15px] font-semibold text-white truncate",
                titleMissing && "opacity-70 italic",
              )}
            >
              {titleMissing ? "Untitled" : title}
            </p>
            <p className="text-sm text-[#ccc] truncate mt-0.5">
              {recipientLabel}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {titleMissing ? (
              <span className="text-[11px] text-[#ccc] border border-white/10 bg-white/5 rounded-full px-2 py-0.5">
                Untitled
              </span>
            ) : null}
            {isDelivered ? (
              <span className="text-[11px] font-medium text-[#22C55E] border border-[#22C55E]/30 bg-[#22C55E]/10 rounded-full px-2 py-0.5">
                Delivered
              </span>
            ) : (
              <span className="text-[11px] text-[#888] border border-white/10 bg-white/5 rounded-full px-2 py-0.5">
                Draft
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-center">
          <div className="rounded-xl bg-white p-3">
            <img
              src={`/api/songs/${song.id}/qr`}
              alt={`QR code for ${title}`}
              className="h-40 w-40"
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </div>
        </div>

        <div
          className={cn(
            "flex items-center justify-between",
            "opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity",
          )}
        >
          <a
            href={`/api/songs/${song.id}/qr`}
            download={`harmonygift-${song.slug}.png`}
            className="inline-flex items-center justify-center size-9 rounded-full border border-white/10 bg-white/5 text-[#ccc] hover:text-white hover:bg-white/10 transition-colors"
            title="Download QR"
            aria-label="Download QR code"
          >
            <Download className="size-4" />
          </a>
          <button
            type="button"
            onClick={async () => {
              try {
                await copyText(giftUrl);
                toast.success("Link copied.");
              } catch {
                toast.error("Failed to copy.");
              }
            }}
            className="inline-flex items-center justify-center size-9 rounded-full border border-white/10 bg-white/5 text-[#ccc] hover:text-white hover:bg-white/10 transition-colors"
            title="Copy link"
            aria-label="Copy gift link"
          >
            <Copy className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function QrGallery({
  songs,
  baseUrl,
}: {
  songs: QrGallerySong[];
  baseUrl: string;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"newest" | "alpha">("newest");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = songs.slice();

    if (q) {
      list = list.filter((s) => {
        const title = displayTitle(s).toLowerCase();
        const recipient = (s.recipientName ?? "").toLowerCase();
        return (
          title.includes(q) ||
          recipient.includes(q) ||
          s.slug.toLowerCase().includes(q)
        );
      });
    }

    if (sort === "alpha") {
      list.sort((a, b) => displayTitle(a).localeCompare(displayTitle(b)));
    } else {
      list.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }

    return list;
  }, [songs, query, sort]);

  return (
    <section className="space-y-4">
      {/* Search bar - full width */}
      <div className="relative">
        <Search className="size-4 text-[#888] absolute left-3 top-1/2 -translate-y-1/2" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by song or recipient…"
          className={cn(
            "pl-9 bg-[#1c1c1c] border-white/10 text-white placeholder:text-[#888]",
            "focus-visible:ring-[#FF6B2B]/30 focus-visible:border-[#FF6B2B]/40",
          )}
        />
      </div>

      {/* Filter row: count on left, sort on right */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-[#888]">
          Showing {filtered.length} of {songs.length}
        </p>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#888] uppercase tracking-wider">
            Sort by
          </span>
          <Select value={sort} onValueChange={(v) => setSort(v as any)}>
            <SelectTrigger className="bg-[#1c1c1c] border-white/10 text-white">
              <SelectValue placeholder="Newest" />
            </SelectTrigger>
            <SelectContent className="bg-[#1c1c1c] border-white/10 text-white">
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="alpha">Alphabetical</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {songs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 bg-[#1c1c1c] p-10 text-center">
          <p className="text-sm text-[#ccc]">No gifts yet.</p>
          <p className="text-xs text-[#888] mt-2">
            Create your first song, then come back to grab its QR card.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#1c1c1c] p-10 text-center">
          <p className="text-sm text-[#ccc]">No matches.</p>
          <p className="text-xs text-[#888] mt-2">
            Try a different song name or recipient.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((song) => (
            <QrCard key={song.id} song={song} baseUrl={baseUrl} />
          ))}
        </div>
      )}
    </section>
  );
}
