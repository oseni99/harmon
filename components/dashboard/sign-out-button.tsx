"use client";

import { SignOutButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

export function DashboardSignOutButton() {
  return (
    <SignOutButton>
      <Button type="button" variant="outline">
        Sign out
      </Button>
    </SignOutButton>
  );
}

