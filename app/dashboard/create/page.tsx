import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAuthContext } from "@/lib/auth";
import { getSongsList } from "@/lib/dashboard/queries";

export const runtime = "nodejs";

export default async function CreatePage() {
  const { supabaseUserId } = await requireAuthContext();
  const drafts = await getSongsList(supabaseUserId, {
    limit: 12,
    status: ["drafting", "mastering"],
  });

  return (
    <main className="px-4 py-6 lg:px-8 lg:py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Create</h1>
        <p className="text-sm text-muted-foreground">
          Start a new song or pick up where you left off.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-card border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold text-card-foreground">
              Start a new song
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-4">
            <p className="text-sm text-muted-foreground">
              Begin with the biographer to capture memories, then choose a vibe
              and generate lyrics.
            </p>
            <Button
              asChild
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Link href="/create/biographer">Start biographer</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold text-card-foreground">
              Resume drafts
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-3">
            {drafts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No drafts yet.
              </p>
            ) : (
              drafts.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg bg-secondary/30 border border-border/50"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-card-foreground truncate">
                      {s.title ?? "Untitled"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {s.recipientName ? `For ${s.recipientName}` : "—"}{" "}
                      {s.occasionLabel ? `· ${s.occasionLabel}` : ""}
                    </p>
                  </div>
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs border-border text-muted-foreground hover:text-foreground hover:bg-secondary"
                  >
                    <Link href={`/create/studio?songId=${s.id}`}>Open</Link>
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

