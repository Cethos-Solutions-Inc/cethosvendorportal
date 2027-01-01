/** Downloads the signed PDF of one of the vendor's own agreements. Throws with a message to show. */
export async function downloadSignedCopy(sessionToken: string, signatureId: string, fileName: string): Promise<void> {
  const res = await fetch("/sb/signed-copy", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
    body: JSON.stringify({ action: "download", format: "file", signature_id: signatureId }),
  });
  if (!res.ok || !(res.headers.get("content-type") ?? "").includes("application/pdf")) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error?.includes(" ") ? body.error : "The PDF could not be downloaded. Please try again in a few minutes.");
  }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
