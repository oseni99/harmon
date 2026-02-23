import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAuthContext } from "@/lib/auth";
import { getSongsList } from "@/lib/dashboard/queries";
import { DedicationRecorder } from "@/components/dashboard/dedication-recorder";

export const runtime = "nodejs";

export default async function DedicationPage() {
  const { supabaseUserId } = await requireAuthContext();
  const songs = await getSongsList(supabaseUserId, { limit: 50 });

  return (
    <main className="px-4 py-6 lg:px-8 lg:py-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dedication</h1>
          <p className="text-sm text-muted-foreground">
            Record or upload a voice dedication to attach to a gift.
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
            Record dedication
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          {songs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-10">
              Create a song first, then come back to add a dedication.
            </p>
          ) : (
            <DedicationRecorder
              songs={songs.map((s) => ({
                id: s.id,
                slug: s.slug,
                title: s.title,
              }))}
            />
          )}
        </CardContent>
      </Card>
    </main>
  );
}

