// Short-lived draft of an application form, kept in this browser only.
//
// Phones often discard a page while the applicant is in another app, for
// example looking for a CV file. When they come back the page reloads and,
// without a draft, every answer is gone.
//
// localStorage rather than sessionStorage: the phone may close the whole
// browser, and session storage is not guaranteed to survive that. Because the
// device can be shared, a draft expires DRAFT_TTL_MS after the last change, is
// deleted on submit, and never holds the values in NEVER_STORED.

const PREFIX = 'cethos_apply_draft:'
const DRAFT_VERSION = 1
export const DRAFT_TTL_MS = 2 * 60 * 60 * 1000

/** Consents and signatures must be given again; ID numbers are too sensitive. */
const NEVER_STORED = [
  'privacyPolicy',
  'declarationTrue',
  'consentTest',
  'consentUnpaid',
  'ndaFullName',
  'ndaAccepted',
  'cogLicenseNumber',
  'agencyTaxId',
]

export type DraftValues = Record<string, unknown>

interface StoredDraft {
  v: number
  savedAt: number
  values: DraftValues
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}

function withoutSensitive(values: DraftValues): DraftValues {
  const out = { ...values }
  for (const key of NEVER_STORED) delete out[key]
  // Clinician licence number sits inside the registration block.
  if (isRecord(out.registration)) out.registration = { ...out.registration, number: '' }
  return out
}

function read(key: string): StoredDraft | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!isRecord(parsed) || parsed.v !== DRAFT_VERSION) return null
    if (typeof parsed.savedAt !== 'number' || !isRecord(parsed.values)) return null
    const age = Date.now() - parsed.savedAt
    if (age < 0 || age > DRAFT_TTL_MS) return null
    return { v: DRAFT_VERSION, savedAt: parsed.savedAt, values: parsed.values }
  } catch {
    return null
  }
}

function draftKeys(): string[] {
  try {
    return Object.keys(localStorage).filter((k) => k.startsWith(PREFIX))
  } catch {
    return [] // storage blocked: the form simply works without drafts
  }
}

function remove(key: string) {
  try { localStorage.removeItem(key) } catch { /* storage blocked */ }
}

/** Delete expired or unreadable drafts. Runs on every page of the site. */
export function purgeExpiredDrafts() {
  for (const key of draftKeys()) if (!read(key)) remove(key)
}

export function loadDraft(formId: string): DraftValues | null {
  return read(PREFIX + formId)?.values ?? null
}

export function saveDraft(formId: string, values: DraftValues) {
  try {
    const draft: StoredDraft = { v: DRAFT_VERSION, savedAt: Date.now(), values: withoutSensitive(values) }
    localStorage.setItem(PREFIX + formId, JSON.stringify(draft))
  } catch { /* storage full or blocked */ }
}

/** The role of the most recently edited draft among the given forms. */
export function latestDraftRole(formIds: string[]): string | null {
  let latest: StoredDraft | null = null
  for (const id of formIds) {
    const draft = read(PREFIX + id)
    if (draft && (!latest || draft.savedAt > latest.savedAt)) latest = draft
  }
  const role = latest?.values.roleType
  return typeof role === 'string' ? role : null
}

// Saves still waiting in a mounted form. They must be dropped when drafts are
// cleared, or leaving the page after submitting would write the answers back.
const pendingCancels = new Set<() => void>()

export function onDraftsCleared(cancel: () => void): () => void {
  pendingCancels.add(cancel)
  return () => { pendingCancels.delete(cancel) }
}

export function clearAllDrafts() {
  for (const cancel of pendingCancels) cancel()
  for (const key of draftKeys()) remove(key)
}
