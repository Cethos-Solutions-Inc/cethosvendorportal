/**
 * Netlify Function: signed-copy
 * The signed PDF of one of the vendor's own agreements, passed on from the
 * onboarding-send-signed-copy edge function.
 *
 * POST /sb/signed-copy   (Authorization: Bearer <session token>)
 * Body: { action: "download", format: "file", signature_id }
 * Returns: the PDF, or { success: false, error }
 */

import { makeEdgeProxy } from "./_lib/edge-proxy.js";

export const handler = makeEdgeProxy("onboarding-send-signed-copy");
