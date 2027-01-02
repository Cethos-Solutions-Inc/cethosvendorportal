/**
 * Netlify Function: sign-nda
 * Records the signature of the NDA or the General Vendor Service Agreement (GVSA).
 * No code is asked: see _lib/agreement-signing.ts for how the signer is known.
 *
 * GVSA clause 5.1 recites the NDA as already accepted, so signing the
 * GVSA requires a current NDA signature against the active NDA
 * template first.
 *
 * POST /sb/sign-nda
 * Body: { session_token, agreement_type?: "nda" | "gvsa", template_id, signed_full_name, details, agreed }
 * Returns: { success, signature_id, signed_at, template_version, agreement_type }
 *
 * Body: { session_token, agreement_type, template_id, action: "opened" }
 * Notes that the vendor opened the document. Returns: { success }
 *
 * Body: { session_token, agreement_type, action: "start" }
 * Returns: { success, sign_url }: the signing page, where the vendor signs on the PDF.
 */

import { query } from "./_lib/db.js";
import { requireSession } from "./_lib/session.js";
import { json, parseBody, err, type NetlifyResponse } from "./_lib/response.js";
import {
  cleanDetails, consentText, EARLIER_CONSENT, logDocumentOpened, openSigningPage, portalIdentity, recordSignature,
} from "./_lib/agreement-signing.js";

interface Template {
  id: string;
  title: string;
  version_label: string;
  body_html: string;
}

export const handler = async (event: {
  body: string | null;
  isBase64Encoded?: boolean;
  headers?: Record<string, string | undefined>;
}): Promise<NetlifyResponse> => {
  try {
    const body = parseBody(event.body, event.isBase64Encoded) as {
      session_token?: string;
      action?: string;
      template_id?: string;
      details?: unknown;
      agreed?: boolean;
      signed_full_name?: string;
      agreement_type?: string;
    };
    const auth = await requireSession(body);
    if ("statusCode" in auth) return auth;
    const { vendor_id } = auth;

    const agreementType = body.agreement_type ?? "nda";
    if (agreementType !== "nda" && agreementType !== "gvsa") {
      return err("agreement_type must be 'nda' or 'gvsa'", 400);
    }

    const vendors = await query<{ email: string; full_name: string | null }>(`SELECT email, full_name FROM vendors WHERE id = $1 LIMIT 1`, [vendor_id]);
    const vendor = vendors[0];
    if (!vendor) return err("Vendor not found", 404);

    const tpls = await query<Template>(
      `SELECT id, title, version_label, body_html
       FROM nda_templates
       WHERE is_active = true AND jurisdiction = 'global' AND agreement_type = $1
       LIMIT 1`,
      [agreementType],
    );
    const template = tpls[0];
    if (!template) return err(`No active ${agreementType.toUpperCase()} template configured`, 500);

    const identity = await portalIdentity(String(body.session_token ?? "").trim(), vendor_id);

    if (body.action === "opened") {
      if (!identity.impersonated && body.template_id === template.id) {
        await logDocumentOpened({ vendorId: vendor_id, agreementType, templateId: template.id, email: vendor.email, headers: event.headers });
      }
      return json({ success: true });
    }

    if (identity.impersonated) return err("You are viewing the portal as this vendor. Only the vendor can sign.", 403);

    const starting = body.action === "start";
    const signedFullName = (body.signed_full_name ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
    if (!starting && signedFullName.length < 3) {
      return err("Please type your full legal name (at least 3 characters)", 400);
    }
    // A page opened before January 2027 sends no template_id.
    if (body.template_id && body.template_id !== template.id) {
      return err("The agreement was updated. Please reload this page.", 409);
    }
    if (!starting && body.template_id && body.agreed !== true) return err("Please tick the box to agree.", 400);

    // GVSA cl. 5.1 incorporates the NDA by reference as already
    // accepted — enforce NDA-first ordering (a staff waiver counts).
    if (agreementType === "gvsa") {
      const ndaOk = await query<{ ok: boolean }>(
        `SELECT EXISTS (
           SELECT 1 FROM vendor_nda_signatures s
           JOIN nda_templates t ON t.id = s.nda_template_id AND t.is_active = true
           WHERE s.vendor_id = $1 AND s.is_current = true AND s.agreement_type = 'nda'
         ) OR COALESCE((SELECT nda_waived_until > now() FROM vendors WHERE id = $1), false) AS ok`,
        [vendor_id],
      );
      if (!ndaOk[0]?.ok) {
        return err("Please sign the Confidentiality Agreement first — the Service Agreement incorporates it by reference.", 409);
      }
    }

    if (starting) {
      const signUrl = await openSigningPage({
        vendorId: vendor_id, name: vendor.full_name, email: vendor.email, agreementType, template, identity,
      });
      return json({ success: true, sign_url: signUrl });
    }

    const details = cleanDetails(body.details);
    const saved = await recordSignature({
      agreement_type: agreementType,
      nda_template_id: template.id,
      vendor_id,
      signed_full_name: signedFullName,
      signed_email: vendor.email,
      signed_phone: details.phone ?? null,
      signed_html_snapshot: template.body_html,
      consent_text: body.template_id ? consentText(template.title, template.version_label) : EARLIER_CONSENT,
      signer_details: details,
      verification_log: { ...identity.log, template_version: template.version_label },
    }, event.headers, "Replaced by new signature");

    // Mirror status onto vendors row for admin views (best-effort).
    const mirrorSql = agreementType === "nda"
      ? `UPDATE vendors SET nda_signed_at = $1, nda_template_id = $2 WHERE id = $3`
      : `UPDATE vendors SET gvsa_signed_at = $1, gvsa_template_id = $2 WHERE id = $3`;
    await query(mirrorSql, [saved.signed_at, template.id, vendor_id])
      .catch(() => { /* columns may not exist on older deploys */ });

    return json({
      success: true,
      signature_id: saved.id,
      signed_at: saved.signed_at,
      template_version: template.version_label,
      agreement_type: agreementType,
    });
  } catch (e) {
    console.error("sign-nda error:", e);
    return err("Internal server error", 500, { detail: e instanceof Error ? e.message : String(e) });
  }
};
