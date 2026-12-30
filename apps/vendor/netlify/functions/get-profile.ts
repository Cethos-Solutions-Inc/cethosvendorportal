/**
 * Netlify Function: get-profile
 * Port of vendor-get-profile. Returns vendor profile + language pairs +
 * active rates + payment info + cvp_translators metadata + computed
 * profile_completeness across the 5 dashboard checklist items.
 *
 * POST /sb/get-profile
 * Body: { session_token: string }
 */

import { query } from "./_lib/db.js";
import { requireSession } from "./_lib/session.js";
import { json, parseBody, err, type NetlifyResponse } from "./_lib/response.js";

interface VendorRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  phone_unverified: boolean;
  status: string;
  vendor_type: string | null;
  country: string | null;
  province_state: string | null;
  city: string | null;
  availability_status: string | null;
  certifications: unknown;
  years_experience: number | null;
  rate_per_page: number | null;
  rate_currency: string | null;
  specializations: unknown;
  minimum_rate: number | null;
  total_projects: number | null;
  last_project_date: string | null;
  rating: number | null;
  tax_id: string | null;
  tax_name: string | null;
  tax_rate: number | null;
  preferred_rate_currency: string | null;
  native_languages: string[] | null;
  contractor_type: string;
  profile_photo_url: string | null;
}

interface UpgradeRequest {
  id: string;
  from_type: string;
  to_type: string;
  status: string;
  requested_at: string;
  vendor_justification: string | null;
  reviewed_at: string | null;
  reviewer_notes: string | null;
}

