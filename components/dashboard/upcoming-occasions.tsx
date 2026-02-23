import Link from "next/link";

export type UpcomingOccasion = {
  id: string;
  recipientName: string;
  occasionLabel: string;
  dateLabel: string;
  daysUntil: number;
  hasSong: boolean;
};

export function UpcomingOccasions({ occasions }: { occasions: UpcomingOccasion[] }) {
  if (occasions.length === 0) {
    return (
      <Link
        href="/dashboard/people"
        className="flex items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#1c1c1c] px-4 py-4 text-sm text-[#ccc] hover:bg-white/5 transition-colors"
      >
        + Schedule an occasion
      </Link>
    );
  }

  return (
    <section className="rounded-xl border border-white/10 bg-[#1c1c1c] p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[13px] uppercase tracking-wider text-[#888]">
          Upcoming Occasions
        </h3>
        <Link
          href="/dashboard/people"
          className="text-xs text-[#888] hover:text-white transition-colors"
        >
          Calendar
        </Link>
      </div>

      <div className="mt-3 space-y-2">
        {occasions.slice(0, 4).map((occasion) => (
          <div
            key={occasion.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5"
          >
            <div className="min-w-0">
              <p className="text-sm text-white font-medium truncate">
                {occasion.recipientName}
                {"'s"} {occasion.occasionLabel}
              </p>
              <p className="text-xs text-[#888] truncate">{occasion.dateLabel}</p>
            </div>

            {occasion.hasSong ? (
              <span className="text-[11px] text-[#ccc] border border-white/10 rounded-full px-2 py-0.5 shrink-0">
                Song started
              </span>
            ) : (
              <Link
                href="/create/biographer"
                className="text-xs text-[#ccc] border border-white/10 rounded-full px-3 py-1 hover:bg-white/5 transition-colors shrink-0"
              >
                Create
              </Link>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
