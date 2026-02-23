import { Card, CardContent } from "@/components/ui/card"
import { Music, Send, Clock, Play, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

type DashboardStats = {
  totalSongs: number
  songsDelivered: number
  upcomingDrops: number
  totalPlays: number
  creditsRemaining: number
}

function StatValue({ value, loading }: { value: number; loading?: boolean }) {
  if (loading) {
    return <div className="h-7 w-12 rounded bg-border/50 animate-pulse" aria-hidden="true" />
  }
  return <p className="text-2xl font-bold text-card-foreground">{value}</p>
}

export function StatsCards({ stats, loading }: { stats?: DashboardStats; loading?: boolean }) {
  const statItems = [
    {
      label: "Songs Created",
      value: stats?.totalSongs ?? 0,
      icon: Music,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      label: "Delivered",
      value: stats?.songsDelivered ?? 0,
      icon: Send,
      color: "text-success",
      bgColor: "bg-success/10",
    },
    {
      label: "Upcoming Drops",
      value: stats?.upcomingDrops ?? 0,
      icon: Clock,
      color: "text-warning",
      bgColor: "bg-warning/10",
    },
    {
      label: "Total Plays",
      value: stats?.totalPlays ?? 0,
      icon: Play,
      color: "text-chart-2",
      bgColor: "bg-chart-2/10",
    },
    {
      label: "Credits Left",
      value: stats?.creditsRemaining ?? 0,
      icon: Sparkles,
      color: "text-chart-3",
      bgColor: "bg-chart-3/10",
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
      {statItems.map((stat) => (
        <Card key={stat.label} className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className={cn("flex items-center justify-center size-10 rounded-lg", stat.bgColor)}>
                <stat.icon className={cn("size-5", stat.color)} />
              </div>
              <div>
                <StatValue value={stat.value} loading={loading} />
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
