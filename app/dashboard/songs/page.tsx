import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAuthContext } from "@/lib/auth";
import { publicEnv } from "@/lib/env";
import { getSongsList, type SongStatus } from "@/lib/dashboard/queries";
import { CopyButton } from "@/components/dashboard/copy-button";

export const runtime = "nodejs";

function genreLabel(genre: string) {
  if (genre === "rnb") return "R&B";
  return genre.charAt(0).toUpperCase() + genre.slice(1);
}

function statusBadge(status: SongStatus) {
  if (status === "drafting") {
    return {
      label: "Drafting",
      className:
        "bg-[hsl(220,10%,22%)] text-[hsl(220,10%,55%)] border-[hsl(220,10%,30%)]",
    };
  }
  if (status === "mastering") {
    return {
      label: "Mastering",
      className:
        "bg-[hsl(40,90%,50%,0.15)] text-[hsl(40,90%,60%)] border-[hsl(40,90%,50%,0.3)]",
    };
  }
  return {
    label: "Delivered",
    className:
      "bg-[hsl(145,80%,38%,0.2)] text-[hsl(145,80%,55%)] border-[hsl(145,80%,38%,0.35)]",
  };
}

export default async function SongsPage() {
  const { supabaseUserId } = await requireAuthContext();
  const songs = await getSongsList(supabaseUserId, { limit: 200 });

  const baseUrl = publicEnv.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");

  return (
    <main className="px-4 py-6 lg:px-8 lg:py-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Song Library</h1>
          <p className="text-sm text-muted-foreground">
            Browse, open, and share your songs.
          </p>
        </div>
        <Button
          asChild
          className="bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Link href="/create/biographer">New Song</Link>
        </Button>
      </div>

      <Card className="bg-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold text-card-foreground">
            Your Songs
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          {songs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-10">
              No songs yet. Start your first one from the biographer.
            </p>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="text-muted-foreground">
                  <tr className="border-b border-border/70">
                    <th className="text-left font-medium py-2 pr-3">Title</th>
                    <th className="text-left font-medium py-2 pr-3">
                      Recipient
                    </th>
                    <th className="text-left font-medium py-2 pr-3">
                      Occasion
                    </th>
                    <th className="text-left font-medium py-2 pr-3">Genre</th>
                    <th className="text-left font-medium py-2 pr-3">Status</th>
                    <th className="text-left font-medium py-2 pr-3">Plays</th>
                    <th className="text-left font-medium py-2 pr-3">Created</th>
                    <th className="text-right font-medium py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {songs.map((s) => {
                    const status = statusBadge(s.status);
                    const created = new Date(s.createdAt).toLocaleDateString(
                      "en-US",
                      { month: "short", day: "numeric", year: "numeric" },
                    );
                    const giftUrl = `${baseUrl}/s/${s.slug}`;
                    // Generate display title: user title > "Song for [recipient]" > slug
                    const displayTitle =
                      s.title ||
                      (s.recipientName
                        ? `Song for ${s.recipientName}`
                        : null) ||
                      s.slug;
                    return (
                      <tr
                        key={s.id}
                        className="border-b border-border/40 hover:bg-secondary/20"
                      >
                        <td className="py-3 pr-3">
                          <p className="font-medium text-card-foreground">
                            {displayTitle}
                          </p>
                          <p className="text-xs text-muted-foreground font-mono">
                            {s.slug}
                          </p>
                        </td>
                        <td className="py-3 pr-3 text-muted-foreground">
                          {s.recipientName ?? "—"}
                        </td>
                        <td className="py-3 pr-3 text-muted-foreground">
                          {s.occasionLabel ?? "—"}
                        </td>
                        <td className="py-3 pr-3 text-muted-foreground">
                          {genreLabel(s.genre)}
                        </td>
                        <td className="py-3 pr-3">
                          <Badge className={status.className}>
                            {status.label}
                          </Badge>
                        </td>
                        <td className="py-3 pr-3 text-muted-foreground">
                          {s.playCount}
                        </td>
                        <td className="py-3 pr-3 text-muted-foreground">
                          {created}
                        </td>
                        <td className="py-3">
                          <div className="flex justify-end gap-2">
                            <Button
                              asChild
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs border-border text-muted-foreground hover:text-foreground hover:bg-secondary"
                            >
                              <Link href={`/create/studio?songId=${s.id}`}>
                                Studio
                              </Link>
                            </Button>
                            <Button
                              asChild
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs border-border text-muted-foreground hover:text-foreground hover:bg-secondary"
                            >
                              <Link href={`/s/${s.slug}`}>Gift</Link>
                            </Button>
                            <Button
                              asChild
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs border-border text-muted-foreground hover:text-foreground hover:bg-secondary"
                            >
                              <Link href={`/api/songs/${s.id}/qr`}>QR</Link>
                            </Button>
                            <CopyButton text={giftUrl} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
