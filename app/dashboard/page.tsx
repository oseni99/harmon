import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { QuickActions } from "@/components/dashboard/quick-actions";
import {
  SongLibrary,
  type DashboardSong,
} from "@/components/dashboard/song-library";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import {
  UpcomingOccasions,
  type UpcomingOccasion,
} from "@/components/dashboard/upcoming-occasions";
import {
  RecipientsGrid,
  type DashboardRecipient,
} from "@/components/dashboard/recipients-grid";
import {
  UpcomingDrops,
  type UpcomingDrop,
} from "@/components/dashboard/upcoming-drops";
import { requireAuthContext } from "@/lib/auth";
import { getOverviewData } from "@/lib/dashboard/queries";
import { buildGroupedActivityItems } from "@/lib/dashboard/activity";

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

  const songsById = new Map(
    overview.songs.map((s) => [
      s.id,
      { title: s.title, recipientName: s.recipientName },
    ]),
  );

  const songs: DashboardSong[] = overview.songs.map((s) => ({
    id: s.id,
    slug: s.slug,
    title: s.title,
    recipientName: s.recipientName,
    occasionLabel: s.occasionLabel,
    genre: genreLabel(s.genre),
    status: s.status,
    coverHue: hueFromId(s.id),
    audioUrl: s.audioUrl,
    deliveredAt: s.deliveredAt,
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

  const activityItems = buildGroupedActivityItems({
    rows: overview.activity,
    songsById,
    maxItems: 5,
  });

  return (
    <div className="min-h-full bg-[#141414]">
      <DashboardHeader
        userName={userName}
        upcomingDrops={overview.stats.upcomingDrops}
      />

      <main className="px-4 py-5 lg:px-8 lg:py-6">
        <div className="lg:hidden mb-4">
          <h2 className="text-lg font-bold text-white">
            Welcome back, {userName}
          </h2>
          <p className="text-sm text-[#888]">
            {overview.stats.upcomingDrops} upcoming drops
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] items-stretch">
          <div className="min-w-0 flex flex-col gap-4">
            <StatsCards stats={overview.stats} loading={false} />

            <section className="space-y-2">
              <h3 className="text-[13px] uppercase tracking-wider text-[#888]">
                Quick Actions
              </h3>
              <QuickActions />
            </section>

            <SongLibrary songs={songs} loading={false} />

            <UpcomingOccasions occasions={upcomingOccasions} />
          </div>

          <aside className="rounded-xl border border-white/10 bg-[#1c1c1c] overflow-hidden flex flex-col self-stretch">
            <ActivityFeed
              items={activityItems}
              showSeeAll
              withSeparator
            />
            <UpcomingDrops drops={upcomingDrops} withSeparator />
            <RecipientsGrid recipients={recipients} className="mt-auto" />
          </aside>
        </div>
      </main>
    </div>
  );
}
