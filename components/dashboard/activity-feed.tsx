import Link from "next/link";
import { cn } from "@/lib/utils";
import type { DashboardActivityItem } from "@/lib/dashboard/activity";

export function ActivityFeed({
  items,
  title = "Recent Activity",
  showSeeAll = false,
  seeAllHref = "/dashboard/activity",
  withSeparator = false,
}: {
  items: DashboardActivityItem[];
  title?: string;
  showSeeAll?: boolean;
  seeAllHref?: string;
  withSeparator?: boolean;
}) {
  return (
    <section
      className={cn(
        "px-4 py-4",
        withSeparator && "border-b border-white/10",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[13px] uppercase tracking-wider text-[#888]">
          {title}
        </h3>
        {showSeeAll ? (
          <Link
            href={seeAllHref}
            className="text-xs text-[#888] hover:text-white transition-colors"
          >
            See all
          </Link>
        ) : null}
      </div>

      <div className="mt-3 space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-[#888]">No activity yet.</p>
        ) : (
          items.map((item) => {
            const isFirstListen = item.type === "first_listen";
            return (
              <div key={item.id} className="flex items-start gap-3">
                <span
                  className={cn(
                    "mt-1.5 size-2 rounded-full shrink-0",
                    isFirstListen
                      ? "bg-[#FF6B2B] animate-pulse"
                      : "bg-white/20",
                  )}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm text-white leading-snug">
                      {item.primaryText}
                    </p>
                    <span className="text-[11px] text-[#888] shrink-0">
                      {item.timestampLabel}
                    </span>
                  </div>
                  {item.secondaryText ? (
                    <p className="text-xs text-[#ccc] truncate mt-0.5">
                      {item.secondaryText}
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

