/**
 * Saving an agreement signature from the vendor portal.
 *
 * No code is asked at signing (since January 2027). The vendor is known by the
 * portal sign-in, which uses a code sent to their email, and the signed PDF goes to
 * that same address. We record how this session signed in, and refuse to sign in a
 * "View as vendor" session.
 *
 * consentText and DETAIL_FIELDS must stay the same as
 * supabase/functions/_shared/agreement-signing.ts in the admin repository.
 */

import { createHash, randomBytes } from "node:crypto";
import { query } from "./db.js";

export function consentText(title: string, version: string | null): string {
  return `I have read the ${title}${version ? ` (${version})` : ""} and I agree to its terms. My details above are correct. I agree to sign this document electronically.`;
}

/** What the page showed before January 2027, for pages that were still open then. */
export const EARLIER_CONSENT = "I have read and understood the agreement above, and I agree to be bound by its terms.";

/** The tick box on both onboarding package pages. */
export const ONBOARDING_CONSENT = "I have read, understood, and agree to be bound by all seven documents in this onboarding package, and I agree that this package supersedes and replaces my prior agreements with Cethos as set out in clause 11.";

const DETAIL_FIELDS = ["business_name", "role", "phone", "address", "city", "province_state", "country"] as const;
export type SignerDetails = Partial<Record<(typeof DETAIL_FIELDS)[number], string>>;

export function cleanDetails(raw: unknown): SignerDetails {
  const src = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: SignerDetails = {};
  for (const key of DETAIL_FIELDS) {
    const v = typeof src[key] === "string" ? (src[key] as string).replace(/\s+/g, " ").trim().slice(0, 200) : "";
    if (v) out[key] = v;
  }
  return out;
}

const firstOf = (...v: Array<string | null | undefined>) => v.find((x) => x && x.trim())?.trim() ?? "";

/** Details we already hold: the profile first, gaps from the newest application. */
export async function prefillDetails(vendorId: string): Promise<SignerDetails> {
  const rows = await query<Record<string, string | null>>(
    `SELECT v.business_name, v.phone, v.city, v.province_state, v.country,
            v.agency_primary_contact_role AS role, v.agency_registration_country,
            a.agency_business_name AS a_business, a.phone AS a_phone, a.city AS a_city, a.country AS a_country,
            a.agency_primary_contact_role AS a_role, a.agency_registration_country AS a_reg_country
       FROM vendors v
       LEFT JOIN LATERAL (
         SELECT * FROM cvp_applications x WHERE lower(x.email) = lower(v.email) ORDER BY x.created_at DESC LIMIT 1
       ) a ON true
      WHERE v.id = $1`,
    [vendorId],
  );
  const r = rows[0] ?? {};
  return cleanDetails({
    business_name: firstOf(r.business_name, r.a_business),
    role: firstOf(r.role, r.a_role),
    phone: firstOf(r.phone, r.a_phone),
    city: firstOf(r.city, r.a_city),
    province_state: firstOf(r.province_state),
    country: firstOf(r.country, r.agency_registration_country, r.a_country, r.a_reg_country),
  });
}

type Headers = Record<string, string | undefined> | undefined;
export const userAgent = (h: Headers) => h?.["user-agent"] ?? h?.["User-Agent"] ?? null;
/** Vercel sets the first two itself; a browser can write anything into the third. */
export const clientIp = (h: Headers) =>
  (h?.["x-vercel-forwarded-for"] || h?.["x-real-ip"] || h?.["x-forwarded-for"] || "").split(",")[0].trim() || null;

export interface PortalIdentity { impersonated: boolean; log: Record<string, unknown> }

