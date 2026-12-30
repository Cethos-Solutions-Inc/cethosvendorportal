import { useEffect, useRef, useState } from 'react'
import type { DefaultValues, FieldValues, UseFormReturn } from 'react-hook-form'
import { loadDraft, onDraftsCleared, saveDraft } from '../lib/applicationDraft'

const SAVE_DELAY_MS = 400

/** Answers as text, ignoring empty values that fields add when they mount. */
function snapshot(values: unknown): string {
  return JSON.stringify(values, (_key, v: unknown) =>
    v === '' || v === null || v === false ? undefined : v)
}

/**
 * Restores a form's draft on load and saves it while the applicant types.
 * `overrides` win over the draft (for example a role chosen in the link).
 * Returns whether a draft was restored.
 */
export function useFormDraft<T extends FieldValues>(
  formId: string,
  form: UseFormReturn<T>,
  overrides?: Partial<T>,
): boolean {
  const { watch, reset, getValues, formState } = form
  const [draft] = useState(() => loadDraft(formId))
  // First-render values only: a later re-render must not restore again.
  const initial = useRef({ defaults: formState.defaultValues, overrides })

  useEffect(() => {
    if (!draft) return
    const { defaults, overrides: fixed } = initial.current
    reset({ ...defaults, ...draft, ...fixed } as DefaultValues<T>, { keepDefaultValues: true })
  }, [draft, reset])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let pending = false
    // List fields report a change after every reset, so compare the answers:
    // otherwise clearing would save again, and each reload would restart the
    // expiry time.
    let saved = snapshot(getValues())
    const stop = () => { clearTimeout(timer); pending = false }
    const flush = () => {
      if (!pending) return
      stop()
      const current = snapshot(getValues())
      if (current === saved) return
      saved = current
      saveDraft(formId, getValues())
    }
    const subscription = watch((_values, { name }) => {
      if (!name) return // reset(), not an edit
      clearTimeout(timer)
      pending = true
      timer = setTimeout(flush, SAVE_DELAY_MS)
    })
    // Last chance before the phone puts the page away.
    const onHide = () => { if (document.visibilityState === 'hidden') flush() }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', flush)
    const unregister = onDraftsCleared(() => { stop(); saved = snapshot(getValues()) })
    return () => {
      flush()
      subscription.unsubscribe()
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', flush)
      unregister()
    }
  }, [formId, watch, getValues])

  return draft !== null
}
