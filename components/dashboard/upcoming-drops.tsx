import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CalendarClock } from "lucide-react"

export type UpcomingDrop = {
  id: string
  title: string | null
  recipientName: string | null
  dropAt: string
  coverHue: number
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr)
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

export function UpcomingDrops({ drops }: { drops: UpcomingDrop[] }) {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <CalendarClock className="size-4 text-[hsl(40,90%,60%)]" />
          <CardTitle className="text-base font-semibold text-card-foreground">Upcoming Drops</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-3">
        {drops.map((song) => (
          <div
            key={song.id}
            className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30"
          >
            <div
              className="size-10 rounded-lg shrink-0 flex items-center justify-center text-sm font-bold"
              style={{
                background: `linear-gradient(135deg, hsl(${song.coverHue}, 60%, 25%), hsl(${song.coverHue + 30}, 50%, 15%))`,
                color: `hsl(${song.coverHue}, 70%, 75%)`,
              }}
            >
              {(song.title ?? "U").charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-card-foreground truncate">{song.title ?? "Untitled"}</p>
              <p className="text-xs text-muted-foreground">
                For {song.recipientName ?? "—"}
              </p>
            </div>
            <div className="text-right shrink-0">
              <Badge className="bg-[hsl(40,90%,50%,0.15)] text-[hsl(40,90%,60%)] border-[hsl(40,90%,50%,0.3)]">
                {formatDate(song.dropAt)}
              </Badge>
            </div>
          </div>
        ))}
        {drops.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">No upcoming drops</p>
        )}
      </CardContent>
    </Card>
  )
}
