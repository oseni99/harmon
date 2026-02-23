import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireAuthContext } from "@/lib/auth";
import { getRecipients, getSongsList, getUpcomingOccasions } from "@/lib/dashboard/queries";

export const runtime = "nodejs";

export default async function PeoplePage() {
  const { supabaseUserId } = await requireAuthContext();

  const [recipients, occasions, songs] = await Promise.all([
    getRecipients(supabaseUserId, { limit: 50 }),
    getUpcomingOccasions(supabaseUserId, { limit: 50 }),
    getSongsList(supabaseUserId, { limit: 200 }),
  ]);

  const today = new Date();

  return (
    <main className="px-4 py-6 lg:px-8 lg:py-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">People</h1>
          <p className="text-sm text-muted-foreground">
            Recipients and upcoming occasions.
          </p>
        </div>
        <Button
          asChild
          className="bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Link href="/create/biographer">New Song</Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-card border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold text-card-foreground">
              Recipients
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-3">
            {recipients.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No recipients yet.
              </p>
            ) : (
              recipients.map((r) => {
                const songCount = songs.filter((s) => s.recipientId === r.id).length;
                const nextOccasion = occasions.find((o) => o.recipientId === r.id);
                return (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-secondary/30 border border-border/50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-card-foreground truncate">
                        {r.name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {r.relationship ?? "—"} · {songCount}{" "}
                        {songCount === 1 ? "song" : "songs"}
                        {nextOccasion ? ` · Next: ${nextOccasion.label}` : ""}
                      </p>
                    </div>
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs border-border text-muted-foreground hover:text-foreground hover:bg-secondary"
                    >
                      <Link href="/create/biographer">Create</Link>
                    </Button>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold text-card-foreground">
              Upcoming occasions
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-3">
            {occasions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No upcoming occasions.
              </p>
            ) : (
              occasions.map((o) => {
                const date = o.date ? new Date(o.date) : null;
                const daysUntil = date
                  ? Math.max(
                      0,
                      Math.ceil(
                        (date.getTime() - today.getTime()) /
                          (1000 * 60 * 60 * 24),
                      ),
                    )
                  : null;

                const hasSong = songs.some((s) => s.occasionId === o.id);

                return (
                  <div
                    key={o.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-secondary/30 border border-border/50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-card-foreground truncate">
                        {o.recipientName ?? "—"} · {o.label}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {date
                          ? date.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {typeof daysUntil === "number" && daysUntil <= 14 ? (
                        <Badge className="bg-warning/15 text-warning border-warning/30">
                          {daysUntil}d
                        </Badge>
                      ) : null}
                      {hasSong ? (
                        <Badge className="bg-success/15 text-success border-success/30">
                          Song ready
                        </Badge>
                      ) : (
                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs border-border text-muted-foreground hover:text-foreground hover:bg-secondary"
                        >
                          <Link href="/create/biographer">Create</Link>
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

