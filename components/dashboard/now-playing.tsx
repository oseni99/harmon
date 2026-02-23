"use client"

import { useEffect, useRef, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Play, Pause, SkipBack, SkipForward, Volume2 } from "lucide-react"

export type NowPlayingTrack = {
  title: string | null
  recipientName: string | null
  genre: string | null
  audioUrl: string | null
}

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${String(r).padStart(2, "0")}`
}

export function NowPlaying({ track }: { track: NowPlayingTrack | null }) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState([0])
  const [duration, setDuration] = useState(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    setIsPlaying(false)
    setProgress([0])
    setDuration(0)
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
  }, [track?.audioUrl])

  useEffect(() => {
    const el = audioRef.current
    if (!el) return

    const onLoaded = () => setDuration(el.duration || 0)
    const onTime = () => setProgress([duration ? (el.currentTime / duration) * 100 : 0])
    const onEnded = () => setIsPlaying(false)

    el.addEventListener("loadedmetadata", onLoaded)
    el.addEventListener("timeupdate", onTime)
    el.addEventListener("ended", onEnded)
    return () => {
      el.removeEventListener("loadedmetadata", onLoaded)
      el.removeEventListener("timeupdate", onTime)
      el.removeEventListener("ended", onEnded)
    }
  }, [duration])

  return (
    <Card className="bg-card border-border overflow-hidden">
      <CardContent className="p-0">
        <div className="flex items-center gap-4 p-4">
          <audio ref={audioRef} src={track?.audioUrl ?? undefined} preload="metadata" />
          <div
            className="size-14 rounded-lg shrink-0 flex items-center justify-center text-lg font-bold"
            style={{
              background: "linear-gradient(135deg, hsl(35, 60%, 25%), hsl(65, 50%, 15%))",
              color: "hsl(35, 70%, 75%)",
            }}
          >
            {(track?.title ?? "—").charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-card-foreground truncate">{track?.title ?? "No plays yet"}</p>
            <p className="text-xs text-muted-foreground">
              {track?.recipientName ? `For ${track.recipientName}` : "—"} &middot; {track?.genre ?? "—"}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[10px] text-muted-foreground font-mono">
                {audioRef.current ? formatTime(audioRef.current.currentTime) : "0:00"}
              </span>
              <Slider
                value={progress}
                onValueChange={(v) => {
                  setProgress(v)
                  const el = audioRef.current
                  if (!el || !duration) return
                  el.currentTime = (v[0] / 100) * duration
                }}
                max={100}
                step={1}
                className="flex-1"
                aria-label="Song progress"
              />
              <span className="text-[10px] text-muted-foreground font-mono">{formatTime(duration)}</span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-foreground">
              <SkipBack className="size-3.5" />
              <span className="sr-only">Previous track</span>
            </Button>
            <Button
              size="icon"
              className="size-9 rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={!track?.audioUrl}
              onClick={async () => {
                const el = audioRef.current
                if (!el) return
                if (isPlaying) {
                  el.pause()
                  setIsPlaying(false)
                } else {
                  await el.play()
                  setIsPlaying(true)
                }
              }}
            >
              {isPlaying ? <Pause className="size-4" /> : <Play className="size-4 ml-0.5" />}
              <span className="sr-only">{isPlaying ? "Pause" : "Play"}</span>
            </Button>
            <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-foreground">
              <SkipForward className="size-3.5" />
              <span className="sr-only">Next track</span>
            </Button>
            <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-foreground hidden sm:flex">
              <Volume2 className="size-3.5" />
              <span className="sr-only">Volume control</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
