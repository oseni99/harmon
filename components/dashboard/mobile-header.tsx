"use client";

import { Music, Menu, Plus, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetClose,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  Sparkles,
  Settings,
  CreditCard,
  QrCode,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, href: "/dashboard" },
  { id: "songs", label: "Song Library", icon: Music, href: "/dashboard/songs" },
  { id: "create", label: "Create", icon: Sparkles, href: "/dashboard/create" },
  { id: "people", label: "People", icon: Users, href: "/dashboard/people" },
  { id: "qr-codes", label: "QR Codes", icon: QrCode, href: "/dashboard/qr-codes" },
  { id: "billing", label: "Billing", icon: CreditCard, href: "/dashboard/billing" },
  { id: "settings", label: "Settings", icon: Settings, href: "/dashboard/settings" },
];

function isActivePath(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileHeader() {
  const pathname = usePathname();
  return (
    <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-border bg-card">
      <div className="flex items-center gap-2">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-foreground">
              <Menu className="size-5" />
              <span className="sr-only">Open navigation menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-72 bg-sidebar border-sidebar-border p-0"
          >
            <SheetTitle className="sr-only">Navigation</SheetTitle>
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
            <nav className="px-3 py-4 space-y-1">
              {navItems.map((item) => (
                <SheetClose
                  key={item.id}
                  asChild
                >
                  <Link
                    href={item.href}
                    aria-current={
                      isActivePath(pathname, item.href) ? "page" : undefined
                    }
                    className={cn(
                      "flex items-center gap-3 w-full rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      isActivePath(pathname, item.href)
                        ? "bg-sidebar-accent text-sidebar-foreground"
                        : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50",
                    )}
                  >
                    <item.icon className="size-4 shrink-0" />
                    {item.label}
                  </Link>
                </SheetClose>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center size-7 rounded-md bg-primary">
            <Music className="size-4 text-primary-foreground" />
          </div>
          <span className="font-bold text-sm text-foreground">HarmonyGift</span>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" className="text-muted-foreground">
          <Bell className="size-4" />
          <span className="sr-only">Notifications</span>
        </Button>
        <Button
          asChild
          size="sm"
          className="gap-1 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Link href="/create/biographer">
            <Plus className="size-3.5" />
            <span className="hidden sm:inline">New Song</span>
          </Link>
        </Button>
      </div>
    </header>
  );
}
