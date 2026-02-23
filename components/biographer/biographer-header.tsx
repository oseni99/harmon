import { ArrowLeft, Music } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export function BiographerHeader() {
  return (
    <header className="flex items-center justify-between px-6 py-3.5 border-b border-border bg-card/80 backdrop-blur-sm">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="size-4" />
            <span className="sr-only">Back to dashboard</span>
          </Link>
        </Button>
        <div className="h-5 w-px bg-border" aria-hidden="true" />
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center size-7 rounded-md bg-primary">
            <Music className="size-3.5 text-primary-foreground" />
          </div>
          <span className="text-sm font-bold text-foreground">HarmonyGift</span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground font-mono hidden sm:inline">Auto-saving</span>
        <div className="size-2 rounded-full bg-success animate-pulse" />
      </div>
    </header>
  )
}
