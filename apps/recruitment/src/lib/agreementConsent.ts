/**
 * The tick-box text when signing an agreement. Stored with the signature, so it must
 * stay the same as consentText() in supabase/functions/_shared/agreement-signing.ts
 * in the admin repository.
 */
export function agreementConsent(title: string, version: string | null): string {
  return `I have read the ${title}${version ? ` (${version})` : ''} and I agree to its terms. My details above are correct. I agree to sign this document electronically.`
}
