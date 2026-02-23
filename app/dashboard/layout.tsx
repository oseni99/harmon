import { redirect } from "next/navigation";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { MobileHeader } from "@/components/dashboard/mobile-header";
import { requireAuthContext } from "@/lib/auth";

export const runtime = "nodejs";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAuthContext().catch(() => redirect("/sign-in"));

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <SidebarNav />

      <div className="flex flex-1 flex-col min-w-0">
        <MobileHeader />
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

