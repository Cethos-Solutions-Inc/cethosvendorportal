import { useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";

export type SignerDetails = Partial<Record<"business_name" | "role" | "phone" | "address" | "city" | "province_state" | "country", string>>;

const FIELDS: Array<{ key: keyof SignerDetails; label: string; autoComplete: string }> = [
  { key: "business_name", label: "Business name (if any)", autoComplete: "organization" },
  { key: "role", label: "Title or role (if any)", autoComplete: "organization-title" },
  { key: "phone", label: "Phone", autoComplete: "tel" },
  { key: "address", label: "Street address", autoComplete: "street-address" },
  { key: "city", label: "City", autoComplete: "address-level2" },
  { key: "province_state", label: "Province or state", autoComplete: "address-level1" },
  { key: "country", label: "Country", autoComplete: "country-name" },
];

const input =
  "w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-teal-500";

interface Props {
  email: string;
  name: string;
  details: SignerDetails;
  consentText: string;
  /** Resolves to an error message, or null when signed. */
  onSign: (fullName: string, details: SignerDetails) => Promise<string | null>;
}

/** Details from the profile (the vendor can correct them), full legal name, tick box, sign. */
export function AgreementSignForm({ email, name, details: known, consentText, onSign }: Props) {
  const [details, setDetails] = useState<SignerDetails>(known);
  const [fullName, setFullName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const sign = async () => {
    setSubmitting(true);
    setError("");
    const problem = await onSign(fullName.trim(), details);
    if (problem) setError(problem);
    setSubmitting(false);
  };

  return (
    <div className="bg-white border-2 border-teal-500 rounded-lg p-6 space-y-6">
      <div>
        <h3 className="text-base font-semibold text-gray-900">Your details</h3>
        <p className="text-sm text-gray-600 mt-1 mb-4">
          These go on the signed agreement. Correct anything that is wrong or missing. Your profile does not change.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <span className="block text-xs font-medium text-gray-700 mb-1">Email</span>
            <span className="text-sm text-gray-900 break-all">{email}</span>
          </div>
          {FIELDS.map((f) => (
            <div key={f.key} className={f.key === "address" ? "sm:col-span-2" : ""}>
              <label htmlFor={`sign-${f.key}`} className="block text-xs font-medium text-gray-700 mb-1">{f.label}</label>
              <input
                id={`sign-${f.key}`}
                type={f.key === "phone" ? "tel" : "text"}
                autoComplete={f.autoComplete}
                maxLength={200}
                value={details[f.key] ?? ""}
                onChange={(e) => setDetails((d) => ({ ...d, [f.key]: e.target.value }))}
                className={input}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-gray-100 space-y-4">
        <h3 className="text-base font-semibold text-gray-900">Sign</h3>
        <div>
          <label htmlFor="sign-name" className="block text-xs font-medium text-gray-700 mb-1">Type your full legal name *</label>
          <input
            id="sign-name"
            type="text"
            autoComplete="name"
            maxLength={200}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={name || "Full legal name"}
            className={input}
          />
          <p className="text-xs text-gray-500 mt-1">Typing your name is your signature.</p>
        </div>
        <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1" />
          <span>{consentText}</span>
        </label>
        {error && <div role="alert" className="p-2.5 bg-red-50 border border-red-200 rounded text-sm text-red-800">{error}</div>}
        <button
          type="button"
          onClick={sign}
          disabled={submitting || fullName.trim().length < 3 || !agreed}
          className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded disabled:opacity-50"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
          Agree &amp; sign
        </button>
        <p className="text-xs text-gray-500">
          We email the signed PDF to {email}. We also record the date, time, IP address and browser.
        </p>
      </div>
    </div>
  );
}
