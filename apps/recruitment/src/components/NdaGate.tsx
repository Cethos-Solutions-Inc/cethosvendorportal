import { useEffect, useState } from 'react'
import { Layout } from './Layout'
import { SignerDetailsFields, type SignerDetails } from './SignerDetailsFields'
import { Loader2, ShieldCheck, AlertTriangle, PenLine } from 'lucide-react'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string

export interface NdaTemplate {
  id: string
  title: string
  version_label: string | null
  body_html: string
}

interface NdaGateProps {
  token: string
  kind: 'quiz' | 'test'
  applicantName: string
  applicantEmail?: string | null
  nda: NdaTemplate | null
  /** Called after the NDA is accepted — re-fetch the assessment. */
  onSigned: () => void
}

/**
 * NDA before the assessment. Shown when cvp-get-quiz / cvp-get-test return
 * { nda_required: true }. The button opens the signing page (portal.cethos.com/nda/…),
 * where the applicant signs on the PDF; that page leads back to this assessment.
 * When it can't be opened, the applicant signs with the form here
 * (cvp-applicant-sign-nda), which re-loads the assessment.
 */
export function NdaGate({ token, kind, applicantName, applicantEmail, nda, onSigned }: NdaGateProps) {
  const [fullName, setFullName] = useState(applicantName ?? '')
  const [agreed, setAgreed] = useState(false)
  const [details, setDetails] = useState<SignerDetails>({})
  // Comes with the details when the page opens. Without it the page can't be signed.
  const [consentText, setConsentText] = useState('')
  const [templateId, setTemplateId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // The form on this page, for when the signing page can't be opened.
  const [formHere, setFormHere] = useState(false)

  const post = (body: Record<string, unknown>) =>
    fetch(`${SUPABASE_URL}/functions/v1/cvp-applicant-sign-nda`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ token, kind, ...body }),
    }).then((r) => r.json())

  const openSigningPage = async () => {
    setSubmitting(true)
    setError(null)
    try {
      const result = await post({ action: 'start' })
      if (result.success && result.data?.signUrl) { window.location.assign(result.data.signUrl); return }
    } catch { /* the form below works without the signing page */ }
    setSubmitting(false)
    setFormHere(true)
  }

  // The browser's Back button can bring this page back as it was left.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) window.location.reload() }
    window.addEventListener('pageshow', back)
    return () => window.removeEventListener('pageshow', back)
  }, [])

  useEffect(() => {
    if (!formHere) return
    let cancelled = false
    post({ action: 'open' })
      .then((result) => {
        if (cancelled) return
        if (!result.success) { setError(result.error ?? 'The agreement could not be loaded. Please reload this page.'); return }
        setDetails(result.data.details ?? {})
        setConsentText(result.data.consentText ?? '')
        setTemplateId(result.data.templateId ?? '')
      })
      .catch(() => { if (!cancelled) setError('Could not connect to the server. Please reload this page.') })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, kind, formHere])

  const canSign = agreed && !!consentText && fullName.trim().length >= 2 && !submitting

  const handleSign = async () => {
    setSubmitting(true)
    setError(null)
    try {
      const result = await post({ fullName: fullName.trim(), templateId, details })
      if (result.success) {
        onSigned()
      } else {
        setError(result.error ?? result.message ?? 'Could not record your acceptance. Please try again.')
        setSubmitting(false)
      }
    } catch {
      setError('Could not connect to the server. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center gap-2 mb-2">
          <ShieldCheck className="w-6 h-6 text-cyan-600" />
          <h1 className="text-xl font-bold text-slate-900">Confidentiality Agreement</h1>
        </div>
        <p className="text-sm text-slate-600 mb-5">
          Please read and sign this confidentiality agreement (NDA) before your assessment opens.
          You sign it once.
        </p>

        {!formHere ? (
          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
            <div>
              <p className="text-sm font-semibold text-slate-800">{nda?.title ?? 'Confidentiality and Non-Solicitation Agreement'}</p>
              {applicantEmail && (
                <p className="mt-1 text-sm text-slate-600">We email the signed PDF to {applicantEmail}.</p>
              )}
            </div>
            <button
              type="button"
              onClick={openSigningPage}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-md bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <PenLine className="w-4 h-4" />}
              Read and sign
            </button>
            <p className="text-xs text-slate-500">
              If the signing page does not open,{' '}
              <button type="button" onClick={() => setFormHere(true)} className="underline hover:text-slate-700">sign on this page</button>.
            </p>
          </div>
        ) : (<>
        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100">
            <span className="text-sm font-semibold text-slate-800">{nda?.title ?? 'Confidentiality and Non-Solicitation Agreement'}</span>
            {nda?.version_label && (
              <span className="text-xs text-slate-500">{nda.version_label}</span>
            )}
          </div>
          <div
            className="prose prose-sm max-w-none px-5 py-4 max-h-[46vh] overflow-y-auto text-slate-800"
            // Trusted, server-controlled NDA template HTML.
            dangerouslySetInnerHTML={{ __html: nda?.body_html ?? '<p>The agreement could not be loaded. Please reply to your invitation email for help.</p>' }}
          />
        </div>

        <div className="mt-6">
          <SignerDetailsFields value={details} onChange={setDetails} />
        </div>

        <div className="mt-6 space-y-3">
          <label className="block text-sm font-medium text-slate-700">
            Full legal name
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Type your full name to sign"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
            />
          </label>
          {applicantEmail && (
            <p className="text-xs text-slate-500">We email the signed PDF to <span className="font-medium text-slate-700">{applicantEmail}</span>.</p>
          )}

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
            />
            <span className="text-sm text-slate-700">
              {consentText || 'Loading…'}
            </span>
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSign}
            disabled={!canSign}
            className="inline-flex items-center gap-2 rounded-md bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            Agree &amp; continue to assessment
          </button>
        </div>
        </>)}
      </div>
    </Layout>
  )
}
