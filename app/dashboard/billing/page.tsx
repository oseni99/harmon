import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAuthContext } from "@/lib/auth";
import { getServerEnv } from "@/lib/env";
import { getUserProfile } from "@/lib/dashboard/queries";
import { BillingActions } from "@/components/dashboard/billing-actions";

export const runtime = "nodejs";

export default async function BillingPage() {
  const { supabaseUserId } = await requireAuthContext();
  const profile = await getUserProfile(supabaseUserId);
  const env = getServerEnv();

  const stripeEnabled =
    !!env.STRIPE_SECRET_KEY &&
    (!!env.STRIPE_PRICE_TOPUP_ID || !!env.STRIPE_PRICE_SUBSCRIPTION_ID);

  return (
    <main className="px-4 py-6 lg:px-8 lg:py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Billing</h1>
        <p className="text-sm text-muted-foreground">
          Manage credits and billing.
        </p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold text-card-foreground">
            Credits
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-4">
          <div className="flex items-baseline gap-2">
            <p className="text-3xl font-bold text-foreground">
              {profile.credits}
            </p>
            <p className="text-sm text-muted-foreground">credits remaining</p>
          </div>
          <BillingActions enabled={stripeEnabled} />
        </CardContent>
      </Card>
    </main>
  );
}

