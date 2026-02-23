"use client";

import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Music,
  Users,
  Sparkles,
  Settings,
  CreditCard,
  Plus,
  QrCode,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";

const primaryItems = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, href: "/dashboard" },
  { id: "songs", label: "Song Library", icon: Music, href: "/dashboard/songs" },
  { id: "create", label: "Create", icon: Sparkles, href: "/dashboard/create" },
  { id: "people", label: "People", icon: Users, href: "/dashboard/people" },
  { id: "qr-codes", label: "QR Codes", icon: QrCode, href: "/dashboard/qr-codes" },
];

const bottomItems = [
  { id: "billing", label: "Billing", icon: CreditCard, href: "/dashboard/billing" },
  { id: "settings", label: "Settings", icon: Settings, href: "/dashboard/settings" },
];

function isActivePath(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({
  item,
  isActive,
}: {
  item: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    href: string;
  };
  isActive: boolean;
}) {
  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 w-full rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        isActive
          ? "bg-sidebar-accent text-sidebar-foreground"
          : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50",
      )}
    >
      <item.icon className="size-4 shrink-0" />
      {item.label}
    </Link>
  );
}

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:border-r lg:border-border lg:bg-sidebar">
      <div className="flex items-center gap-2 px-6 py-5 border-b border-sidebar-border">
        <div className="flex items-center justify-center size-9 rounded-lg bg-primary">
          <Music className="size-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-base font-bold tracking-tight text-sidebar-foreground">
            HarmonyGift
          </h1>
          <p className="text-xs text-muted-foreground font-mono">
            Creator Studio
          </p>
        </div>
      </div>

      <div className="px-4 py-4">
        <Button
          asChild
          className="w-full justify-start gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Link href="/create/biographer">
            <Plus className="size-4" />
            New Song
          </Link>
        </Button>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {primaryItems.map((item) => (
          <NavLink
            key={item.id}
            item={item}
            isActive={isActivePath(pathname, item.href)}
          />
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-sidebar-border space-y-1">
        {bottomItems.map((item) => (
          <NavLink
            key={item.id}
            item={item}
            isActive={isActivePath(pathname, item.href)}
          />
        ))}
      </div>
    </aside>
  );
}
