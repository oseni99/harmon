import { Music, Send, Clock, Play, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type DashboardStats = {
  totalSongs: number;
  songsDelivered: number;
  upcomingDrops: number;
  totalPlays: number;
  creditsRemaining: number;
};

function StatValue({ value, loading }: { value: number; loading?: boolean }) {
  if (loading) {
    return (
      <div
        className="h-6 w-10 rounded bg-white/10 animate-pulse"
        aria-hidden="true"
      />
    );
  }
  return (
    <p className="text-xl font-semibold text-white leading-none tabular-nums">
      {value}
    </p>
  );
}

export function StatsCards({
  stats,
  loading,
}: {
  stats?: DashboardStats;
  loading?: boolean;
}) {
  const items = [
    { label: "Songs", value: stats?.totalSongs ?? 0, icon: Music },
    { label: "Delivered", value: stats?.songsDelivered ?? 0, icon: Send },
    { label: "Drops", value: stats?.upcomingDrops ?? 0, icon: Clock },
    { label: "Plays", value: stats?.totalPlays ?? 0, icon: Play },
    { label: "Credits", value: stats?.creditsRemaining ?? 0, icon: Sparkles },
  ];

  return (
    <div className="rounded-xl border border-white/10 bg-[#1c1c1c] overflow-hidden">
      <div className="flex h-20 divide-x divide-white/10 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => (
          <div
            key={item.label}
            className={cn(
              "flex flex-1 min-w-[150px] items-center gap-3 px-4",
              "shrink-0",
            )}
          >
            <div className="flex items-center justify-center size-10 rounded-xl bg-[#FF6B2B]/10">
              <item.icon className="size-5 text-[#FF6B2B]" />
            </div>
            <div className="min-w-0">
              <StatValue value={item.value} loading={loading} />
              <p className="text-[11px] uppercase tracking-wider text-[#888] mt-1">
                {item.label}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

