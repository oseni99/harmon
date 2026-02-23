import { NextResponse } from "next/server";
import { Resend } from "resend";
import { requireAuthContext } from "@/lib/auth";
import { getServerEnv, publicEnv } from "@/lib/env";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function getResend() {
  const env = getServerEnv();
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) {
    throw new Error("Missing RESEND_API_KEY / RESEND_FROM_EMAIL.");
  }
  return new Resend(env.RESEND_API_KEY);
}

export async function POST(request: Request) {
  try {
    const { supabaseUserId } = await requireAuthContext();
    const body = await request.json();
    const env = getServerEnv();

    const songId = typeof body.songId === "string" ? body.songId.trim() : "";
    const recipientEmail =
      typeof body.recipientEmail === "string"
        ? body.recipientEmail.trim().toLowerCase()
        : "";
    const recipientName =
      typeof body.recipientName === "string"
        ? body.recipientName.trim()
        : "Someone Special";

    if (!songId) {
      return NextResponse.json(
        { error: "Song ID is required." },
        { status: 400 },
      );
    }
    if (!recipientEmail) {
      return NextResponse.json(
        { error: "Recipient email is required." },
        { status: 400 },
      );
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      return NextResponse.json(
        { error: "Invalid email address." },
        { status: 400 },
      );
    }

    const admin = getSupabaseAdminClient();

    // Verify the song exists and belongs to this user
    const { data: song, error } = await admin
      .from("songs")
      .select("id, slug, title, status, user_id")
      .eq("id", songId)
      .eq("user_id", supabaseUserId)
      .single();

    if (error || !song) {
      return NextResponse.json({ error: "Song not found." }, { status: 404 });
    }

    // Only allow sending songs that are ready or delivered
    if (song.status !== "delivered" && song.status !== "ready") {
      return NextResponse.json(
        { error: "This song is not ready to be sent yet." },
        { status: 400 },
      );
    }

    const baseUrl = publicEnv.NEXT_PUBLIC_APP_URL ?? "https://harmonygift.io";
    const giftLink = `${baseUrl.replace(/\/+$/, "")}/s/${song.slug}`;
    const songTitle = song.title || "your special song";

    const resend = getResend();

    await resend.emails.send({
      from: env.RESEND_FROM_EMAIL!,
      to: recipientEmail,
      subject: `🎁 ${recipientName}, you've received a HarmonyGift!`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <h1 style="color: #FF6B2B; margin-bottom: 24px;">You've Got a Gift! 🎶</h1>
          <p style="color: #333; font-size: 16px; line-height: 1.6;">
            Hey ${recipientName},
          </p>
          <p style="color: #333; font-size: 16px; line-height: 1.6;">
            Someone special has created <strong>${songTitle}</strong> just for you. 
            It's a one-of-a-kind song made with love.
          </p>
          <div style="margin: 32px 0; text-align: center;">
            <a href="${giftLink}" style="display: inline-block; background: #FF6B2B; color: white; padding: 16px 32px; text-decoration: none; border-radius: 9999px; font-weight: 600; font-size: 16px;">
              Open Your Gift
            </a>
          </div>
          <p style="color: #666; font-size: 14px; line-height: 1.6;">
            Or copy this link: <a href="${giftLink}" style="color: #FF6B2B;">${giftLink}</a>
          </p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 32px 0;" />
          <p style="color: #888; font-size: 12px;">
            Powered by <a href="${baseUrl}" style="color: #FF6B2B;">HarmonyGift</a> — AI-crafted songs for the moments that matter.
          </p>
        </div>
      `,
    });

    // Log activity
    await admin.from("activity").insert({
      user_id: supabaseUserId,
      song_id: songId,
      type: "gift_sent",
      metadata: { recipientEmail, recipientName },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[POST /api/gifts/send]", err);
    const message = err instanceof Error ? err.message : "Failed to send gift.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
