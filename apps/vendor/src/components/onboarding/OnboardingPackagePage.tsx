/**
 * OnboardingPackagePage — /onboarding-package
 *
 * Clickwrap signing for the External Contractor Onboarding & Compliance
 * Package (the 7-document IQVIA package: Services Agreement, NDA, Data
 * Security, Conflict of Interest, Training, Code of Conduct, Qualifications,
 * plus the supersession clause). Distinct from the existing /onboarding
 * CV+NDA+GVSA activation checklist — this is the comprehensive package a
 * specific cohort of external contractors signs once, in place of the
 * separate global NDA/GVSA (which is staff-waived for them).
 *
 * Mirrors the NDA signing UX: type full legal name, tick the acknowledgement,
 * sign. The portal sign-in identifies the signer; the signed PDF is emailed.
 * The fully-rendered package HTML is captured server-side as the immutable
 * audit snapshot.
 */

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Loader2, ShieldCheck, AlertTriangle, Calendar, FileText, Download,
} from "lucide-react";
import { useVendorAuth } from "../../context/VendorAuthContext";
import { downloadSignedCopy } from "../nda/signedCopy";

const SB_BASE = "/sb";

async function postSb<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${SB_BASE}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(body),
  });
  return (await res.json()) as T;
}

interface PackageInfo {
  id: string;
  title: string;
  reference_code: string | null;
  contractor_name: string | null;
  language_pair_display: string | null;
  engagement_effective_date: string | null;
  body_html: string;
}

interface SignatureInfo {
  id: string;
  signed_full_name: string;
  signed_at: string;
}

interface GetResp {
  success?: boolean;
  has_package?: boolean;
  package?: PackageInfo;
  signed?: boolean;
  signature?: SignatureInfo | null;
  error?: string;
}

interface SignResp { success?: boolean; signature_id?: string; signed_at?: string; error?: string }

