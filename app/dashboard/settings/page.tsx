import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAuthContext } from "@/lib/auth";
import { getUserProfile } from "@/lib/dashboard/queries";
import { DashboardSignOutButton } from "@/components/dashboard/sign-out-button";

export const runtime = "nodejs";

export default async function SettingsPage() {
  const { supabaseUserId } = await requireAuthContext();
  const profile = await getUserProfile(supabaseUserId);

  return (
    <main className="px-4 py-6 lg:px-8 lg:py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Account details and preferences.
        </p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold text-card-foreground">
            Account
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-4">
          <div className="grid gap-2 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Name</span>
              <span className="text-foreground">{profile.name ?? "—"}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Email</span>
              <span className="text-foreground">{profile.email}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">User ID</span>
              <span className="text-foreground font-mono text-xs">
                {supabaseUserId}
              </span>
            </div>
          </div>

          <div className="pt-2">
            <DashboardSignOutButton />
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

