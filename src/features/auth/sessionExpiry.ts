/**
 * Reads the `exp` claim of a JWT access token, without verifying its signature.
 *
 * The value is only used to schedule the client-side logout; the API remains the
 * authority on token validity (it answers 401 for expired tokens).
 * @param token - Encoded JWT (`header.payload.signature`).
 * @returns Expiry instant in milliseconds since epoch, or `null` if the token has no readable `exp`.
 */
export function getTokenExpiryMs(token: string): number | null {
  const payload = token.split(".")[1];
  if (!payload) {
    return null;
  }
  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const claims = JSON.parse(atob(padded)) as { exp?: unknown };
    return typeof claims.exp === "number" ? claims.exp * 1000 : null;
  } catch {
    return null;
  }
}

/**
 * Tells whether a JWT access token has reached its `exp` claim.
 * @param token - Encoded JWT.
 * @param nowMs - Current instant in milliseconds since epoch.
 * @returns `true` only when the token has a readable `exp` that is not in the future.
 */
export function isTokenExpired(token: string, nowMs: number = Date.now()): boolean {
  const expiryMs = getTokenExpiryMs(token);
  return expiryMs !== null && expiryMs <= nowMs;
}
