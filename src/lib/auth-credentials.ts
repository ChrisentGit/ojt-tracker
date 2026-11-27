import bcrypt from "bcryptjs";

export type CredentialConfig = {
  email: string | undefined;
  /** Base64-encoded bcrypt hash (from `npm run hash-password`), or a raw `$2…` hash. */
  passwordHash: string | undefined;
};

/**
 * Next.js expands `$VAR` references in .env files, which mangles raw bcrypt hashes
 * (`$2b$12$…`). So AUTH_PASSWORD_HASH is stored base64-encoded. A raw hash is still
 * accepted for hosts that inject env vars without .env expansion (e.g. Vercel).
 * Returns null if the value isn't a usable bcrypt hash.
 */
export function decodePasswordHash(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("$2")) return trimmed;

  const decoded = Buffer.from(trimmed, "base64").toString("utf8");
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(decoded) ? decoded : null;
}

/** Encodes a bcrypt hash for AUTH_PASSWORD_HASH (used by `npm run hash-password`). */
export function encodePasswordHash(hash: string): string {
  return Buffer.from(hash, "utf8").toString("base64");
}

/**
 * Checks a login attempt against the single user configured in env
 * (AUTH_EMAIL + AUTH_PASSWORD_HASH). Kept free of NextAuth so it can be unit-tested.
 */
export async function verifyCredentials(
  input: { email: string; password: string },
  config: CredentialConfig,
): Promise<boolean> {
  const hash = decodePasswordHash(config.passwordHash);
  if (!config.email || !hash) return false;

  const emailMatches = input.email.trim().toLowerCase() === config.email.trim().toLowerCase();
  // Always run the bcrypt compare so a wrong email takes as long as a wrong password.
  const passwordMatches = await bcrypt.compare(input.password, hash);

  return emailMatches && passwordMatches;
}
