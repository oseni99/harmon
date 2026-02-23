import { formatDistanceToNowStrict } from "date-fns";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { QuickActions } from "@/components/dashboard/quick-actions";
import {
  SongLibrary,
  type DashboardSong,
} from "@/components/dashboard/song-library";
import {
  ActivityFeed,
  type DashboardActivity,
} from "@/components/dashboard/activity-feed";
import {
  UpcomingOccasions,
  type UpcomingOccasion,
} from "@/components/dashboard/upcoming-occasions";
import {
  RecipientsGrid,
  type DashboardRecipient,
} from "@/components/dashboard/recipients-grid";
import {
  NowPlaying,
  type NowPlayingTrack,
} from "@/components/dashboard/now-playing";
import {
  UpcomingDrops,
  type UpcomingDrop,
} from "@/components/dashboard/upcoming-drops";
import { requireAuthContext } from "@/lib/auth";
import { getOverviewData } from "@/lib/dashboard/queries";

export const runtime = "nodejs";

function hueFromId(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 360;
}

function genreLabel(genre: string) {
  if (genre === "rnb") return "R&B";
  return genre.charAt(0).toUpperCase() + genre.slice(1);
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "?"
  );
}

export default async function DashboardPage() {
  const { supabaseUserId } = await requireAuthContext();

  let overview: Awaited<ReturnType<typeof getOverviewData>> | null = null;
  let loadError: string | null = null;

  try {
    overview = await getOverviewData(supabaseUserId);
  } catch (err) {
    loadError =
      err instanceof Error ? err.message : "Failed to load dashboard.";
  }

  if (!overview) {
    return (
      <main className="px-4 py-6 lg:px-8 lg:py-8">
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {loadError ?? "Failed to load dashboard."}
        </div>
      </main>
    );
  }

  const userName = overview.profile.name?.trim() || "there";

  const songsById = new Map(overview.songs.map((s) => [s.id, s]));

  const songs: DashboardSong[] = overview.songs.slice(0, 6).map((s) => ({
    id: s.id,
    slug: s.slug,
    title: s.title,
    recipientName: s.recipientName,
    occasionLabel: s.occasionLabel,
    genre: genreLabel(s.genre),
    status: s.status,
    coverHue: hueFromId(s.id),
    audioUrl: s.audioUrl,
  }));

  const now = Date.now();
  const upcomingDrops: UpcomingDrop[] = overview.songs
    .filter((s) => !!s.dropAt && new Date(s.dropAt).getTime() > now)
    .sort(
      (a, b) => new Date(a.dropAt!).getTime() - new Date(b.dropAt!).getTime(),
    )
    .slice(0, 3)
    .map((s) => ({
      id: s.id,
      title: s.title,
      recipientName: s.recipientName,
      dropAt: s.dropAt!,
      coverHue: hueFromId(s.id),
    }));

  const today = new Date();
  const upcomingOccasions: UpcomingOccasion[] = overview.occasions
    .slice(0, 4)
    .map((o) => {
      const date = o.date ? new Date(o.date) : null;
      const daysUntil = date
        ? Math.max(
            0,
            Math.ceil(
              (date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
            ),
          )
        : 0;

      const dateLabel = date
        ? date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "—";

      const hasSong = overview.songs.some((s) => s.occasionId === o.id);

      return {
        id: o.id,
        recipientName: o.recipientName ?? "—",
        occasionLabel: o.label,
        dateLabel,
        daysUntil,
        hasSong,
      };
    });

  const recipients: DashboardRecipient[] = overview.recipients.map((r) => {
    const songCount = overview.songs.filter(
      (s) => s.recipientId === r.id,
    ).length;
    const nextOccasion = overview.occasions.find((o) => o.recipientId === r.id);
    return {
      id: r.id,
      name: r.name,
      relationship: r.relationship,
      songCount,
      initials: initials(r.name),
      nextOccasionLabel: nextOccasion ? nextOccasion.label : null,
    };
  });

  const allowedActivityTypes = new Set<DashboardActivity["type"]>([
    "first_listen",
    "lyrics_edited",
    "song_delivered",
    "drop_scheduled",
    "biographer_started",
  ]);

  const activities: DashboardActivity[] = overview.activity
    .map((a) => {
      const when = a.createdAt ? new Date(a.createdAt) : new Date();
      const timestamp = formatDistanceToNowStrict(when, { addSuffix: true });

      const type = allowedActivityTypes.has(a.type as any)
        ? (a.type as DashboardActivity["type"])
        : null;

      if (!type) return null;

      const song = a.songId ? songsById.get(a.songId) : null;
      const recipientName = song?.recipientName ?? null;
      const songTitle = song?.title ?? null;

      let description = "Activity";
      if (type === "first_listen")
        description = "Someone heard the gift for the first time";
      if (type === "lyrics_edited") description = "You edited the lyrics";
      if (type === "song_delivered") description = "Song delivered";
      if (type === "drop_scheduled") {
        const dropAt = (a.metadata as any)?.dropAt
          ? new Date((a.metadata as any).dropAt)
          : null;
        description = dropAt
          ? `Scheduled delivery for ${dropAt.toLocaleDateString("en-US")}`
          : "Scheduled delivery";
      }
      if (type === "biographer_started")
        description = "Started a biographer session";

      return {
        id: a.id,
        type,
        songTitle,
        recipientName,
        timestamp,
        description,
      };
    })
    .filter(Boolean) as DashboardActivity[];

  const nowPlaying: NowPlayingTrack | null = overview.nowPlaying
    ? {
        title: overview.nowPlaying.title,
        recipientName: overview.nowPlaying.recipientName,
        genre: overview.nowPlaying.genre
          ? genreLabel(overview.nowPlaying.genre)
          : null,
        audioUrl: overview.nowPlaying.audioUrl,
      }
    : null;

  return (
    <>
      <DashboardHeader
        userName={userName}
        upcomingDrops={overview.stats.upcomingDrops}
      />

      <main className="px-4 py-6 lg:px-8 lg:py-8 space-y-6">
        {/* Greeting for mobile */}
        <div className="lg:hidden">
          <h2 className="text-lg font-bold text-foreground">
            Welcome back, {userName}
          </h2>
          <p className="text-sm text-muted-foreground">
            {overview.stats.upcomingDrops} upcoming drops
          </p>
        </div>

        <StatsCards stats={overview.stats} loading={false} />

        <section>
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Quick Actions
          </h3>
          <QuickActions />
        </section>

        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3 space-y-6">
            <NowPlaying track={nowPlaying} />
            <SongLibrary songs={songs} loading={false} />
          </div>
          <div className="lg:col-span-2 space-y-6">
            <ActivityFeed activities={activities} />
            <UpcomingDrops drops={upcomingDrops} />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <UpcomingOccasions occasions={upcomingOccasions} />
          <RecipientsGrid recipients={recipients} />
        </div>
      </main>
    </>
  );
}
