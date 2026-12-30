/**
 * Netlify Function: update-payment-info
 * Port of vendor-update-payment-info. Upserts vendor_payment_info row.
 *
 * Cooling-off rule: when an existing vendor changes any payout-routing
 * field (method/details/currency), the vendor must acknowledge that the
 * change applies from the next payment cycle — anything processed in the
 * past 15 days continues to be paid to the OLD payout details. The
 * history trigger on vendor_payment_info preserves prior versions so AR
 * can route correctly.
 *
 * POST /sb/update-payment-info
 * Body: {
 *   session_token: string,
 *   payment_method?, payment_details?, payment_currency?, invoice_notes?,
 *   change_acknowledged?: boolean   // required when changing existing row
 * }
 */

import { query } from "./_lib/db.js";
import { requireSession } from "./_lib/session.js";
import { json, parseBody, err, type NetlifyResponse } from "./_lib/response.js";

// Product-approved methods only (2026-05-16). 'wise' is grandfathered
// at the DB layer for 8 legacy rows but is NOT accepted for new writes
// here — the UI also drops it from the dropdown, so legacy wise vendors
// are forced to pick a current method on their next save.
const VALID_METHODS = new Set([
  "bank_transfer", "paypal", "wire_transfer", "cheque",
]);

interface Body {
  session_token?: string;
  payment_method?: string;
  payment_details?: Record<string, unknown>;
  payment_currency?: string;
  invoice_notes?: string;
  change_acknowledged?: boolean;
}

interface ExistingRow {
  id: string;
  payment_method: string | null;
  payment_details: Record<string, unknown> | null;
  payment_currency: string | null;
}

function payoutFieldsChanged(existing: ExistingRow, body: Body): boolean {
  if (body.payment_method !== undefined && body.payment_method !== existing.payment_method) return true;
  if (body.payment_currency !== undefined && body.payment_currency !== existing.payment_currency) return true;
  if (body.payment_details !== undefined) {
    const a = JSON.stringify(existing.payment_details ?? {});
    const b = JSON.stringify(body.payment_details ?? {});
    if (a !== b) return true;
  }
  return false;
}

export const handler = async (event: {
  body: string | null;
  isBase64Encoded?: boolean;
}): Promise<NetlifyResponse> => {
  try {
    const body = parseBody(event.body, event.isBase64Encoded) as Body;
    const auth = await requireSession(body);
    if ("statusCode" in auth) return auth;
    const { vendor_id } = auth;

    if (body.payment_method && !VALID_METHODS.has(body.payment_method)) {
      return err(`Invalid payment method. Must be one of: ${Array.from(VALID_METHODS).join(", ")}`, 400);
    }

    const existing = await query<ExistingRow>(
      `SELECT id, payment_method, payment_details, payment_currency
       FROM vendor_payment_info WHERE vendor_id = $1 LIMIT 1`,
      [vendor_id],
    );

    // Bank details go only through the Airwallex form. A vendor who already has
    // one of the older bank methods can still save currency and notes.
    if (
      (body.payment_method === "bank_transfer" || body.payment_method === "wire_transfer") &&
      existing[0]?.payment_method !== body.payment_method
    ) {
      return err("Add your bank details in the Bank Transfer form at the top of this page. Reload the page if you do not see it.", 400);
    }

    if (existing[0]) {
      // Require explicit acknowledgement when payout routing changes on an
      // existing record — invoice_notes-only updates are exempt.
      if (payoutFieldsChanged(existing[0], body) && !body.change_acknowledged) {
        return err(
          "Please confirm the cooling-off notice before changing your payment details. Payments processed in the last 15 days will still go to the previous method.",
          400,
          { error_code: "acknowledgement_required" },
        );
      }

      const sets: string[] = ["updated_at = now()"];
      const params: unknown[] = [];
      const push = (col: string, val: unknown) => {
        params.push(val);
        sets.push(`${col} = $${params.length}`);
      };
      if (body.payment_method !== undefined) push("payment_method", body.payment_method);
      if (body.payment_details !== undefined) push("payment_details", JSON.stringify(body.payment_details));
      if (body.payment_currency !== undefined) push("payment_currency", body.payment_currency);
      if (body.invoice_notes !== undefined) push("invoice_notes", body.invoice_notes);
      if (payoutFieldsChanged(existing[0], body)) {
        push("change_acknowledged_at", new Date().toISOString());
      }
      params.push(existing[0].id);
      await query(
        `UPDATE vendor_payment_info SET ${sets.join(", ")} WHERE id = $${params.length}`,
        params,
      );
    } else {
      // First-time setup — no acknowledgement needed because nothing was
      // routing payouts before this row. Default payment_terms_days
      // comes from the column default (45).
      await query(
        `INSERT INTO vendor_payment_info
           (vendor_id, payment_method, payment_details, payment_currency, invoice_notes, updated_at)
         VALUES ($1, $2, $3, $4, $5, now())`,
        [
          vendor_id,
          body.payment_method ?? null,
          body.payment_details ? JSON.stringify(body.payment_details) : null,
          body.payment_currency ?? null,
          body.invoice_notes ?? null,
        ],
      );
    }

    const updated = await query(
      `SELECT id, payment_currency, payment_method, invoice_notes,
              payment_terms_days, change_acknowledged_at, updated_at
       FROM vendor_payment_info WHERE vendor_id = $1 LIMIT 1`,
      [vendor_id],
    );

    return json({ success: true, payment_info: updated[0] ?? null });
  } catch (e) {
    console.error("update-payment-info error:", e);
    return err("Internal server error", 500, { detail: e instanceof Error ? e.message : String(e) });
  }
};
