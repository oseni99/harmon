import { auth, clerkClient } from "@clerk/nextjs/server";
import { decodeJwtPayload } from "@/lib/jwt";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export type AuthContext = {
  clerkUserId: string;
  supabaseUserId: string;
  supabaseAccessToken: string | null;
};

async function getUserEmailAndName(clerkUserId: string) {
  const client =
    typeof clerkClient === "function" ? await clerkClient() : clerkClient;
  const user = await client.users.getUser(clerkUserId);
  const primaryEmail = user.emailAddresses.find(
    (e) => e.id === user.primaryEmailAddressId,
  )?.emailAddress;
  const email = primaryEmail ?? user.emailAddresses[0]?.emailAddress ?? "";

  const nameFromParts = [user.firstName, user.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  const name = nameFromParts || user.username || user.id;

  return { email, name };
}

export async function requireAuthContext(): Promise<AuthContext> {
  const { userId: clerkUserId, getToken } = await auth();
  if (!clerkUserId) {
    throw new Error("Unauthorized");
  }

  const supabaseAccessToken = await getToken({ template: "supabase" });
  const admin = getSupabaseAdminClient();

  let supabaseUserId: string | null = null;
  if (supabaseAccessToken) {
    try {
      const payload = decodeJwtPayload(supabaseAccessToken);
      const claim = payload["user_id"];
      if (typeof claim === "string" && claim.length > 0) {
        supabaseUserId = claim;
      }
    } catch {
      // Ignore decode errors and fall back to DB lookup.
    }
  }

  if (!supabaseUserId) {
    const { data: existing, error } = await admin
      .from("users")
      .select("id")
      .eq("clerk_id", clerkUserId)
      .maybeSingle();
    if (error) throw error;
    supabaseUserId = existing?.id ?? null;
  }

  if (!supabaseUserId) {
    const { email, name } = await getUserEmailAndName(clerkUserId);
    const { data: created, error } = await admin
      .from("users")
      .insert({ clerk_id: clerkUserId, email, name })
      .select("id")
      .single();
    if (error) throw error;

    supabaseUserId = created.id;
    const client =
      typeof clerkClient === "function" ? await clerkClient() : clerkClient;
    await client.users.updateUserMetadata(clerkUserId, {
      publicMetadata: { supabase_user_id: supabaseUserId },
    });
  }

  if (!supabaseUserId) {
    throw new Error("Failed to resolve Supabase user id.");
  }

  return { clerkUserId, supabaseUserId, supabaseAccessToken };
}
