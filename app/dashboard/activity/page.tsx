import { requireAuthContext } from "@/lib/auth";
import { getActivity, getSongsList } from "@/lib/dashboard/queries";
import { buildGroupedActivityItems } from "@/lib/dashboard/activity";
import { ActivityFeed } from "@/components/dashboard/activity-feed";

export const runtime = "nodejs";

export default async function ActivityPage() {
  const { supabaseUserId } = await requireAuthContext();

  const [songs, activity] = await Promise.all([
    getSongsList(supabaseUserId, { limit: 200 }),
    getActivity(supabaseUserId, { limit: 100 }),
  ]);

  const songsById = new Map(
    songs.map((s) => [s.id, { title: s.title, recipientName: s.recipientName }]),
  );

  const items = buildGroupedActivityItems({
    rows: activity,
    songsById,
  });

  return (
    <div className="min-h-full bg-[#141414]">
      <main className="px-4 py-5 lg:px-8 lg:py-6 space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Activity</h1>
          <p className="text-sm text-[#888]">
            A timeline of what’s happening across your songs.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#1c1c1c] overflow-hidden">
          <ActivityFeed items={items} title="Activity" />
        </div>
      </main>
    </div>
  );
}

