"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Music, Send, Pencil, Clock, Heart, Sparkles, PartyPopper } from "lucide-react"
import { ConfettiBurst } from "@/components/dashboard/confetti-burst"

export type DashboardActivity = {
  id: string
  type: "first_listen" | "lyrics_edited" | "song_delivered" | "drop_scheduled" | "biographer_started"
  songTitle: string | null
  recipientName: string | null
  timestamp: string
  description: string
}

function getActivityIcon(type: DashboardActivity["type"]) {
  switch (type) {
    case "biographer_started":
      return { icon: Music, color: "text-primary", bg: "bg-primary/10" }
    case "song_delivered":
      return { icon: Send, color: "text-[hsl(145,80%,55%)]", bg: "bg-[hsl(145,80%,38%,0.12)]" }
    case "lyrics_edited":
      return { icon: Pencil, color: "text-[hsl(40,90%,60%)]", bg: "bg-[hsl(40,90%,50%,0.12)]" }
    case "drop_scheduled":
      return { icon: Clock, color: "text-muted-foreground", bg: "bg-muted" }
    case "first_listen":
      return { icon: Heart, color: "text-[hsl(340,80%,65%)]", bg: "bg-[hsl(340,80%,50%,0.12)]" }
  }
}

function FirstListenBanner({ activity }: { activity: DashboardActivity }) {
  const [confettiTriggered, setConfettiTriggered] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setConfettiTriggered(true), 400)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="relative rounded-xl border-2 border-[hsl(340,80%,50%,0.35)] bg-[hsl(340,80%,50%,0.08)] p-5 overflow-hidden">
      <ConfettiBurst trigger={confettiTriggered} />

      {/* Subtle glow behind the card */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at 30% 20%, hsl(340, 80%, 50%, 0.25), transparent 70%)",
        }}
        aria-hidden="true"
      />

      <div className="relative flex items-start gap-4">
        <div className="flex items-center justify-center size-12 rounded-full bg-[hsl(340,80%,50%,0.18)] shrink-0 ring-2 ring-[hsl(340,80%,50%,0.2)] ring-offset-2 ring-offset-card">
          <PartyPopper className="size-5 text-[hsl(340,80%,65%)]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="size-3.5 text-[hsl(340,80%,65%)]" />
            <span className="text-xs font-bold uppercase tracking-widest text-[hsl(340,80%,65%)]">First Listen</span>
            <Heart className="size-3 text-[hsl(340,80%,65%)] animate-pulse" />
          </div>
          <p className="text-sm font-semibold text-card-foreground leading-relaxed">{activity.description}</p>
          <div className="flex items-center gap-2 mt-2">
            {activity.songTitle ? (
              <span className="text-xs font-medium text-card-foreground">{activity.songTitle}</span>
            ) : null}
            {activity.recipientName ? (
              <span className="text-xs text-muted-foreground">for {activity.recipientName}</span>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground/50 mt-2 font-mono">{activity.timestamp}</p>
        </div>
      </div>
    </div>
  )
}

export function ActivityFeed({ activities }: { activities: DashboardActivity[] }) {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold text-card-foreground">Recent Activity</CardTitle>
          <span className="text-xs font-mono text-muted-foreground">{activities.length} events</span>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        <div className="relative space-y-4">
          {activities.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">No activity yet</p>
          )}
          {activities.map((activity, index) => {
            if (activity.type === "first_listen") {
              return <FirstListenBanner key={activity.id} activity={activity} />
            }

            const config = getActivityIcon(activity.type)
            if (!config) return null

            return (
              <div key={activity.id} className="flex gap-3">
                <div className="relative flex flex-col items-center">
                  <div className={`flex items-center justify-center size-8 rounded-full ${config.bg} shrink-0`}>
                    <config.icon className={`size-3.5 ${config.color}`} />
                  </div>
                  {index < activities.length - 1 && (
                    <div className="w-px flex-1 bg-border mt-2" />
                  )}
                </div>
                <div className="pb-4 min-w-0">
                  <p className="text-sm text-card-foreground">
                    {activity.songTitle ? <span className="font-medium">{activity.songTitle}</span> : null}
                    {activity.recipientName ? (
                      <span className="text-muted-foreground"> &middot; {activity.recipientName}</span>
                    ) : null}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{activity.description}</p>
                  <p className="text-xs text-muted-foreground/60 mt-1 font-mono">{activity.timestamp}</p>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
