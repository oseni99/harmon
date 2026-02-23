import { formatDistanceToNowStrict } from "date-fns";

export type DashboardActivityType =
  | "first_listen"
  | "lyrics_edited"
  | "song_delivered"
  | "drop_scheduled"
  | "biographer_started"
  | "audio_ready";

export type DashboardActivityEvent = {
  id: string;
  type: DashboardActivityType;
  metadata: unknown;
  createdAt: string;
  songId: string | null;
  songTitle: string | null;
  recipientName: string | null;
};

export type DashboardActivityItem = {
  id: string;
  type: DashboardActivityType;
  count: number;
  songTitle: string | null;
  recipientName: string | null;
  timestampLabel: string;
  primaryText: string;
  secondaryText: string | null;
};

export type ActivityRow = {
  id: string;
  type: string;
  metadata: unknown;
  createdAt: string;
  songId: string | null;
};

function normalizeType(type: string): DashboardActivityType | null {
  const allowed = new Set<DashboardActivityType>([
    "first_listen",
    "lyrics_edited",
    "song_delivered",
    "drop_scheduled",
    "biographer_started",
    "audio_ready",
  ]);
  return allowed.has(type as DashboardActivityType)
    ? (type as DashboardActivityType)
    : null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null;
  if (Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function formatDropDate(dropAt: string) {
  const date = new Date(dropAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function secondaryTextForEvent({
  songTitle,
  recipientName,
}: {
  songTitle: string | null;
  recipientName: string | null;
}) {
  if (songTitle && recipientName) return `${songTitle} · ${recipientName}`;
  if (songTitle) return songTitle;
  if (recipientName) return `For ${recipientName}`;
  return null;
}

function primaryTextForGroup(
  type: DashboardActivityType,
  count: number,
  metadata: unknown,
): string {
  if (type === "lyrics_edited") {
    return count === 1 ? "You edited lyrics" : `You edited lyrics ${count} times`;
  }

  if (type === "biographer_started") {
    return count === 1
      ? "You started a biographer session"
      : `You started a biographer session ${count} times`;
  }

  if (type === "drop_scheduled") {
    if (count === 1) {
      const dropAt = asRecord(metadata)?.dropAt;
      const formatted =
        typeof dropAt === "string" ? formatDropDate(dropAt) : null;
      return formatted ? `Scheduled a drop for ${formatted}` : "Scheduled a drop";
    }
    return `Scheduled a drop ${count} times`;
  }

  if (type === "song_delivered") {
    return count === 1 ? "You sent a gift" : `You sent ${count} gifts`;
  }

  if (type === "audio_ready") {
    return count === 1 ? "Audio is ready to send" : `Audio was rendered ${count} times`;
  }

  // first_listen
  return count === 1 ? "FIRST LISTEN" : `FIRST LISTEN ×${count}`;
}

function canGroupConsecutive(
  prev: DashboardActivityEvent,
  next: DashboardActivityEvent,
) {
  if (prev.type !== next.type) return false;
  if ((prev.songId ?? null) !== (next.songId ?? null)) return false;

  const prevTime = new Date(prev.createdAt).getTime();
  const nextTime = new Date(next.createdAt).getTime();
  if (Number.isNaN(prevTime) || Number.isNaN(nextTime)) return false;
  if (prevTime < nextTime) return false;

  const windowMs = 6 * 60 * 60 * 1000;
  return prevTime - nextTime <= windowMs;
}

export function buildGroupedActivityItems({
  rows,
  songsById,
  maxItems,
  now = new Date(),
}: {
  rows: ActivityRow[];
  songsById: Map<string, { title: string | null; recipientName: string | null }>;
  maxItems?: number;
  now?: Date;
}): DashboardActivityItem[] {
  const events: DashboardActivityEvent[] = rows
    .map((r) => {
      const type = normalizeType(r.type);
      if (!type) return null;
      const song = r.songId ? songsById.get(r.songId) : null;
      return {
        id: r.id,
        type,
        metadata: r.metadata,
        createdAt: r.createdAt,
        songId: r.songId,
        songTitle: song?.title ?? null,
        recipientName: song?.recipientName ?? null,
      };
    })
    .filter(Boolean) as DashboardActivityEvent[];

  const groups: DashboardActivityEvent[][] = [];

  for (const event of events) {
    const current = groups.at(-1);
    if (!current) {
      groups.push([event]);
      continue;
    }

    const prev = current[current.length - 1]!;
    if (canGroupConsecutive(prev, event)) {
      current.push(event);
      continue;
    }

    groups.push([event]);
  }

  const items = groups.map((group) => {
    const head = group[0]!;
    const timestampLabel = formatDistanceToNowStrict(new Date(head.createdAt), {
      addSuffix: true,
    });
    const count = group.length;

    return {
      id: head.id,
      type: head.type,
      count,
      songTitle: head.songTitle,
      recipientName: head.recipientName,
      timestampLabel,
      primaryText: primaryTextForGroup(head.type, count, head.metadata),
      secondaryText: secondaryTextForEvent({
        songTitle: head.songTitle,
        recipientName: head.recipientName,
      }),
    };
  });

  if (typeof maxItems === "number") return items.slice(0, maxItems);
  return items;
}
