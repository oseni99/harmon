import Link from "next/link";
import { cn } from "@/lib/utils";

export type DashboardRecipient = {
  id: string;
  name: string;
  relationship: string | null;
  songCount: number;
  initials: string;
  nextOccasionLabel: string | null;
};

function Chip({
  name,
  initials,
  songCount,
}: {
  name: string;
  initials: string;
  songCount: number;
}) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 shrink-0">
      <div className="size-8 rounded-full bg-white/10 flex items-center justify-center text-xs font-semibold text-white">
        {initials}
      </div>
      <p className="text-sm text-white leading-none truncate max-w-[140px]">
        {name}
      </p>
      <span className="ml-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-[#ccc] tabular-nums">
        {songCount}
      </span>
    </div>
  );
}

export function RecipientsGrid({
  recipients,
  withSeparator = false,
  className,
}: {
  recipients: DashboardRecipient[];
  withSeparator?: boolean;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "px-4 py-4",
        withSeparator && "border-b border-white/10",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[13px] uppercase tracking-wider text-[#888]">
          Recipients
        </h3>
        <Link
          href="/dashboard/people"
          className="text-xs text-[#888] hover:text-white transition-colors"
        >
          Manage
        </Link>
      </div>

      <div className="mt-3">
        {recipients.length === 0 ? (
          <Link
            href="/dashboard/people"
            className="flex items-center justify-center rounded-xl border border-dashed border-white/15 bg-white/5 px-3 py-3 text-sm text-[#ccc] hover:bg-white/10 transition-colors"
          >
            + Add a recipient
          </Link>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {recipients.map((r) => (
              <Chip
                key={r.id}
                name={r.name}
                initials={r.initials}
                songCount={r.songCount}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
