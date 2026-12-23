import { serve } from "https://deno.land/std@0.208.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import {
  generateOtp,
  generateSalt,
  hashOtp,
  OTP_LOCKOUT_MINUTES,
  OTP_MAX_ATTEMPTS,
  timingSafeEqual,
} from "../_shared/otp-crypto.ts";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Twilio refusals that mean "our SMS can't reach this number", as opposed to a
// mistyped number (21211) or a credentials problem (20003):
//   21612 - our sender can't deliver to this network (e.g. Bangladesh)
//   21408 - SMS to this country is not enabled on our account
const SMS_UNREACHABLE_CODES = new Set([21612, 21408]);

const VENDOR_COLUMNS =
  "id, full_name, business_name, email, phone, sms_unreachable_phone, status, vendor_type, contractor_type, country, availability_status";

// Saves the phone on the vendor and mirrors it to cvp_translators. An
// unverified number is also stored in sms_unreachable_phone: the number counts
// as "not verified" for as long as the two columns are equal.
// deno-lint-ignore no-explicit-any -- untyped client, same as the rest of this file
async function savePhone(supabase: any, vendorId: string, phone: string, verified: boolean) {
  const { data, error } = await supabase
    .from("vendors")
    .update({ phone, sms_unreachable_phone: verified ? null : phone })
    .eq("id", vendorId)
    .select(VENDOR_COLUMNS)
    .single();
  if (error || !data) return { vendor: null, error: error ?? new Error("Vendor not found") };

  await supabase.from("cvp_translators").update({ phone }).eq("email", data.email);

  const { sms_unreachable_phone: _marker, ...vendor } = data;
  return { vendor: { ...vendor, phone_unverified: !verified }, error: null };
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    const token = authHeader?.replace("Bearer ", "");

    if (!token) {
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Validate session
    const { data: session, error: sessionErr } = await supabase
      .from("vendor_sessions")
      .select("vendor_id")
      .eq("session_token", token)
      .gt("expires_at", new Date().toISOString())
      .single();

    if (sessionErr || !session) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired session" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const action = body.action as string;

    if (action === "send") {
      // Normalize: strip spaces, dashes, parens — keep + and digits only
      const rawPhone = (body.phone as string)?.trim() || "";
      const phone = rawPhone.replace(/[\s\-().]/g, "");

      if (!phone || phone.length < 8 || !phone.startsWith("+")) {
        return new Response(
          JSON.stringify({ error: "Enter phone with country code, e.g. +14165551234" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Rate limit: 60 seconds
      const sixtySecondsAgo = new Date(Date.now() - 60_000).toISOString();
      const { data: recentOtp } = await supabase
        .from("vendor_otp")
        .select("id")
        .eq("vendor_id", session.vendor_id)
        .eq("channel", "phone_verify")
        .eq("verified", false)
        .gte("created_at", sixtySecondsAgo)
        .limit(1);

      if (recentOtp && recentOtp.length > 0) {
        return new Response(
          JSON.stringify({ error: "Please wait before requesting another code" }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Get vendor email for the OTP record
      const { data: vendor } = await supabase
        .from("vendors")
        .select("email")
        .eq("id", session.vendor_id)
        .single();

      if (!vendor) {
        return new Response(
          JSON.stringify({ error: "Vendor not found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Hash-at-rest (audit H-4): only the hash + salt land in DB; the raw
      // code travels in the SMS body and stays in this scope.
      const otpCode = generateOtp();
      const salt = generateSalt();
      const otpHash = await hashOtp(otpCode, salt);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

      // Store OTP with channel=phone_verify and the NEW phone in the phone field
      const { error: insertErr } = await supabase.from("vendor_otp").insert({
        vendor_id: session.vendor_id,
        email: vendor.email,
        phone,
        channel: "phone_verify",
        otp_hash: otpHash,
        salt,
        attempts: 0,
        expires_at: expiresAt,
      });

      if (insertErr) {
        console.error("Failed to insert OTP:", insertErr);
        return new Response(
          JSON.stringify({ error: "Failed to generate code" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Send SMS via Twilio
      const twilioSid = Deno.env.get("TWILIO_ACCOUNT_SID");
      const twilioToken = Deno.env.get("TWILIO_AUTH_TOKEN");
      const twilioFrom = Deno.env.get("TWILIO_FROM_NUMBER");
      if (!twilioSid || !twilioToken || !twilioFrom) {
        console.error("TWILIO credentials missing — sid:", !!twilioSid, "token:", !!twilioToken, "from:", !!twilioFrom);
        return new Response(
          JSON.stringify({ error: "SMS service not configured. TWILIO credentials missing." }),
          { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const smsContent = `Your CETHOS verification code is: ${otpCode}. Expires in 10 minutes.`;
      const basicAuth = btoa(`${twilioSid}:${twilioToken}`);
      const formBody = new URLSearchParams({ To: phone, From: twilioFrom, Body: smsContent });

      const smsRes = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
        {
          method: "POST",
          headers: {
            "Authorization": `Basic ${basicAuth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: formBody.toString(),
        }
      );

      if (!smsRes.ok) {
        const errBody = await smsRes.text();
        console.error("Twilio SMS failed:", smsRes.status, errBody);
        let detail: unknown;
        try { detail = JSON.parse(errBody); } catch { detail = errBody; }

        // Our SMS can't reach this number, so no code can ever arrive. Save the
        // number as "not verified"; codes for this vendor then go by email only.
        const twilioCode = Number((detail as { code?: unknown } | null)?.code);
        if (SMS_UNREACHABLE_CODES.has(twilioCode)) {
          const saved = await savePhone(supabase, session.vendor_id, phone, false);
          if (saved.error) {
            console.error("Failed to save unverified phone:", saved.error);
            return new Response(
              JSON.stringify({ error: "Failed to save phone number" }),
              { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          }
          return new Response(
            JSON.stringify({ success: true, saved_unverified: true, vendor: saved.vendor }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({ error: "Failed to send SMS", detail }),
          { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Mask phone for display
      const prefix = phone.startsWith("+") ? phone.slice(0, 3) : phone.slice(0, 1);
      const suffix = phone.slice(-2);
      const masked = `${prefix}${"*".repeat(Math.max(0, phone.length - prefix.length - suffix.length))}${suffix}`;

      return new Response(
        JSON.stringify({ success: true, masked_phone: masked }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "verify") {
      const otpCode = (body.otp_code as string)?.trim();
      const phone = ((body.phone as string)?.trim() || "").replace(/[\s\-().]/g, "");

      if (!otpCode || !phone) {
        return new Response(
          JSON.stringify({ error: "Phone and code are required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Find matching OTP (hash-at-rest, audit H-4 pattern).
      const { data: otp, error: otpErr } = await supabase
        .from("vendor_otp")
        .select("id, otp_hash, salt, attempts, locked_until")
        .eq("vendor_id", session.vendor_id)
        .eq("phone", phone)
        .eq("channel", "phone_verify")
        .eq("verified", false)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (otpErr || !otp) {
        return new Response(
          JSON.stringify({ error: "Invalid or expired code" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (otp.locked_until && new Date(otp.locked_until as string) > new Date()) {
        return new Response(
          JSON.stringify({ error: "Too many attempts. Request a new code." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const match =
        otp.otp_hash != null &&
        otp.salt != null &&
        timingSafeEqual(await hashOtp(otpCode, otp.salt as string), otp.otp_hash as string);

      if (!match) {
        const newAttempts = (otp.attempts as number) + 1;
        const shouldLock = newAttempts >= OTP_MAX_ATTEMPTS;
        const lockedUntil = shouldLock
          ? new Date(Date.now() + OTP_LOCKOUT_MINUTES * 60 * 1000).toISOString()
          : null;
        await supabase
          .from("vendor_otp")
          .update({ attempts: newAttempts, locked_until: lockedUntil })
          .eq("id", otp.id);
        return new Response(
          JSON.stringify({
            error: shouldLock
              ? "Too many attempts. Request a new code."
              : "Invalid code",
          }),
          { status: shouldLock ? 429 : 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Mark OTP verified
      await supabase
        .from("vendor_otp")
        .update({ verified: true })
        .eq("id", otp.id);

      // Update vendor phone
      const saved = await savePhone(supabase, session.vendor_id, phone, true);

      if (saved.error) {
        console.error("Failed to update phone:", saved.error);
        return new Response(
          JSON.stringify({ error: "Failed to save phone number" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ success: true, vendor: saved.vendor }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action. Use 'send' or 'verify'." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("vendor-verify-phone error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
