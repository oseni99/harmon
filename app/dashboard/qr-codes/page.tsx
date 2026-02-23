import { requireAuthContext } from "@/lib/auth";
import { publicEnv } from "@/lib/env";
import { getSongsList } from "@/lib/dashboard/queries";
import { QrGallery } from "@/components/dashboard/qr-gallery";

export const runtime = "nodejs";

export default async function QrCodesPage() {
  const { supabaseUserId } = await requireAuthContext();
  const songs = await getSongsList(supabaseUserId, { limit: 12 });
  const baseUrl = publicEnv.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");

  return (
    <div className="min-h-full bg-[#141414]">
      <main className="px-4 py-5 lg:px-8 lg:py-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Gift Gallery</h1>
            <p className="text-sm text-[#888]">
              Visual QR cards for your gifts — search, sort, and download.
            </p>
          </div>
        </div>

        <QrGallery
          baseUrl={baseUrl}
          songs={songs.map((s) => ({
            id: s.id,
            slug: s.slug,
            title: s.title,
            recipientName: s.recipientName,
            deliveredAt: s.deliveredAt,
            status: s.status,
            createdAt: s.createdAt,
          }))}
        />
      </main>
    </div>
  );
}
