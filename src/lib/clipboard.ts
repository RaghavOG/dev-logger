/**
 * Safely copy text to the system clipboard, returning true on success and false on failure
 * (e.g. insecure context or denied clipboard permissions) without throwing unhandled rejections.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      return false;
    }
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
