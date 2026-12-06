const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

/**
 * Returns the URL only if it uses an allowed protocol (http/https).
 * Blocks javascript:, data:, vbscript: and other dangerous schemes
 * that can lead to XSS when placed in href/src attributes.
 */
export function safeHttpUrl(value, fallback = '#') {
  if (typeof value !== 'string' || !value) return fallback;
  try {
    const url = new URL(value, 'https://placeholder.invalid');
    return ALLOWED_PROTOCOLS.has(url.protocol) ? value : fallback;
  } catch {
    return fallback;
  }
}
