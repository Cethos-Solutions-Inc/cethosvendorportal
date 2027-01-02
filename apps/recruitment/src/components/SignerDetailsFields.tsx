export type SignerDetails = Partial<Record<'business_name' | 'role' | 'phone' | 'address' | 'city' | 'province_state' | 'country', string>>

const FIELDS: Array<{ key: keyof SignerDetails; label: string; autoComplete: string }> = [
  { key: 'business_name', label: 'Business name (if any)', autoComplete: 'organization' },
  { key: 'role', label: 'Title or role (if any)', autoComplete: 'organization-title' },
  { key: 'phone', label: 'Phone', autoComplete: 'tel' },
  { key: 'address', label: 'Street address', autoComplete: 'street-address' },
  { key: 'city', label: 'City', autoComplete: 'address-level2' },
  { key: 'province_state', label: 'Province or state', autoComplete: 'address-level1' },
  { key: 'country', label: 'Country', autoComplete: 'country-name' },
]

interface Props {
  value: SignerDetails
  onChange: (next: SignerDetails) => void
}

/** What we know about the signer, on the signed agreement. The signer can correct it. */
export function SignerDetailsFields({ value, onChange }: Props) {
  return (
    <div>
      <h2 className="text-base font-semibold text-slate-900">Your details</h2>
      <p className="text-sm text-slate-600 mt-1 mb-4">These go on the signed agreement. Correct anything that is wrong or missing.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {FIELDS.map((f) => (
          <label key={f.key} className={`block text-sm font-medium text-slate-700 ${f.key === 'address' ? 'sm:col-span-2' : ''}`}>
            {f.label}
            <input
              type={f.key === 'phone' ? 'tel' : 'text'}
              autoComplete={f.autoComplete}
              maxLength={200}
              value={value[f.key] ?? ''}
              onChange={(e) => onChange({ ...value, [f.key]: e.target.value })}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
            />
          </label>
        ))}
      </div>
    </div>
  )
}
