"use client";

import { useAuth } from "@clerk/nextjs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { decodeJwtPayload } from "@/lib/jwt";

export function useSupabaseClient() {
  const { getToken, isSignedIn } = useAuth();
  const [client, setClient] = useState<SupabaseClient | null>(null);
  const [supabaseUserId, setSupabaseUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const getAccessToken = useMemo(() => {
    return async () => getToken({ template: "supabase" });
  }, [getToken]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!isSignedIn) {
        if (!cancelled) {
          setClient(null);
          setSupabaseUserId(null);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      const token = await getAccessToken();
      if (cancelled) return;

      if (!token) {
        console.warn(
          "[useSupabaseClient] No token returned from Clerk. Check JWT template name is 'supabase'",
        );
        setClient(null);
        setSupabaseUserId(null);
        setLoading(false);
        return;
      }

      // Debug: log the token payload (not the full token for security)
      const payload = decodeJwtPayload(token);
      console.log("[useSupabaseClient] JWT payload:", payload);

      // Decode header to check algorithm
      try {
        const headerB64 = token.split(".")[0];
        const headerJson = atob(
          headerB64.replace(/-/g, "+").replace(/_/g, "/"),
        );
        const header = JSON.parse(headerJson);
        console.log("[useSupabaseClient] JWT header:", header);
        if (header.alg !== "HS256") {
          console.warn(
            `[useSupabaseClient] Algorithm is ${header.alg}, expected HS256. Check Clerk JWT template signing algorithm.`,
          );
        }
      } catch (e) {
        console.error("[useSupabaseClient] Could not decode JWT header");
      }

      // Check for common issues
      if (!payload["aud"]) {
        console.warn(
          "[useSupabaseClient] Missing 'aud' claim - should be 'authenticated'",
        );
      }
      if (!payload["role"]) {
        console.warn(
          "[useSupabaseClient] Missing 'role' claim - should be 'authenticated'",
        );
      }
      if (!payload["user_id"]) {
        console.warn(
          "[useSupabaseClient] Missing 'user_id' claim - check Clerk JWT template",
        );
      }

      const claim = payload["user_id"];
      setSupabaseUserId(typeof claim === "string" ? claim : null);
      setClient(createSupabaseBrowserClient(token));
      setLoading(false);
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [getAccessToken, isSignedIn]);

  return { supabase: client, supabaseUserId, loading };
}
