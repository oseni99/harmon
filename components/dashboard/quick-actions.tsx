import Link from "next/link";
import { MessageSquare, Headphones, Mic, QrCode } from "lucide-react";
import { cn } from "@/lib/utils";

const actions = [
  {
    label: "Start Biographer",
    href: "/create/biographer",
    icon: MessageSquare,
    variant: "primary" as const,
  },
  {
    label: "Open Studio",
    href: "/create/studio/latest",
    icon: Headphones,
    variant: "secondary" as const,
  },
  {
    label: "Record Dedication",
    href: "/dashboard/dedication",
    icon: Mic,
    variant: "secondary" as const,
  },
  {
    label: "Generate QR",
    href: "/dashboard/qr-codes",
    icon: QrCode,
    variant: "secondary" as const,
  },
];

export function QuickActions() {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {actions.map((action) => (
        <Link
          key={action.label}
          href={action.href}
          className={cn(
            "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
            action.variant === "primary"
              ? "border-transparent bg-[#FF6B2B] text-white hover:bg-[#ff7a45]"
              : "border-white/10 bg-[#1c1c1c] text-[#ccc] hover:bg-white/5 hover:text-white",
          )}
        >
          <action.icon className="size-4" />
          <span className="truncate">{action.label}</span>
        </Link>
      ))}
    </div>
  );
}

