/**
 * Admin authentication primitives (AGENTS.md):
 * - passwords are compared as SHA-256 digests, timing-safely;
 * - session tokens are 32 random bytes, stored only as their SHA-256 hash;
 * - sessions expire after 30 days.
 */

const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days

/** SHA-256 of a string as lowercase hex. */
export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Compare the submitted and stored password by hashing both to SHA-256 and
 * combining every byte with XOR before a single final check. The comparison
 * runs over two fixed 32-byte-equivalent strings, so its duration does not
 * depend on where the passwords differ (timing-safe comparison).
 */
export async function passwordMatches(
  submitted: string,
  stored: string,
): Promise<boolean> {
  const [submittedHash, storedHash] = await Promise.all([
    sha256Hex(submitted),
    sha256Hex(stored),
  ]);

  let difference = 0;
  for (let i = 0; i < submittedHash.length; i += 1) {
    difference |= submittedHash.charCodeAt(i) ^ storedHash.charCodeAt(i);
  }
  return difference === 0;
}

/** A fresh 32-byte session token as hex — given to the client in a cookie. */
export function createSessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/** Unix seconds at which a session created "now" expires (30 days). */
export function sessionExpiry(): number {
  return Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
}
