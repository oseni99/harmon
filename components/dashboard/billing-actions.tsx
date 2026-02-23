"use client";

import { Button } from "@/components/ui/button";
import { toast } from "sonner";

async function postJson<T>(url: string, body: unknown = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  const json = (await res.json().catch(() => null)) as T | null;
  if (!res.ok) {
    const msg =
      (json as any)?.error ??
      (json as any)?.message ??
      `Request failed (${res.status})`;
    throw new Error(String(msg));
  }

  return json as T;
}

export function BillingActions({ enabled }: { enabled: boolean }) {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <Button
        type="button"
        className="bg-primary text-primary-foreground hover:bg-primary/90"
        disabled={!enabled}
        onClick={async () => {
          try {
            const data = await postJson<{ url: string }>("/api/stripe/checkout");
            if (!data?.url) throw new Error("Missing checkout URL.");
            window.location.href = data.url;
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Checkout failed.");
          }
        }}
      >
        Buy credits
      </Button>

      <Button
        type="button"
        variant="outline"
        className="border-border text-muted-foreground hover:text-foreground hover:bg-secondary"
        disabled={!enabled}
        onClick={async () => {
          try {
            const data = await postJson<{ url: string }>("/api/stripe/portal");
            if (!data?.url) throw new Error("Missing portal URL.");
            window.location.href = data.url;
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Portal failed.");
          }
        }}
      >
        Manage billing
      </Button>

      {!enabled ? (
        <p className="text-xs text-muted-foreground self-center">
          Stripe is not configured.
        </p>
      ) : null}
    </div>
  );
}

