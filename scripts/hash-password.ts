// `npm run hash-password -- "<password>"`: prints the value for AUTH_PASSWORD_HASH.
// The bcrypt hash is base64-encoded because Next.js would expand the `$` signs in a raw
// hash when reading .env (see src/lib/auth-credentials.ts).
import bcrypt from "bcryptjs";
import { encodePasswordHash } from "../src/lib/auth-credentials";

const password = process.argv[2];

if (!password) {
  console.error('Usage: npm run hash-password -- "<password>"');
  process.exit(1);
}

const encoded = encodePasswordHash(bcrypt.hashSync(password, 12));

console.log("Paste this line into .env:");
console.log(`AUTH_PASSWORD_HASH="${encoded}"`);
