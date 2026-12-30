interface DraftNoticeProps {
  /** True when answers from an earlier visit were put back into the form. */
  restored: boolean
  onClear: () => void
}

export function DraftNotice({ restored, onClear }: DraftNoticeProps) {
  const handleClear = () => {
    if (window.confirm('Clear all answers on this form?')) onClear()
  }
  return (
    <div className={`rounded-lg border p-4 text-sm ${restored ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-white border-gray-200 text-gray-600'}`}>
      {restored && (
        <p className="mb-1 font-medium" role="status">
          Your earlier answers are back. Please attach your files again, tick the consent boxes and check any licence or tax number.
        </p>
      )}
      <p>
        Your answers are kept on this device for 2 hours in case the page reloads. Files are not kept.
        If you share this device, clear your answers before you leave.{' '}
        <button type="button" onClick={handleClear} className="underline font-medium text-cethos-teal">
          Clear my answers
        </button>
      </p>
    </div>
  )
}