export function OnboardingPackagePage() {
  const { sessionToken } = useVendorAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hasPackage, setHasPackage] = useState(false);
  const [pkg, setPkg] = useState<PackageInfo | null>(null);
  const [signed, setSigned] = useState(false);
  const [signature, setSignature] = useState<SignatureInfo | null>(null);

  const [typedName, setTypedName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [justSigned, setJustSigned] = useState(false);

  const [signError, setSignError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const load = async () => {
    if (!sessionToken) { setLoading(false); return; }
    setLoading(true);
    setError("");
    try {
      const data = await postSb<GetResp>("get-onboarding-package", { session_token: sessionToken });
      if (data?.error) {
        setError(data.error);
      } else if (!data?.has_package) {
        setHasPackage(false);
      } else {
        setHasPackage(true);
        setPkg(data.package ?? null);
        setSigned(!!data.signed);
        setSignature(data.signature ?? null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionToken]);

  const handleSign = async () => {
    if (!sessionToken) return;
    if (typedName.trim().length < 3) { setSignError("Please type your full legal name."); return; }
    if (!agreed) { setSignError("Please tick the acknowledgement checkbox."); return; }

    setSubmitting(true);
    setSignError("");
    try {
      const data = await postSb<SignResp>("sign-onboarding-package", {
        session_token: sessionToken,
        signed_full_name: typedName.trim(),
      });
      if (!data.success) {
        setSignError(data.error || "Failed to sign");
        return;
      }
      setJustSigned(true);
      await load();
    } catch (e) {
      setSignError(e instanceof Error ? e.message : String(e));
    } finally {
      setSubmitting(false);
    }
  };

  const download = async () => {
    if (!sessionToken || !pkg || !signature) return;
    setDownloading(true);
    setSignError("");
    try {
      await downloadSignedCopy(sessionToken, signature.id, `cethos-onboarding-${pkg.reference_code ?? "package"}-${signature.signed_at.slice(0, 10)}.pdf`);
    } catch (e) {
      setSignError(e instanceof Error ? e.message : "The PDF could not be downloaded.");
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <div>
            <div className="font-semibold">Couldn't load your onboarding package</div>
            <div>{error}</div>
          </div>
        </div>
      </div>
    );
  }

  if (!hasPackage || !pkg) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="p-5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-600 flex items-start gap-3">
          <FileText className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
          <div>
            <div className="font-semibold text-gray-800">No onboarding package assigned</div>
            <div className="mt-0.5">
              There's no onboarding &amp; compliance package on your profile. If you were expecting one, contact your
              Cethos coordinator or email <a className="text-teal-700 underline" href="mailto:vm@cethos.com">vm@cethos.com</a>.
            </div>
            <Link to="/" className="inline-block mt-3 text-teal-700 underline">Back to portal</Link>
          </div>
        </div>
      </div>
    );
  }

  const showSignForm = !signed && !justSigned;
  const showSignedState = signed || justSigned;

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <div className="flex items-start gap-3 mb-6">
        <FileText className="w-7 h-7 text-teal-600 mt-1" />
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Onboarding &amp; Compliance Package</h1>
          <p className="text-sm text-gray-600 mt-0.5">
            Your contractor onboarding package — a single agreement covering services, confidentiality, data security,
            and professional conduct. Please review all documents and sign once at the foot of the page.
          </p>
        </div>
      </div>

      {showSignedState && signature && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-green-700 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <div className="text-sm font-semibold text-green-900">Signed — your onboarding package is on file</div>
            <div className="text-xs text-green-800 flex items-center gap-3 mt-1">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {new Date(signature.signed_at).toLocaleDateString(undefined, {
                  year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                })}
              </span>
              <span>·</span>
              <span>By: {signature.signed_full_name}</span>
            </div>
          </div>
          <button
            onClick={download}
            disabled={downloading}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-green-800 bg-white border border-green-300 rounded hover:bg-green-100 disabled:opacity-60"
          >
            {downloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            {downloading ? "Preparing PDF…" : "Download signed copy (PDF)"}
          </button>
        </div>
      )}

      {showSignedState && signError && (
        <div role="alert" className="mb-6 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">{signError}</div>
      )}

      {showSignForm && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-amber-900">
            <div className="font-semibold">Signature required</div>
            <div className="text-amber-800">
              Please review the package below and sign to complete your onboarding with Cethos.
            </div>
          </div>
        </div>
      )}

      {/* Package body */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-semibold text-gray-900">{pkg.title}</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {pkg.reference_code ? <>Reference {pkg.reference_code}</> : null}
              {pkg.language_pair_display ? <> · {pkg.language_pair_display}</> : null}
            </p>
          </div>
        </div>
        <div className="nda-body text-gray-800" dangerouslySetInnerHTML={{ __html: pkg.body_html }} />
      </div>

      {showSignForm && (
        <div className="bg-white border-2 border-teal-500 rounded-lg p-6 space-y-5">
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-gray-900">Sign electronically</h3>
            <p className="text-xs text-gray-600">
              By typing your full legal name below and clicking <strong>Agree &amp; sign</strong>, you electronically
              execute all seven documents in the package above, including the supersession of your prior agreements
              (clause 11). We record your name, timestamp, and IP address as proof of signing.
            </p>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Type your full legal name *</label>
              <input
                type="text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder="e.g. Jane Marie Translator"
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I have read, understood, and agree to be bound by all seven documents in this onboarding package, and I
                agree that this package supersedes and replaces my prior agreements with Cethos as set out in clause 11.
              </span>
            </label>
            {signError && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded text-sm text-red-800">{signError}</div>
            )}
            <button
              onClick={handleSign}
              disabled={submitting || typedName.trim().length < 3 || !agreed}
              className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <ShieldCheck className="w-4 h-4" />
              Agree &amp; sign
            </button>
          </div>
        </div>
      )}

      {justSigned && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-sm text-green-900">
          <strong>Signed.</strong> We email you the signed PDF in a few minutes. You can also download it here.
        </div>
      )}
    </div>
  );
}
