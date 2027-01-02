import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2, ShieldCheck, AlertTriangle, Calendar, FileText, Download, ChevronRight, PenLine } from "lucide-react";
import { useVendorAuth } from "../../context/VendorAuthContext";
import { AgreementSignForm, type SignerDetails } from "./AgreementSignForm";
import { downloadSignedCopy } from "./signedCopy";

// Same-origin /sb/* (Netlify Function → Postgres). Mirrors the Phase 2/3
// bypass — keeps the NDA flow working from regions that block Supabase
// edge domains.
const SB_BASE = typeof window !== "undefined" && window.location.hostname !== "localhost"
  ? "/sb"
  : "/sb";

async function postSb<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${SB_BASE}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(body),
  });
  return (await res.json()) as T;
}

interface NDATemplate {
  id: string;
  version_label: string;
  jurisdiction: string;
  title: string;
  body_html: string;
  effective_from: string;
}

interface CurrentSignature {
  id: string;
  nda_template_id: string;
  signed_full_name: string;
  signed_at: string;
  template_version_label?: string | null;
}

interface NDAStatus {
  template: NDATemplate;
  current_signature: CurrentSignature | null;
  needs_signature: boolean;
  reason: string | null;
  consent_text: string;
}

interface AgreementStatusEntry {
  agreement_type: "nda" | "gvsa";
  template: NDATemplate | null;
  current_signature: CurrentSignature | null;
  needs_signature: boolean;
  reason: string | null;
  consent_text?: string;
}

interface SignResp { success?: boolean; signature_id?: string; sign_url?: string; error?: string }

const DOC_META = {
  nda: {
    h1: "Confidentiality Agreement",
    intro:
      "Cethos keeps a signed confidentiality and non-solicitation agreement on file for every vendor we work with — part of our ISO 17100 compliance.",
    route: "/nda",
  },
  gvsa: {
    h1: "General Vendor Service Agreement",
    intro:
      "The framework service agreement that governs every assignment Cethos sends you — engagement, fees, work product, and termination terms.",
    route: "/gvsa",
  },
} as const;

export function NDAPage() {
  return <AgreementPage agreementType="nda" />;
}

export function GVSAPage() {
  return <AgreementPage agreementType="gvsa" />;
}

