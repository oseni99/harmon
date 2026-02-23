"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  Pencil,
  Plus,
  Search,
  Gift,
  Loader2,
  Mail,
  Send,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type HubRecipient = {
  id: string;
  name: string;
  relationship: string | null;
  giftCount: number;
  createdAt: string;
};

export type HubOccasion = {
  id: string;
  recipientId: string | null;
  recipientName: string | null;
  label: string;
  date: string | null;
  createdAt: string;
  hasSong: boolean;
};

export type HubSong = {
  id: string;
  slug: string;
  title: string | null;
  recipientId: string | null;
  recipientName: string | null;
  status: string;
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "?"
  );
}

function parseDateOnly(value: string) {
  const [y, m, d] = value.split("-").map((n) => Number(n));
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(date: string | null) {
  if (!date) return "Date TBD";
  const d = parseDateOnly(date);
  if (!d) return "Date TBD";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function daysUntil(date: string | null) {
  if (!date) return null;
  const d = parseDateOnly(date);
  if (!d) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  const diff = target.getTime() - today.getTime();
  return Math.max(0, Math.round(diff / (1000 * 60 * 60 * 24)));
}

function safeName(name: string) {
  return name.trim().length > 0 ? name.trim() : null;
}

async function apiJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const payload = (await res.json().catch(() => ({}))) as any;
  if (!res.ok) {
    const message =
      typeof payload?.error === "string" && payload.error.length > 0
        ? payload.error
        : "Request failed.";
    throw new Error(message);
  }
  return payload as T;
}

function RecipientCard({
  recipient,
  nextOccasion,
  onEdit,
  onGift,
}: {
  recipient: HubRecipient;
  nextOccasion: HubOccasion | null;
  onEdit: (recipient: HubRecipient) => void;
  onGift: (recipient: HubRecipient) => void;
}) {
  const displayName = safeName(recipient.name) ?? "Unnamed Recipient";
  const relationship = recipient.relationship?.trim()
    ? recipient.relationship.trim()
    : null;
  const nextLabel = nextOccasion ? nextOccasion.label : null;
  const nextDate = nextOccasion ? nextOccasion.date : null;
  const nextDays = nextOccasion ? daysUntil(nextOccasion.date) : null;

  return (
    <div className="rounded-xl border border-white/10 bg-[#1c1c1c] p-4 hover:border-[#FF6B2B]/30 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="size-14 border border-white/10 bg-white/5">
            <AvatarFallback className="bg-gradient-to-br from-white/10 to-white/0 text-white font-semibold">
              {initials(displayName)}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <p
                className={cn(
                  "text-[15px] font-semibold text-white truncate",
                  !safeName(recipient.name) && "opacity-80 italic",
                )}
              >
                {displayName}
              </p>
              <span className="text-[11px] text-[#ccc] border border-white/10 bg-white/5 rounded-full px-2 py-0.5 shrink-0">
                {recipient.giftCount}{" "}
                {recipient.giftCount === 1 ? "gift" : "gifts"}
              </span>
            </div>
            <p className="text-sm text-[#888] truncate mt-0.5">
              {relationship ?? "Set relationship"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onEdit(recipient)}
          className="inline-flex items-center justify-center size-9 rounded-full border border-white/10 bg-white/5 text-[#ccc] hover:text-white hover:bg-white/10 transition-colors"
          aria-label="Quick edit recipient"
          title="Quick edit"
        >
          <Pencil className="size-4" />
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          {nextOccasion ? (
            <p className="text-xs text-[#888] truncate">
              Next:{" "}
              <span className="text-[#ccc]">{nextLabel ?? "Occasion"}</span> ·{" "}
              <span className="text-[#ccc]">{formatDate(nextDate)}</span>
              {typeof nextDays === "number" ? ` · ${nextDays}d` : ""}
            </p>
          ) : (
            <p className="text-xs text-[#888] truncate">
              No upcoming occasions yet.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onGift(recipient)}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold bg-[#FF6B2B] text-white hover:bg-[#ff7a45] transition-colors shrink-0"
        >
          <Gift className="size-4" />
          Gift Now
        </button>
      </div>

      {!safeName(recipient.name) ? (
        <button
          type="button"
          onClick={() => onEdit(recipient)}
          className="mt-3 inline-flex text-xs text-[#FF6B2B] hover:text-[#ff7a45] transition-colors"
        >
          Set name →
        </button>
      ) : null}
    </div>
  );
}

function TimelineItem({
  occasion,
  recipientName,
}: {
  occasion: HubOccasion;
  recipientName: string;
}) {
  const dUntil = daysUntil(occasion.date);
  const urgent = typeof dUntil === "number" && dUntil <= 14;
  const dateLabel = formatDate(occasion.date);
  const label = occasion.label?.trim().length
    ? occasion.label.trim()
    : "Occasion";

  return (
    <div className="relative pl-6">
      <div className="absolute left-[7px] top-0 bottom-0 w-px bg-white/10" />
      <div
        className={cn(
          "absolute left-0 top-[10px] size-[14px] rounded-full border border-white/10 bg-[#141414]",
          urgent && "border-[#FF6B2B]/40",
        )}
      >
        <div
          className={cn(
            "absolute inset-[3px] rounded-full bg-white/10",
            urgent && "bg-[#FF6B2B]",
          )}
        />
      </div>

      <div className="rounded-xl border border-white/10 bg-[#141414] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-white truncate">
              {label}
            </p>
            <p className="text-sm text-[#ccc] truncate mt-0.5">
              for {recipientName}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-[#ccc] border border-white/10 bg-white/5 rounded-full px-2 py-0.5">
              {dateLabel}
            </span>
            {typeof dUntil === "number" ? (
              <span
                className={cn(
                  "text-[11px] border rounded-full px-2 py-0.5",
                  urgent
                    ? "text-[#FF6B2B] border-[#FF6B2B]/30 bg-[#FF6B2B]/10"
                    : "text-[#888] border-white/10 bg-white/5",
                )}
              >
                {dUntil}d
              </span>
            ) : null}
          </div>
        </div>

        {occasion.hasSong ? (
          <p className="text-xs text-[#888] mt-3">
            You already started a gift for this occasion.
          </p>
        ) : (
          <p className="text-xs text-[#888] mt-3">
            No gift yet — start early to make it feel magical.
          </p>
        )}
      </div>
    </div>
  );
}

export function PeopleHub({
  recipients: initialRecipients,
  occasions: initialOccasions,
  songs: initialSongs,
  baseUrl,
}: {
  recipients: HubRecipient[];
  occasions: HubOccasion[];
  songs: HubSong[];
  baseUrl: string;
}) {
  const [recipients, setRecipients] =
    useState<HubRecipient[]>(initialRecipients);
  const [occasions, setOccasions] = useState<HubOccasion[]>(initialOccasions);
  const songs = initialSongs;

  const [query, setQuery] = useState("");

  const [addRecipientOpen, setAddRecipientOpen] = useState(false);
  const [creatingRecipient, setCreatingRecipient] = useState(false);
  const [newName, setNewName] = useState("");
  const [newRelationship, setNewRelationship] = useState("");

  const [editRecipient, setEditRecipient] = useState<HubRecipient | null>(null);
  const [savingRecipient, setSavingRecipient] = useState(false);
  const [editName, setEditName] = useState("");
  const [editRelationship, setEditRelationship] = useState("");

  const [addOccasionOpen, setAddOccasionOpen] = useState(false);
  const [creatingOccasion, setCreatingOccasion] = useState(false);
  const [occasionRecipientId, setOccasionRecipientId] = useState<string>("");
  const [occasionLabel, setOccasionLabel] = useState("");
  const [occasionDate, setOccasionDate] = useState("");

  // Gift dialog state
  const [giftRecipient, setGiftRecipient] = useState<HubRecipient | null>(null);
  const [giftSongId, setGiftSongId] = useState<string>("");
  const [giftEmail, setGiftEmail] = useState("");
  const [sendingGift, setSendingGift] = useState(false);

  useEffect(() => {
    if (!editRecipient) return;
    setEditName(editRecipient.name ?? "");
    setEditRelationship(editRecipient.relationship ?? "");
  }, [editRecipient]);

  useEffect(() => {
    if (occasionRecipientId) return;
    if (recipients.length > 0) setOccasionRecipientId(recipients[0]!.id);
  }, [occasionRecipientId, recipients]);

  const nextOccasionByRecipient = useMemo(() => {
    const map = new Map<string, HubOccasion>();
    const sorted = occasions.slice().sort((a, b) => {
      const aTime = a.date
        ? new Date(a.date).getTime()
        : Number.POSITIVE_INFINITY;
      const bTime = b.date
        ? new Date(b.date).getTime()
        : Number.POSITIVE_INFINITY;
      return aTime - bTime;
    });
    for (const o of sorted) {
      if (!o.recipientId) continue;
      if (!map.has(o.recipientId)) map.set(o.recipientId, o);
    }
    return map;
  }, [occasions]);

  const filteredRecipients = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recipients;
    return recipients.filter((r) => {
      const name = (safeName(r.name) ?? "").toLowerCase();
      const rel = (r.relationship ?? "").toLowerCase();
      return name.includes(q) || rel.includes(q);
    });
  }, [query, recipients]);

  const sortedTimeline = useMemo(() => {
    return occasions
      .slice()
      .sort((a, b) => {
        const aTime = a.date
          ? new Date(a.date).getTime()
          : Number.POSITIVE_INFINITY;
        const bTime = b.date
          ? new Date(b.date).getTime()
          : Number.POSITIVE_INFINITY;
        return aTime - bTime;
      })
      .slice(0, 25);
  }, [occasions]);

  // Filter songs that are ready to send (completed status)
  const readySongs = useMemo(() => {
    return songs.filter(
      (s) => s.status === "delivered" || s.status === "ready",
    );
  }, [songs]);

  // Get songs for the selected gift recipient (or all songs if none specific)
  const songsForGiftRecipient = useMemo(() => {
    if (!giftRecipient) return [];
    const recipientSongs = readySongs.filter(
      (s) => s.recipientId === giftRecipient.id,
    );
    // If no songs for this recipient, show all available songs
    return recipientSongs.length > 0 ? recipientSongs : readySongs;
  }, [giftRecipient, readySongs]);

  // Set default song and clear email when gift dialog opens
  useEffect(() => {
    if (!giftRecipient) {
      setGiftSongId("");
      setGiftEmail("");
      return;
    }
    // Default to first available song
    if (songsForGiftRecipient.length > 0 && !giftSongId) {
      setGiftSongId(songsForGiftRecipient[0]!.id);
    }
  }, [giftRecipient, songsForGiftRecipient, giftSongId]);

  const handleSendGift = async () => {
    if (!giftRecipient) return;
    const email = giftEmail.trim();
    if (!email) {
      toast.error("Please enter an email address.");
      return;
    }
    if (!giftSongId) {
      toast.error("Please select a song to send.");
      return;
    }

    const selectedSong = songs.find((s) => s.id === giftSongId);
    if (!selectedSong) {
      toast.error("Song not found.");
      return;
    }

    setSendingGift(true);
    try {
      await apiJson("/api/gifts/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          songId: giftSongId,
          recipientEmail: email,
          recipientName: safeName(giftRecipient.name) ?? "Someone Special",
        }),
      });

      toast.success(`Gift sent to ${email}!`);
      setGiftRecipient(null);
      setGiftSongId("");
      setGiftEmail("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send gift.");
    } finally {
      setSendingGift(false);
    }
  };

  const handleCreateRecipient = async () => {
    const name = newName.trim();
    const relationship = newRelationship.trim();
    if (!name) {
      toast.error("Please enter a name.");
      return;
    }

    setCreatingRecipient(true);
    try {
      const { recipient } = await apiJson<{ recipient: HubRecipient }>(
        "/api/recipients",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            name,
            relationship: relationship.length ? relationship : null,
          }),
        },
      );

      setRecipients((prev) => [recipient, ...prev]);
      toast.success("Recipient added.");
      setAddRecipientOpen(false);
      setNewName("");
      setNewRelationship("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to add recipient.",
      );
    } finally {
      setCreatingRecipient(false);
    }
  };

  const handleSaveRecipient = async () => {
    if (!editRecipient) return;
    const name = editName.trim();
    const relationship = editRelationship.trim();
    if (!name) {
      toast.error("Name can’t be empty.");
      return;
    }

    setSavingRecipient(true);
    try {
      const { recipient } = await apiJson<{ recipient: HubRecipient }>(
        `/api/recipients/${encodeURIComponent(editRecipient.id)}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            name,
            relationship: relationship.length ? relationship : null,
          }),
        },
      );

      setRecipients((prev) =>
        prev.map((r) => (r.id === recipient.id ? { ...r, ...recipient } : r)),
      );
      setOccasions((prev) =>
        prev.map((o) =>
          o.recipientId === recipient.id
            ? { ...o, recipientName: recipient.name }
            : o,
        ),
      );
      toast.success("Saved.");
      setEditRecipient(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSavingRecipient(false);
    }
  };

  const handleCreateOccasion = async () => {
    if (!occasionRecipientId) {
      toast.error("Pick a recipient first.");
      return;
    }
    const label = occasionLabel.trim();
    const date = occasionDate.trim();
    if (!label) {
      toast.error("Please enter an occasion name.");
      return;
    }
    if (!date) {
      toast.error("Please pick a date.");
      return;
    }

    setCreatingOccasion(true);
    try {
      const { occasion } = await apiJson<{ occasion: HubOccasion }>(
        "/api/occasions",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            recipientId: occasionRecipientId,
            label,
            date,
          }),
        },
      );

      setOccasions((prev) => [occasion, ...prev]);
      toast.success("Occasion added.");
      setAddOccasionOpen(false);
      setOccasionLabel("");
      setOccasionDate("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to add occasion.",
      );
    } finally {
      setCreatingOccasion(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px] items-start">
      {/* Left column: recipients */}
      <section className="min-w-0 space-y-4">
        <div>
          <h2 className="text-[13px] uppercase tracking-wider text-[#888]">
            Recipients
          </h2>
          <p className="text-sm text-[#ccc] mt-1">
            Keep your circle close — and your gifts closer.
          </p>
        </div>

        {/* Search bar - full width */}
        <div className="relative">
          <Search className="size-4 text-[#888] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people…"
            className={cn(
              "pl-9 bg-[#1c1c1c] border-white/10 text-white placeholder:text-[#888]",
              "focus-visible:ring-[#FF6B2B]/30 focus-visible:border-[#FF6B2B]/40",
            )}
          />
        </div>

        {/* Filter row: count on left, add button on right */}
        <div className="flex items-center justify-between">
          <p className="text-xs text-[#888]">
            Showing {filteredRecipients.length} of {recipients.length}
          </p>
          <Button
            type="button"
            onClick={() => setAddRecipientOpen(true)}
            className="rounded-full bg-white/5 border border-white/10 text-white hover:bg-white/10"
          >
            <Plus className="size-4 text-[#FF6B2B]" />
            Add Recipient
          </Button>
        </div>

        {recipients.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 bg-[#1c1c1c] p-10 text-center">
            <div className="mx-auto size-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
              <Plus className="size-5 text-[#FF6B2B]" />
            </div>
            <p className="text-sm text-[#ccc] mt-4">
              Add your first recipient.
            </p>
            <p className="text-xs text-[#888] mt-2">
              Build a little address book for thoughtful gifting.
            </p>
            <button
              type="button"
              onClick={() => setAddRecipientOpen(true)}
              className="mt-5 inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-semibold bg-[#FF6B2B] text-white hover:bg-[#ff7a45] transition-colors"
            >
              Add Recipient
            </button>
          </div>
        ) : filteredRecipients.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#1c1c1c] p-10 text-center">
            <p className="text-sm text-[#ccc]">No matches.</p>
            <p className="text-xs text-[#888] mt-2">Try a different name.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {filteredRecipients.map((r) => (
              <RecipientCard
                key={r.id}
                recipient={r}
                nextOccasion={nextOccasionByRecipient.get(r.id) ?? null}
                onEdit={(rec) => setEditRecipient(rec)}
                onGift={(rec) => setGiftRecipient(rec)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Right column: timeline */}
      <aside className="rounded-xl border border-white/10 bg-[#1c1c1c] p-4">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[13px] uppercase tracking-wider text-[#888]">
              Occasions Timeline
            </h2>
            <p className="text-sm text-[#ccc] mt-1">
              Upcoming moments — sorted by urgency.
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setAddOccasionOpen(true)}
            disabled={recipients.length === 0}
            className={cn(
              "rounded-full bg-white/5 border border-white/10 text-white hover:bg-white/10",
              recipients.length === 0 && "opacity-50 cursor-not-allowed",
            )}
          >
            <CalendarDays className="size-4 text-[#FF6B2B]" />
            Add Occasion
          </Button>
        </div>

        <div className="mt-4">
          {sortedTimeline.length === 0 ? (
            <button
              type="button"
              onClick={() => setAddOccasionOpen(true)}
              disabled={recipients.length === 0}
              className={cn(
                "w-full text-left rounded-xl border border-dashed border-white/15 bg-[#141414] p-5",
                "hover:border-[#FF6B2B]/35 transition-colors",
                recipients.length === 0 && "opacity-60 cursor-not-allowed",
              )}
            >
              <div className="flex items-start gap-3">
                <div className="size-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                  <CalendarDays className="size-5 text-[#FF6B2B]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-white">
                    Add your first occasion
                  </p>
                  <p className="text-sm text-[#888] mt-1">
                    {recipients.length === 0
                      ? "Add a recipient first, then schedule a moment."
                      : "Birthdays, anniversaries, and anything that matters."}
                  </p>
                </div>
              </div>
            </button>
          ) : (
            <div className="space-y-4">
              {sortedTimeline.map((o) => {
                const rName =
                  safeName(o.recipientName ?? "") ??
                  safeName(
                    recipients.find((r) => r.id === o.recipientId)?.name ?? "",
                  ) ??
                  "Someone Special";
                return (
                  <TimelineItem key={o.id} occasion={o} recipientName={rName} />
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Add recipient dialog */}
      <Dialog open={addRecipientOpen} onOpenChange={setAddRecipientOpen}>
        <DialogContent className="bg-[#1c1c1c] border-white/10 text-white rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-white">Add recipient</DialogTitle>
            <DialogDescription className="text-[#888]">
              Create a person in your gifting circle.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-[#888] uppercase tracking-wider">
                Name
              </label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Babe"
                className={cn(
                  "mt-2 bg-[#141414] border-white/10 text-white placeholder:text-[#888]",
                  "focus-visible:ring-[#FF6B2B]/30 focus-visible:border-[#FF6B2B]/40",
                )}
              />
            </div>
            <div>
              <label className="text-xs text-[#888] uppercase tracking-wider">
                Relationship (optional)
              </label>
              <Input
                value={newRelationship}
                onChange={(e) => setNewRelationship(e.target.value)}
                placeholder="e.g. Wife"
                className={cn(
                  "mt-2 bg-[#141414] border-white/10 text-white placeholder:text-[#888]",
                  "focus-visible:ring-[#FF6B2B]/30 focus-visible:border-[#FF6B2B]/40",
                )}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-full"
              onClick={() => setAddRecipientOpen(false)}
              disabled={creatingRecipient}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleCreateRecipient()}
              disabled={creatingRecipient}
              className="bg-[#FF6B2B] text-white hover:bg-[#ff7a45] rounded-full"
            >
              {creatingRecipient ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Adding…
                </>
              ) : (
                "Add"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit recipient dialog */}
      <Dialog
        open={Boolean(editRecipient)}
        onOpenChange={(open) => !open && setEditRecipient(null)}
      >
        <DialogContent className="bg-[#1c1c1c] border-white/10 text-white rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-white">Quick edit</DialogTitle>
            <DialogDescription className="text-[#888]">
              Update name and relationship without leaving the page.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-[#888] uppercase tracking-wider">
                Name
              </label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Name"
                className={cn(
                  "mt-2 bg-[#141414] border-white/10 text-white placeholder:text-[#888]",
                  "focus-visible:ring-[#FF6B2B]/30 focus-visible:border-[#FF6B2B]/40",
                )}
              />
            </div>
            <div>
              <label className="text-xs text-[#888] uppercase tracking-wider">
                Relationship
              </label>
              <Input
                value={editRelationship}
                onChange={(e) => setEditRelationship(e.target.value)}
                placeholder="e.g. Wife"
                className={cn(
                  "mt-2 bg-[#141414] border-white/10 text-white placeholder:text-[#888]",
                  "focus-visible:ring-[#FF6B2B]/30 focus-visible:border-[#FF6B2B]/40",
                )}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-full"
              onClick={() => setEditRecipient(null)}
              disabled={savingRecipient}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleSaveRecipient()}
              disabled={savingRecipient}
              className="bg-[#FF6B2B] text-white hover:bg-[#ff7a45] rounded-full"
            >
              {savingRecipient ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Save"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add occasion dialog */}
      <Dialog open={addOccasionOpen} onOpenChange={setAddOccasionOpen}>
        <DialogContent className="bg-[#1c1c1c] border-white/10 text-white rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-white">Add occasion</DialogTitle>
            <DialogDescription className="text-[#888]">
              Put a date on the calendar so gifting feels effortless.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-[#888] uppercase tracking-wider">
                Recipient
              </label>
              <Select
                value={occasionRecipientId}
                onValueChange={(v) => setOccasionRecipientId(v)}
                disabled={recipients.length === 0}
              >
                <SelectTrigger className="mt-2 bg-[#141414] border-white/10 text-white">
                  <SelectValue placeholder="Pick a recipient" />
                </SelectTrigger>
                <SelectContent className="bg-[#1c1c1c] border-white/10 text-white">
                  {recipients.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {safeName(r.name) ?? "Unnamed Recipient"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs text-[#888] uppercase tracking-wider">
                Occasion
              </label>
              <Input
                value={occasionLabel}
                onChange={(e) => setOccasionLabel(e.target.value)}
                placeholder="e.g. Anniversary"
                className={cn(
                  "mt-2 bg-[#141414] border-white/10 text-white placeholder:text-[#888]",
                  "focus-visible:ring-[#FF6B2B]/30 focus-visible:border-[#FF6B2B]/40",
                )}
              />
            </div>

            <div>
              <label className="text-xs text-[#888] uppercase tracking-wider">
                Date
              </label>
              <Input
                type="date"
                value={occasionDate}
                onChange={(e) => setOccasionDate(e.target.value)}
                className={cn(
                  "mt-2 bg-[#141414] border-white/10 text-white",
                  "focus-visible:ring-[#FF6B2B]/30 focus-visible:border-[#FF6B2B]/40",
                )}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-full"
              onClick={() => setAddOccasionOpen(false)}
              disabled={creatingOccasion}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleCreateOccasion()}
              disabled={creatingOccasion || recipients.length === 0}
              className="bg-[#FF6B2B] text-white hover:bg-[#ff7a45] rounded-full"
            >
              {creatingOccasion ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Adding…
                </>
              ) : (
                "Add"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Send gift dialog */}
      <Dialog
        open={Boolean(giftRecipient)}
        onOpenChange={(open) => !open && setGiftRecipient(null)}
      >
        <DialogContent className="bg-[#1c1c1c] border-white/10 text-white rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Mail className="size-5 text-[#FF6B2B]" />
              Send Gift
            </DialogTitle>
            <DialogDescription className="text-[#888]">
              Send a gift link for{" "}
              <span className="text-[#ccc]">
                {safeName(giftRecipient?.name ?? "") ?? "this recipient"}
              </span>{" "}
              directly to their inbox.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {songsForGiftRecipient.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#141414] p-6 text-center">
                <p className="text-sm text-[#ccc]">No songs ready to send.</p>
                <p className="text-xs text-[#888] mt-2">
                  Create a song first, then come back to send it as a gift.
                </p>
              </div>
            ) : (
              <>
                <div>
                  <label className="text-xs text-[#888] uppercase tracking-wider">
                    Select Song
                  </label>
                  <Select
                    value={giftSongId}
                    onValueChange={(v) => setGiftSongId(v)}
                  >
                    <SelectTrigger className="mt-2 bg-[#141414] border-white/10 text-white">
                      <SelectValue placeholder="Pick a song" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1c1c1c] border-white/10 text-white">
                      {songsForGiftRecipient.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.title ||
                            (s.recipientName
                              ? `Song for ${s.recipientName}`
                              : s.slug)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs text-[#888] uppercase tracking-wider">
                    Recipient Email
                  </label>
                  <Input
                    type="email"
                    value={giftEmail}
                    onChange={(e) => setGiftEmail(e.target.value)}
                    placeholder="their@email.com"
                    className={cn(
                      "mt-2 bg-[#141414] border-white/10 text-white placeholder:text-[#888]",
                      "focus-visible:ring-[#FF6B2B]/30 focus-visible:border-[#FF6B2B]/40",
                    )}
                  />
                </div>

                {giftSongId && (
                  <div className="rounded-lg border border-white/10 bg-[#141414] p-3">
                    <p className="text-xs text-[#888]">Gift link preview:</p>
                    <p className="text-sm text-[#ccc] mt-1 truncate">
                      {baseUrl}/s/{songs.find((s) => s.id === giftSongId)?.slug}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-full"
              onClick={() => setGiftRecipient(null)}
              disabled={sendingGift}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleSendGift()}
              disabled={
                sendingGift ||
                songsForGiftRecipient.length === 0 ||
                !giftSongId ||
                !giftEmail.trim()
              }
              className="bg-[#FF6B2B] text-white hover:bg-[#ff7a45] rounded-full"
            >
              {sendingGift ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  <Send className="size-4" />
                  Send Gift
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
