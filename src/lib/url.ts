/**
 * Validate that a URL uses an explicit http: or https: scheme.
 * Blocks javascript:, data:, vbscript:, and relative/malformed URLs.
 */
export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Return the URL if it is a safe http/https URL, otherwise null.
 */
export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return isSafeHttpUrl(trimmed) ? trimmed : null;
}
