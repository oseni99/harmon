"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, User, Gift, Heart, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useBiographerSession } from "@/components/biographer/session-context"

function MemoryCard({
  memory,
  index,
}: {
  memory: { id: string; text: string; tags: string[] }
  index: number
}) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), index * 200 + 100)
    return () => clearTimeout(timer)
  }, [index])

  return (
    <div
      className={cn(
        "border-l-2 border-primary/60 bg-secondary/60 rounded-r-lg p-4 transition-all duration-500",
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
      )}
    >
      <p className="text-sm text-card-foreground leading-relaxed">{memory.text}</p>
      <div className="flex flex-wrap gap-1.5 mt-2.5">
        {memory.tags.map((tag) => (
          <Badge
            key={tag}
            variant="outline"
            className="text-[10px] px-2 py-0.5 border-border text-muted-foreground font-normal"
          >
            {tag}
          </Badge>
        ))}
      </div>
    </div>
  )
}

function ProfileField({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center justify-center size-8 rounded-lg bg-secondary">
        <Icon className="size-3.5 text-muted-foreground" />
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground/70 font-semibold">{label}</p>
        <p className="text-sm font-medium text-card-foreground">{value}</p>
      </div>
    </div>
  )
}

export function MemoryPanel() {
  const { sessionId, memoryObject, memoriesCaptured } = useBiographerSession()
  const recipientName = memoryObject.recipientName ?? "—"
  const occasionLabel = memoryObject.occasionLabel ?? "—"
  const relationship = memoryObject.relationship ?? "—"
  const memories = memoryObject.memories ?? []
  const traits = memoryObject.traits ?? []
  const isReady = memoriesCaptured >= 4 && !!sessionId

  return (
    <div className="flex flex-col h-full bg-card border-l border-border">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Your Story So Far</h2>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          {memoriesCaptured} memories captured
        </p>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="space-y-6">
          {/* Profile info */}
          <div className="space-y-3">
            <ProfileField icon={User} label="Recipient" value={recipientName} />
            <ProfileField icon={Gift} label="Occasion" value={occasionLabel} />
            <ProfileField icon={Heart} label="Relationship" value={relationship} />
          </div>

          {/* Divider */}
          <div className="h-px bg-border" />

          {/* Memories */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Captured Memories
            </h3>
            <div className="space-y-3">
              {memories.map((memory: any, i: number) => (
                <MemoryCard key={`${memory.text}-${i}`} memory={{ id: String(i), text: memory.text, tags: memory.tags ?? [] }} index={i} />
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="h-px bg-border" />

          {/* Traits */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Personality Traits
            </h3>
            <div className="flex flex-wrap gap-2">
              {traits.map((trait) => (
                <span
                  key={trait}
                  className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary border border-primary/15"
                >
                  {trait}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="px-6 py-4 border-t border-border">
        <Button
          className={cn(
            "w-full justify-center gap-2 transition-all",
            isReady
              ? "bg-primary text-primary-foreground hover:bg-primary/90"
              : "bg-muted text-muted-foreground cursor-not-allowed"
          )}
          disabled={!isReady}
          asChild={isReady}
        >
          {isReady ? (
            <Link href={`/create/vibe?sessionId=${sessionId}`}>
              Continue to Vibe Selection
              <ArrowRight className="size-4" />
            </Link>
          ) : (
            <>
              Continue to Vibe Selection
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
        {isReady && (
          <p className="text-center text-[11px] text-muted-foreground mt-2">
            You can always come back to add more memories
          </p>
        )}
      </div>
    </div>
  )
}