function AgreementPage({ agreementType }: { agreementType: "nda" | "gvsa" }) {
  const meta = DOC_META[agreementType];
  const otherType = agreementType === "nda" ? "gvsa" : "nda";
  const { sessionToken, vendor } = useVendorAuth();
  const [otherPending, setOtherPending] = useState(false);
  const [status, setStatus] = useState<NDAStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [details, setDetails] = useState<SignerDetails>({});
  // The signing page comes back here with ?signed=1.
  const [params] = useSearchParams();
  const [signedHere, setSignedHere] = useState(false);
  const [opening, setOpening] = useState(false);
  // The form on this page, for when the signing page can't be opened.
  const [formHere, setFormHere] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const load = async () => {
    if (!sessionToken) { setLoading(false); return; }
    setLoading(true);
    setError("");
    try {
      const data = await postSb<{ agreements?: AgreementStatusEntry[]; signer_details?: SignerDetails; error?: string }>(
        "get-agreement-status",
        { session_token: sessionToken },
      );
      if (data?.error || !Array.isArray(data?.agreements)) {
        setError(data?.error || "Failed to load agreement status");
      } else {
        const mine = data.agreements!.find((a) => a.agreement_type === agreementType);
        const other = data.agreements!.find((a) => a.agreement_type === otherType);
        setOtherPending(!!other?.needs_signature);
        setDetails(data.signer_details ?? {});
        if (!mine?.template) {
          setError("This agreement isn't published yet. Please check back later.");
        } else {
          setStatus({
            template: mine.template,
            current_signature: mine.current_signature,
            needs_signature: mine.needs_signature,
            reason: mine.reason,
            consent_text: mine.consent_text ?? "",
          });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionToken, agreementType]);

  // The signed copy shows when the document was first opened.
  const openedTemplateId = formHere && status?.needs_signature ? status.template.id : null;
  useEffect(() => {
    if (!sessionToken || !openedTemplateId) return;
    void postSb("sign-nda", {
      session_token: sessionToken, action: "opened", agreement_type: agreementType, template_id: openedTemplateId,
    }).catch(() => {});
  }, [sessionToken, agreementType, openedTemplateId]);

  const handleSign = async (fullName: string, signerDetails: SignerDetails): Promise<string | null> => {
    if (!sessionToken || !status) return "Please sign in again.";
    try {
      const data = await postSb<SignResp>("sign-nda", {
        session_token: sessionToken,
        agreement_type: agreementType,
        template_id: status.template.id,
        signed_full_name: fullName,
        details: signerDetails,
        agreed: true,
      });
      if (!data.success) return data.error || "Your signature was not saved. Please try again.";
      setSignedHere(true);
      await load();
      return null;
    } catch {
      return "No connection to the server. Please try again.";
    }
  };

  // The confirmation is at the top; the sign button of the form is at the bottom.
  useEffect(() => { if (signedHere) window.scrollTo(0, 0); }, [signedHere]);

  const openSigningPage = async () => {
    if (!sessionToken) return;
    setOpening(true);
    setError("");
    try {
      const data = await postSb<SignResp>("sign-nda", { session_token: sessionToken, agreement_type: agreementType, action: "start" });
      if (data.success && data.sign_url) { window.location.assign(data.sign_url); return; }
      setError(data.error || "The signing page could not be opened. Please try again.");
    } catch {
      setError("No connection to the server. Please try again.");
    }
    setOpening(false);
  };

  // The browser's Back button can bring this page back as it was left.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) { setOpening(false); void load(); } };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionToken, agreementType]);

  const download = async () => {
    const sig = status?.current_signature;
    if (!sessionToken || !sig) return;
    setDownloading(true);
    setError("");
    try {
      await downloadSignedCopy(sessionToken, sig.id, `cethos-${agreementType}-signed-${sig.signed_at.slice(0, 10)}.pdf`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The PDF could not be downloaded.");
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

  if (error && !status) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <div>
            <div className="font-semibold">Couldn't load the agreement</div>
            <div>{error}</div>
          </div>
        </div>
      </div>
    );
  }

  if (!status) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  const sig = status.current_signature;
  const justSigned = signedHere || (params.get("signed") === "1" && !status.needs_signature && !!sig);
  const showSign = status.needs_signature && !justSigned;
  const showSignForm = showSign && formHere;
  const showSignedState = !status.needs_signature && sig;

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <div className="flex items-start gap-3 mb-6">
        <FileText className="w-7 h-7 text-teal-600 mt-1" />
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{meta.h1}</h1>
          <p className="text-sm text-gray-600 mt-0.5">{meta.intro}</p>
        </div>
      </div>

      {showSignedState && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex flex-wrap items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-green-700 mt-0.5 flex-shrink-0" />
          <div className="flex-1 min-w-[12rem]">
            <div className="text-sm font-semibold text-green-900">
              Signed, version {status.template.version_label.replace(/^v/i, "")}
            </div>
            <div className="text-xs text-green-800 flex flex-wrap items-center gap-x-3 mt-1">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {new Date(sig!.signed_at).toLocaleDateString(undefined, {
                  year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                })}
              </span>
              <span>·</span>
              <span>By: {sig!.signed_full_name}</span>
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

      {showSignedState && error && (
        <div role="alert" className="mb-6 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">{error}</div>
      )}

      {status.needs_signature && !justSigned && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-amber-900">
            <div className="font-semibold">Signature required</div>
            <div className="text-amber-800">{status.reason}</div>
          </div>
        </div>
      )}

      {showSign && !formHere && (
        <div className="bg-white border-2 border-teal-500 rounded-lg p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900">{status.template.title}</h2>
            <p className="text-sm text-gray-600 mt-1">
              Open the document, check your details, and sign. We email the signed PDF to {vendor?.email ?? "you"}.
            </p>
          </div>
          {error && <div role="alert" className="p-2.5 bg-red-50 border border-red-200 rounded text-sm text-red-800">{error}</div>}
          <button
            type="button"
            onClick={openSigningPage}
            disabled={opening}
            className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded disabled:opacity-50"
          >
            {opening ? <Loader2 className="w-4 h-4 animate-spin" /> : <PenLine className="w-4 h-4" />}
            Read and sign
          </button>
          <p className="text-xs text-gray-500">
            If the signing page does not open,{" "}
            <button type="button" onClick={() => { setError(""); setFormHere(true); }} className="underline hover:text-gray-700">sign on this page</button>.
          </p>
        </div>
      )}

      {justSigned && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-sm text-green-900 space-y-3">
          <div>
            <strong>Signed.</strong> We email you the signed PDF in a few minutes. You can also download it here.
          </div>
          {otherPending && (
            <Link
              to={DOC_META[otherType].route}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-teal-600 text-white rounded text-sm font-semibold hover:bg-teal-700"
            >
              Continue to the {DOC_META[otherType].h1}
              <ChevronRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      )}

      {/* The NDA body */}
      {(!showSign || formHere) && <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-semibold text-gray-900">{status.template.title}</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Version {status.template.version_label.replace(/^v/i, "")}
              {" · "}Effective {new Date(status.template.effective_from).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}
              {status.template.jurisdiction !== "global" && (<> · {status.template.jurisdiction}</>)}
            </p>
          </div>
        </div>
        <div
          className="nda-body text-gray-800"
          dangerouslySetInnerHTML={{ __html: status.template.body_html }}
        />
      </div>}

      {showSignForm && (
        <AgreementSignForm
          key={status.template.id}
          email={vendor?.email ?? ""}
          name={vendor?.full_name ?? ""}
          details={details}
          consentText={status.consent_text}
          onSign={handleSign}
        />
      )}
    </div>
  );
}
