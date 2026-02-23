"use client"

import { useEffect, useMemo, useState } from "react"

function format(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (n: number) => String(n).padStart(2, "0")
  return days > 0 ? `${days}d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

export function Countdown({ dropAt }: { dropAt: string }) {
  const target = useMemo(() => new Date(dropAt).getTime(), [dropAt])
  const [remaining, setRemaining] = useState(() => Math.max(0, target - Date.now()))

  useEffect(() => {
    const id = window.setInterval(() => {
      setRemaining(Math.max(0, target - Date.now()))
    }, 250)
    return () => window.clearInterval(id)
  }, [target])

  return <span className="font-mono text-foreground">{format(remaining)}</span>
}

