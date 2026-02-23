import { requireAuthContext } from "@/lib/auth";
import {
  getRecipients,
  getSongsList,
  getUpcomingOccasions,
} from "@/lib/dashboard/queries";
import {
  PeopleHub,
  type HubOccasion,
  type HubRecipient,
  type HubSong,
} from "@/components/dashboard/people-hub";
import { publicEnv } from "@/lib/env";

export const runtime = "nodejs";

export default async function PeoplePage() {
  const { supabaseUserId } = await requireAuthContext();
  const baseUrl = publicEnv.NEXT_PUBLIC_APP_URL ?? "https://harmonygift.io";

  const [recipients, occasions, songs] = await Promise.all([
    getRecipients(supabaseUserId, { limit: 50 }),
    getUpcomingOccasions(supabaseUserId, { limit: 50 }),
    getSongsList(supabaseUserId, { limit: 200 }),
  ]);

  return (
    <div className="min-h-full bg-[#141414]">
      <main className="px-4 py-5 lg:px-8 lg:py-6 space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-white">People</h1>
          <p className="text-sm text-[#888]">
            Relationship management for thoughtful gifting.
          </p>
        </div>

        <PeopleHub
          baseUrl={baseUrl}
          recipients={(() => {
            const counts = new Map<string, number>();
            for (const s of songs) {
              if (!s.recipientId) continue;
              counts.set(s.recipientId, (counts.get(s.recipientId) ?? 0) + 1);
            }

            const list: HubRecipient[] = recipients.map((r) => ({
              id: r.id,
              name: r.name,
              relationship: r.relationship,
              giftCount: counts.get(r.id) ?? 0,
              createdAt: r.createdAt,
            }));

            return list;
          })()}
          occasions={(() => {
            const hasSong = new Set(
              songs.map((s) => s.occasionId).filter(Boolean) as string[],
            );

            const list: HubOccasion[] = occasions.map((o) => ({
              id: o.id,
              recipientId: o.recipientId,
              recipientName: o.recipientName,
              label: o.label,
              date: o.date,
              createdAt: o.createdAt,
              hasSong: hasSong.has(o.id),
            }));

            return list;
          })()}
          songs={(() => {
            const list: HubSong[] = songs.map((s) => ({
              id: s.id,
              slug: s.slug,
              title: s.title,
              recipientId: s.recipientId,
              recipientName: s.recipientName,
              status: s.status,
            }));
            return list;
          })()}
        />
      </main>
    </div>
  );
}