export const handler = async (event: {
  body: string | null;
  isBase64Encoded?: boolean;
}): Promise<NetlifyResponse> => {
  try {
    const body = parseBody(event.body, event.isBase64Encoded) as { session_token?: string };
    const auth = await requireSession(body);
    if ("statusCode" in auth) return auth;
    const { vendor_id } = auth;

    const vendors = await query<VendorRow>(
      `SELECT id, full_name, email, phone,
              (phone IS NOT NULL AND phone = sms_unreachable_phone) AS phone_unverified,
              status, vendor_type, country, province_state,
              city, availability_status, certifications, years_experience, rate_per_page,
              rate_currency, specializations, minimum_rate, total_projects, last_project_date,
              rating, tax_id, tax_name, tax_rate, preferred_rate_currency, native_languages,
              contractor_type, profile_photo_url
       FROM vendors WHERE id = $1 LIMIT 1`,
      [vendor_id],
    );
    const vendor = vendors[0];
    if (!vendor) return err("Vendor not found", 404);

    // Most recent upgrade request (pending OR resolved — UI uses this
    // to show "Pending review" vs "Rejected — submit another" states).
    const upgradeRequests = await query<UpgradeRequest>(
      `SELECT id, from_type, to_type, status, requested_at, vendor_justification,
              reviewed_at, reviewer_notes
       FROM vendor_contractor_upgrade_requests
       WHERE vendor_id = $1
       ORDER BY requested_at DESC
       LIMIT 1`,
      [vendor_id],
    );
    const latestUpgradeRequest = upgradeRequests[0] ?? null;

    const languagePairs = await query<{
      id: string; source_language: string; target_language: string;
      is_active: boolean; notes: string | null; created_at: string;
    }>(
      `SELECT id, source_language, target_language, is_active, notes, created_at
       FROM vendor_language_pairs WHERE vendor_id = $1 ORDER BY source_language`,
      [vendor_id],
    );

    const rates = await query<{
      id: string; service_id: string; language_pair_id: string | null;
      calculation_unit: string; rate: number; currency: string; rate_cad: number | null;
      minimum_charge: number | null; minimum_charge_unit: string | null;
      source: string; is_active: boolean;
      valid_from: string | null; valid_until: string | null; notes: string | null;
    }>(
      `SELECT id, service_id, language_pair_id, calculation_unit, rate, currency, rate_cad,
              minimum_charge, minimum_charge_unit, source, is_active, valid_from, valid_until, notes
       FROM vendor_rates WHERE vendor_id = $1 AND is_active = true ORDER BY created_at`,
      [vendor_id],
    );

    const serviceIds = Array.from(new Set(rates.map((r) => r.service_id).filter(Boolean)));
    const services = serviceIds.length > 0
      ? await query<{ id: string; code: string; name: string; category: string }>(
          `SELECT id, code, name, category FROM services WHERE id = ANY($1::uuid[])`,
          [serviceIds],
        )
      : [];
    const serviceMap = new Map(services.map((s) => [s.id, s]));
    const ratesWithService = rates.map((r) => ({
      ...r,
      service: serviceMap.get(r.service_id) ?? null,
    }));

    const payments = await query<{
      id: string; payment_currency: string | null; payment_method: string | null;
      invoice_notes: string | null; updated_at: string;
      payment_terms_days: number; change_acknowledged_at: string | null;
      payment_details: unknown;
    }>(
      // payment_details holds the method-specific payout fields (e.g. PayPal
      // email, bank account). It MUST be selected here — without it the Payment
      // page reads back an empty form after a successful save (bug 1f1de2d2 /
      // b4167fbf: "saved but the email field is empty on reload").
      `SELECT id, payment_currency, payment_method, invoice_notes,
              payment_terms_days, change_acknowledged_at, updated_at, payment_details
       FROM vendor_payment_info WHERE vendor_id = $1 LIMIT 1`,
      [vendor_id],
    );
    const paymentInfo = payments[0] ?? null;

    // The Airwallex form saves the bank account in vendor_payout_details, not
    // in vendor_payment_info. Existence only: never return payout details. A
    // failure here must not take the whole profile down.
    let hasPayoutDetails = false;
    try {
      const payoutRows = await query<{ n: number }>(
        `SELECT COUNT(*)::int AS n FROM vendor_payout_details
         WHERE vendor_id = $1
           AND (beneficiary IS NOT NULL OR paypal_receiver_email IS NOT NULL)`,
        [vendor_id],
      );
      hasPayoutDetails = (payoutRows[0]?.n ?? 0) > 0;
    } catch {
      console.error("get-profile: payout details check failed");
    }

    const translators = await query<{
      id: string; tier: string | null; profile_completeness: number | null;
      bio: string | null; approved_combinations: unknown; cat_tools: string[] | null;
      profile_photo_url: string | null;
    }>(
      // Photo: cvp_translators first, then vendors.profile_photo_url — vendors
      // without a cvp_translators row (direct-onboarded) only have the latter.
      `SELECT id, tier, profile_completeness, bio, approved_combinations, cat_tools,
              COALESCE(profile_photo_url, $2) AS profile_photo_url
       FROM cvp_translators WHERE email = $1 LIMIT 1`,
      [vendor.email, vendor.profile_photo_url],
    );
    const translatorProfile = translators[0] ?? null;

    // Has the vendor uploaded any ISO 17100 evidence? Count rows in
    // vendor_cvs OR a non-empty certifications jsonb on the vendor row.
    const cvCountRows = await query<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM vendor_cvs WHERE vendor_id = $1`,
      [vendor_id],
    );
    const cvCount = cvCountRows[0]?.n ?? 0;
    const certsArr = Array.isArray(vendor.certifications) ? (vendor.certifications as unknown[]) : [];
    const hasIsoEvidence = cvCount > 0 || certsArr.length > 0;

    const completedSteps: Record<string, boolean> = {
      // Profile photo removed — no uploader exists; was an unreachable
      // completeness step (bug 482f3dfa).
      // Any explicit availability status satisfies this step. Previously this
      // required status !== "available", which inverted the score: choosing
      // "Available" marked the step INCOMPLETE while "Busy" marked it complete
      // (bug 82bc8cfd / 09e1cfc0).
      availability: !!vendor.availability_status,
      languages: languagePairs.some((lp) => lp.is_active),
      rates: rates.length > 0,
      // Bank details typed into the older fields can't be used to pay, so they
      // don't complete the step: the vendor has to use the Airwallex form.
      payment: hasPayoutDetails || ["paypal", "cheque"].includes(paymentInfo?.payment_method ?? ""),
      iso_native_languages: Array.isArray(vendor.native_languages) && vendor.native_languages.length > 0,
      iso_years_experience: vendor.years_experience != null,
      iso_specializations: Array.isArray(vendor.specializations) && (vendor.specializations as unknown[]).length > 0,
      iso_evidence_uploaded: hasIsoEvidence,
    };
    const totalSteps = Object.keys(completedSteps).length;
    const doneSteps = Object.values(completedSteps).filter(Boolean).length;
    const completeness = totalSteps === 0 ? 0 : Math.round((doneSteps / totalSteps) * 100);

    return json({
      vendor,
      language_pairs: languagePairs,
      rates: ratesWithService,
      payment_info: paymentInfo,
      translator_profile: translatorProfile,
      profile_completeness: completeness,
      completed_steps: completedSteps,
      contractor_upgrade_request: latestUpgradeRequest,
    });
  } catch (e) {
    console.error("get-profile error:", e);
    return err("Internal server error", 500, { detail: e instanceof Error ? e.message : String(e) });
  }
};
