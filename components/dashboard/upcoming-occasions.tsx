import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CalendarDays, Gift, Plus } from "lucide-react"
import Link from "next/link"

export type UpcomingOccasion = {
  id: string
  recipientName: string
  occasionLabel: string
  dateLabel: string
  daysUntil: number
  hasSong: boolean
}

export function UpcomingOccasions({ occasions }: { occasions: UpcomingOccasion[] }) {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <CardTitle className="text-base font-semibold text-card-foreground">Upcoming Occasions</CardTitle>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground"
        >
          <Link href="/dashboard/people">
            <CalendarDays className="size-3.5 mr-1.5" />
            Calendar
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-3">
        {occasions.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">No upcoming occasions</p>
        )}
        {occasions.map((occasion) => (
          <div
            key={occasion.id}
            className="flex items-center justify-between gap-3 p-3 rounded-lg bg-secondary/30 border border-border/50"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center justify-center size-10 rounded-lg bg-primary/10 shrink-0">
                <Gift className="size-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-card-foreground truncate">
                  {occasion.recipientName}{"'s"} {occasion.occasionLabel}
                </p>
                <p className="text-xs text-muted-foreground">{occasion.dateLabel}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {occasion.daysUntil <= 14 && (
                <Badge className="bg-warning/15 text-warning border-warning/30">
                  {occasion.daysUntil}d
                </Badge>
              )}
              {occasion.hasSong ? (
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
                  <Link href="/create/biographer">
                    <Plus className="size-3 mr-1" />
                    Create
                  </Link>
                </Button>
              )}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
