import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAuthContext } from "@/lib/auth";
import { publicEnv } from "@/lib/env";
import { getSongsList } from "@/lib/dashboard/queries";
import { CopyButton } from "@/components/dashboard/copy-button";

export const runtime = "nodejs";

export default async function QrCodesPage() {
  const { supabaseUserId } = await requireAuthContext();
  const songs = await getSongsList(supabaseUserId, { limit: 200 });
  const baseUrl = publicEnv.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");

  return (
    <main className="px-4 py-6 lg:px-8 lg:py-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">QR Codes</h1>
          <p className="text-sm text-muted-foreground">
            Download a QR code for any gift page.
          </p>
        </div>
      </div>

      <Card className="bg-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold text-card-foreground">
            Songs
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-3">
          {songs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-10">
              No songs yet.
            </p>
          ) : (
            songs.map((s) => {
              const giftUrl = `${baseUrl}/s/${s.slug}`;
              return (
                <div
                  key={s.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 rounded-lg bg-secondary/30 border border-border/50"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-card-foreground truncate">
                      {s.title ?? "Untitled"}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono truncate">
                      {giftUrl}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs border-border text-muted-foreground hover:text-foreground hover:bg-secondary"
                    >
                      <Link href={`/api/songs/${s.id}/qr`}>Download QR</Link>
                    </Button>
                    <CopyButton text={giftUrl} />
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </main>
  );
}

