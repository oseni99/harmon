import Link from "next/link";
import { cn } from "@/lib/utils";

export type UpcomingDrop = {
  id: string;
  title: string | null;
  recipientName: string | null;
  dropAt: string;
  coverHue: number;
};

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function Cover({ hue, title }: { hue: number; title: string }) {
  return (
    <div
      className="size-9 rounded-lg shrink-0 flex items-center justify-center text-xs font-semibold"
      style={{
        background: `linear-gradient(135deg, hsl(${hue}, 60%, 25%), hsl(${hue + 30}, 50%, 15%))`,
        color: `hsl(${hue}, 70%, 75%)`,
      }}
    >
      {title.charAt(0)}
    </div>
  );
}

export function UpcomingDrops({
  drops,
  withSeparator = false,
}: {
  drops: UpcomingDrop[];
  withSeparator?: boolean;
}) {
  return (
    <section
      className={cn(
        "px-4 py-4",
        withSeparator && "border-b border-white/10",
      )}
    >
      <h3 className="text-[13px] uppercase tracking-wider text-[#888]">
        Upcoming Drops
      </h3>

      <div className="mt-3 space-y-2">
        {drops.length === 0 ? (
          <Link
            href="/dashboard/songs"
            className="flex items-center justify-center rounded-xl border border-dashed border-white/15 bg-white/5 px-3 py-3 text-sm text-[#ccc] hover:bg-white/10 transition-colors"
          >
            + Plan a drop
          </Link>
        ) : (
          drops.slice(0, 3).map((song) => {
            const displayTitle = song.title ?? "Untitled";
            return (
              <div
                key={song.id}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5"
              >
                <Cover hue={song.coverHue} title={displayTitle} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white font-medium truncate">
                    {displayTitle}
                  </p>
                  <p className="text-xs text-[#888] truncate">
                    {song.recipientName ? `For ${song.recipientName}` : "—"}
                  </p>
                </div>
                <span className="text-xs text-[#ccc] border border-white/10 rounded-md px-2 py-0.5 shrink-0">
                  {formatDate(song.dropAt)}
                </span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

