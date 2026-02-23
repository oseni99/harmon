"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"

export function NotifyForm({ songId }: { songId: string }) {
  const [email, setEmail] = useState("")
  const [sending, setSending] = useState(false)

  return (
    <form
      className="flex flex-col sm:flex-row gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        const value = email.trim()
        if (!value) return
        setSending(true)
        try {
          const res = await fetch(`/api/songs/${songId}/notify`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ email: value }),
          })
          if (!res.ok) {
            const data = (await res.json().catch(() => null)) as any
            throw new Error(data?.error ?? "Failed to save notification.")
          }
          toast.success("You’ll be notified when it unlocks.")
          setEmail("")
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Something went wrong.")
        } finally {
          setSending(false)
        }
      }}
    >
      <Input
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email for unlock notification"
        type="email"
        className="bg-card border-border"
        required
      />
      <Button type="submit" disabled={sending} className="bg-primary text-primary-foreground hover:bg-primary/90">
        {sending ? "Saving..." : "Notify me"}
      </Button>
    </form>
  )
}

