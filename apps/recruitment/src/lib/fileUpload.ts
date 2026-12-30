import { supabase } from './supabase'

const BUCKET = 'cvp-applicant-cvs'

export const FILE_UNREADABLE_ERROR =
  'This file could not be read. Save the PDF on your device (not only in Google Drive, OneDrive or an email), then choose it again.'

/**
 * Copies a chosen file into memory. A File from a file input only points at the
 * file on the device: if it is moved, changed, synced or its permission ends
 * before "Submit", the browser refuses to send it (ERR_UPLOAD_FILE_CHANGED) and
 * nothing reaches the server. Returns null if the file can't be read.
 */
export function readIntoMemory(file: File): Promise<File | null> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onerror = () => resolve(null)
    reader.onload = () => {
      const data = reader.result as ArrayBuffer
      resolve(data.byteLength > 0 ? new File([data], file.name, { type: file.type }) : null)
    }
    try {
      reader.readAsArrayBuffer(file)
    } catch {
      resolve(null)
    }
  })
}

const RETRY_DELAYS_MS = [1000, 3000]

/**
 * Uploads to the applicant bucket. Tries again when the request never got an
 * answer (dropped connection). A refusal from the server is not retried.
 * Returns an error message, or null when the file is stored.
 */
export async function uploadApplicantFile(path: string, file: File): Promise<string | null> {
  for (let attempt = 0; ; attempt++) {
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { cacheControl: '3600', upsert: false })
    if (!error) return null
    // The path holds a new UUID, so "already exists" on a retry means the
    // earlier attempt arrived and only its answer was lost.
    if (attempt > 0 && /already exists/i.test(error.message)) return null
    const { status } = error as { status?: number }
    const answered = status !== undefined
    if (answered || attempt >= RETRY_DELAYS_MS.length) return error.message
    await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]))
  }
}
