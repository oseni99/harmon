"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"

export function GiftAudioPlayer({
  slug,
  audioUrl,
}: {
  slug: string
  audioUrl: string
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [reported, setReported] = useState(false)

  return (
    <div className="space-y-2">
      <audio
        ref={audioRef}
        src={audioUrl}
        controls
        className="w-full"
        onPlay={async () => {
          if (reported) return
          setReported(true)
          try {
            await fetch(`/api/public/songs/${slug}/play`, { method: "POST" })
          } catch {
            toast.error("Failed to record play.")
          }
        }}
      />
      <p className="text-xs text-muted-foreground">
        Plays are tracked to power the creator’s activity feed.
      </p>
    </div>
  )
}

