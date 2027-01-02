/**
 * Netlify Function: sign-onboarding-package
 * Records a clickwrap signature for the External Contractor Onboarding &
 * Compliance Package (the 7-document IQVIA package). No code is asked: see
 * _lib/agreement-signing.ts for how the signer is known.
 *
 * The signed package contains and supersedes a Confidentiality/NDA and a
 * Services Agreement (Docs 1 & 2 + the s.11 supersession clause), so signing
 * it also satisfies the separate global NDA/GVSA gate: we set
 * vendors.nda_waived_until far into the future (the gate treats a waiver as
 * covering both agreements). This is intentional and reversible.
 *
 * POST /sb/sign-onboarding-package
 * Body: { session_token, signed_full_name }
 * Returns: { success, signature_id, signed_at, package_id }
 */

import { query } from "./_lib/db.js";
import { requireSession } from "./_lib/session.js";
import { json, parseBody, err, type NetlifyResponse } from "./_lib/response.js";
import { ONBOARDING_CONSENT, portalIdentity, recordSignature } from "./_lib/agreement-signing.js";
import { renderOnboardingPackage, type OnboardingFields } from "./_lib/onboarding-template.js";

// Far-future waiver that suppresses the SEPARATE global NDA/GVSA gate — the
// onboarding package already incorporates and supersedes both.
const GATE_WAIVER_UNTIL = "2099-12-31T00:00:00Z";

interface PackageRow {
  id: string;
  reference_code: string | null;
  contractor_name: string | null;
  contractor_email: string | null;
  language_pair_display: string | null;
  effective_date_iso: string | null;
  pre_incorp: boolean;
}

interface VendorRow {
  email: string;
}

export const handler = async (event: {
  body: string | null;
  isBase64Encoded?: boolean;
  headers?: Record<string, string | undefined>;
}): Promise<NetlifyResponse> => {
  try {
    const body = parseBody(event.body, event.isBase64Encoded) as {
      session_token?: string;
      signed_full_name?: string;
    };
    const auth = await requireSession(body);
    if ("statusCode" in auth) return auth;
    const { vendor_id } = auth;

    const signedFullName = (body.signed_full_name ?? "").trim();
    if (signedFullName.length < 3) {
      return err("Please type your full legal name (at least 3 characters)", 400);
    }

    const vendors = await query<VendorRow>(
      `SELECT email FROM vendors WHERE id = $1 LIMIT 1`,
      [vendor_id],
    );
    const vendor = vendors[0];
    if (!vendor) return err("Vendor not found", 404);

    const pkgs = await query<PackageRow>(
      `SELECT id, reference_code, contractor_name, contractor_email, language_pair_display,
              to_char(engagement_effective_date, 'YYYY-MM-DD') AS effective_date_iso, pre_incorp
         FROM vendor_onboarding_packages
        WHERE vendor_id = $1 AND is_current = true
        LIMIT 1`,
      [vendor_id],
    );
    const pkg = pkgs[0];
    if (!pkg) return err("No onboarding package is assigned to your profile.", 404);

    const identity = await portalIdentity(String(body.session_token ?? "").trim(), vendor_id);
    if (identity.impersonated) return err("You are viewing the portal as this vendor. Only the vendor can sign.", 403);

    const fields: OnboardingFields = {
      contractor_name: pkg.contractor_name ?? "",
      reference_code: pkg.reference_code ?? "",
      contractor_email: pkg.contractor_email ?? "",
      language_pair_display: pkg.language_pair_display ?? "",
      engagement_effective_date_iso: pkg.effective_date_iso ?? "",
      pre_incorp: !!pkg.pre_incorp,
    };
    const snapshot = renderOnboardingPackage(fields);

    const saved = await recordSignature({
      agreement_type: "onboarding",
      onboarding_package_id: pkg.id,
      vendor_id: vendor_id,
      signed_full_name: signedFullName,
      signed_email: vendor.email,
      signed_html_snapshot: snapshot,
      consent_text: ONBOARDING_CONSENT,
      signer_details: {},
      verification_log: identity.log,
    }, event.headers, "Replaced by new onboarding signature");

    // Stamp the profile + suppress the separate global NDA/GVSA gate (the
    // package incorporates and supersedes both). Best-effort.
    await query(
      `UPDATE vendors
          SET onboarding_signed_at = $1,
              nda_waived_until = GREATEST(COALESCE(nda_waived_until, $2::timestamptz), $2::timestamptz)
        WHERE id = $3`,
      [saved.signed_at, GATE_WAIVER_UNTIL, vendor_id],
    ).catch(() => { /* columns may not exist on older deploys */ });

    return json({
      success: true,
      signature_id: saved.id,
      signed_at: saved.signed_at,
      package_id: pkg.id,
    });
  } catch (e) {
    console.error("sign-onboarding-package error:", e);
    return err("Internal server error", 500, { detail: e instanceof Error ? e.message : String(e) });
  }
};
