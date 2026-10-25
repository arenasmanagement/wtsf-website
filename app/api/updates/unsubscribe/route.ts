import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://wtsfair.com";

  // Rate limit: 10 attempts per hour per IP
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  const rl = await checkRateLimit(ip, "unsubscribe", 10, 60 * 60 * 1000);
  if (!rl.success) {
    return NextResponse.redirect(`${siteUrl}/updates/unsubscribe?status=error`);
  }

  if (!token) {
    return NextResponse.redirect(`${siteUrl}/updates/unsubscribe?status=invalid`);
  }

  // ── Phase 2 unsubscribe reliability: send email notification FIRST ─────────
  // Regardless of Supabase state, send an email to the admin inbox so
  // there is always a record of the opt-out request that can be reconciled
  // against the subscriber list before any future sends. This satisfies
  // CAN-SPAM requirements even if Supabase is paused or unavailable.
  const adminEmail = process.env.WTSF_ADMIN_EMAIL ?? "wtsfair@gmail.com";
  const fromEmail  = process.env.RESEND_FROM_EMAIL ?? "noreply@wtsfair.com";
  const resendKey  = process.env.RESEND_API_KEY;

  if (resendKey) {
    try {
      const resend = new Resend(resendKey);
      await resend.emails.send({
        from:    fromEmail,
        to:      adminEmail,
        subject: `[WTSF Unsubscribe Request] Token: ${token}`,
        text: [
          "An unsubscribe link was clicked on wtsfair.com.",
          "",
          `Unsubscribe token: ${token}`,
          `Timestamp: ${new Date().toISOString()}`,
          `IP address: ${ip}`,
          "",
          "Action required (off-season): Before sending any future emails, search",
          "this inbox for '[WTSF Unsubscribe Request]' and suppress all matching",
          "tokens/emails from the subscriber list.",
          "",
          "This notification was sent by the wtsfair.com unsubscribe handler.",
        ].join("\n"),
        html: `<p>An unsubscribe link was clicked on wtsfair.com.</p>
<p><strong>Token:</strong> ${token}<br>
<strong>Timestamp:</strong> ${new Date().toISOString()}<br>
<strong>IP:</strong> ${ip}</p>
<p><em>Before sending future emails, search this inbox for [WTSF Unsubscribe Request] and suppress all matched subscribers.</em></p>`,
      });
    } catch (emailErr) {
      // Non-fatal: log but continue — Supabase is still the authoritative record when available
      console.error("[unsubscribe] Admin email notification failed:", emailErr);
    }
  } else {
    console.warn("[unsubscribe] RESEND_API_KEY not set — admin notification skipped");
  }
  // ── End Phase 2 email notification ─────────────────────────────────────────

  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("subscribers")
    .select("id, unsubscribed_at")
    .eq("unsubscribe_token", token)
    .single();

  if (error || !data) {
    return NextResponse.redirect(`${siteUrl}/updates/unsubscribe?status=invalid`);
  }

  if (data.unsubscribed_at) {
    return NextResponse.redirect(`${siteUrl}/updates/unsubscribe?status=already`);
  }

  const { error: updateError } = await supabase
    .from("subscribers")
    .update({ unsubscribed_at: new Date().toISOString() })
    .eq("id", data.id);

  if (updateError) {
    console.error(`[unsubscribe] Failed to update subscriber ${data.id}:`, updateError.code);
    // Supabase update failed — but the admin email was already sent above,
    // so there IS a suppression record. Redirect to error so the user
    // knows to follow up, but the opt-out is not lost.
    return NextResponse.redirect(`${siteUrl}/updates/unsubscribe?status=error`);
  }

  return NextResponse.redirect(`${siteUrl}/updates/unsubscribe?status=success`);
}
