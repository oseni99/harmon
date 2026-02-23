import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Bell, Search } from "lucide-react"

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "")
  return letters.join("") || "HG"
}

export function DashboardHeader({
  userName,
  upcomingDrops,
}: {
  userName: string
  upcomingDrops: number
}) {
  return (
    <header className="hidden lg:flex items-center justify-between px-8 py-4 border-b border-white/10 bg-[#141414]">
      <div>
        <h2 className="text-xl font-bold text-white">Welcome back, {userName}</h2>
        <p className="text-sm text-[#888]">
          You have {upcomingDrops} upcoming gift {upcomingDrops === 1 ? "drop" : "drops"}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="text-[#888] hover:text-white hover:bg-white/5">
          <Search className="size-4" />
          <span className="sr-only">Search</span>
        </Button>
        <Button variant="ghost" size="icon" className="text-[#888] hover:text-white hover:bg-white/5">
          <Bell className="size-4" />
          <span className="sr-only">Notifications</span>
        </Button>
        <Avatar className="size-9 border border-white/10">
          <AvatarFallback className="bg-white/10 text-white text-sm font-medium">
            {initials(userName)}
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  )
}