/** How this portal session signed in, for the audit page. */
export async function portalIdentity(sessionToken: string, vendorId: string): Promise<PortalIdentity> {
  const rows = await query<{
    id: string; is_impersonation: boolean | null; origin: string | null; created_at: string;
    code_channel: string | null; last_email_code_at: string | null;
  }>(
    `SELECT s.id, s.is_impersonation, s.origin, s.created_at,
            (SELECT o.channel FROM vendor_otp o
              WHERE o.vendor_id = s.vendor_id AND o.verified AND o.channel IN ('email', 'sms')
                AND (o.channel = 'sms' OR lower(o.email) = lower(v.email))
                AND o.created_at BETWEEN s.created_at - interval '15 minutes' AND s.created_at
              ORDER BY o.created_at DESC LIMIT 1) AS code_channel,
            (SELECT max(o.created_at) FROM vendor_otp o
              WHERE o.vendor_id = s.vendor_id AND o.verified AND o.channel = 'email'
                AND lower(o.email) = lower(v.email)) AS last_email_code_at
       FROM vendor_sessions s JOIN vendors v ON v.id = s.vendor_id
      WHERE s.session_token = $1 AND s.vendor_id = $2`,
    [sessionToken, vendorId],
  );
  const s = rows[0];
  const signedInWith = s?.origin === "otp" && s.code_channel === "email" ? "email_code"
    : s?.origin === "otp" && s.code_channel === "sms" ? "sms_code"
    : s?.origin === "password-trusted" ? "password_trusted_device" : s?.origin ?? "not_recorded";
  return {
    impersonated: !!s?.is_impersonation,
    log: {
      method: "portal_sign_in",
      session_id: s?.id ?? null,
      signed_in_with: signedInWith,
      signed_in_at: s?.created_at ?? null,
      last_email_code_at: s?.last_email_code_at ?? null,
    },
  };
}

export async function logDocumentOpened(e: {
  vendorId: string; agreementType: string; templateId: string | null; email: string; headers: Headers;
}): Promise<void> {
  await query(
    `INSERT INTO cvp_agreement_signing_events (event, agreement_type, nda_template_id, vendor_id, email, ip, user_agent)
     VALUES ('document_opened', $1, $2, $3, $4, $5, $6)`,
    [e.agreementType, e.templateId, e.vendorId, e.email, clientIp(e.headers), userAgent(e.headers)],
  );
}

/**
 * Opens the document on the Cethos signing page (portal.cethos.com/nda/…), where the
 * vendor signs on the PDF itself. The link works once, for 24 hours, and only its
 * SHA-256 is kept. `origin` is read by nda-sign-otp-send in the admin repository
 * (LinkOrigin in _shared/agreement-links.ts): it saves the signature for this vendor.
 */
export async function openSigningPage(p: {
  vendorId: string; name: string | null; email: string; agreementType: "nda" | "gvsa";
  template: { id: string; title: string; version_label: string }; identity: PortalIdentity;
}): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const name = p.name?.trim() || p.email;
  await query(
    `INSERT INTO nda_signing_links (kind, label, nda_template_id, token, token_hash, expires_at, recipient_name, recipient_email, origin)
     VALUES ('directed', $1, $2, NULL, $3, now() + interval '24 hours', $4, $5, $6::jsonb)`,
    [
      `${p.template.title} → ${name}`.slice(0, 300), p.template.id, createHash("sha256").update(token).digest("hex"), name, p.email,
      JSON.stringify({
        verification_log: { ...p.identity.log, template_version: p.template.version_label },
        agreement_type: p.agreementType,
        vendor_id: p.vendorId,
        return_url: `https://vendor.cethos.com/${p.agreementType}?signed=1`,
      }),
    ],
  );
  return `${process.env.ADMIN_PORTAL_URL || "https://portal.cethos.com"}/nda/${token}`;
}

export interface SignatureInput {
  agreement_type: string;
  nda_template_id?: string | null;
  onboarding_package_id?: string | null;
  vendor_id: string;
  signed_full_name: string;
  signed_email: string | null;
  signed_phone?: string | null;
  signed_html_snapshot: string;
  consent_text: string;
  signer_details: SignerDetails;
  verification_log: Record<string, unknown>;
}

/**
 * Saves the signature and retires the previous one in one database step. The signed
 * PDF is made and emailed by a background job within a few minutes.
 */
export async function recordSignature(
  sig: SignatureInput, headers: Headers, reason: string, keepExisting = false,
): Promise<{ id: string; signed_at: string; already_signed: boolean }> {
  const rows = await query<{ signature_id: string; signed_at: string; already_signed: boolean }>(
    `SELECT * FROM record_agreement_signature($1::jsonb, ARRAY['vendor'], $2, $3)`,
    [JSON.stringify({ ...sig, email_copy: true, signer_ip: clientIp(headers), signer_user_agent: userAgent(headers) }), reason, keepExisting],
  );
  return { id: rows[0].signature_id, signed_at: rows[0].signed_at, already_signed: rows[0].already_signed };
}
