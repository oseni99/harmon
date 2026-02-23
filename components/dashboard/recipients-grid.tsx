import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Plus, Music } from "lucide-react"
import Link from "next/link"

const avatarColors = [
  "bg-primary/20 text-primary",
  "bg-chart-2/20 text-chart-2",
  "bg-chart-3/20 text-chart-3",
  "bg-warning/20 text-warning",
  "bg-success/20 text-success",
  "bg-chart-5/20 text-chart-5",
]

export type DashboardRecipient = {
  id: string
  name: string
  relationship: string | null
  songCount: number
  initials: string
  nextOccasionLabel: string | null
}

export function RecipientsGrid({ recipients }: { recipients: DashboardRecipient[] }) {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <CardTitle className="text-base font-semibold text-card-foreground">Recipients</CardTitle>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground"
        >
          <Link href="/dashboard/people">
            <Plus className="size-3.5 mr-1.5" />
            Add
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {recipients.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6 col-span-2 sm:col-span-3">
              No recipients yet
            </p>
          )}
          {recipients.map((recipient, i) => (
            <button
              key={recipient.id}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-secondary/30 border border-border/50 hover:bg-secondary/60 transition-colors text-center"
            >
              <Avatar className="size-12">
                <AvatarFallback className={avatarColors[i % avatarColors.length]}>
                  {recipient.initials}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium text-card-foreground">{recipient.name}</p>
                <p className="text-xs text-muted-foreground">{recipient.relationship ?? "—"}</p>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Music className="size-3" />
                <span>{recipient.songCount} {recipient.songCount === 1 ? "song" : "songs"}</span>
              </div>
              {recipient.nextOccasionLabel && (
                <p className="text-[10px] text-primary font-medium mt-auto">
                  {recipient.nextOccasionLabel}
                </p>
              )}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
