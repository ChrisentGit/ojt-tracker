// `npm run hash-password -- "<password>"`: prints a bcrypt hash for AUTH_PASSWORD_HASH.
import bcrypt from "bcryptjs";

const password = process.argv[2];

if (!password) {
  console.error('Usage: npm run hash-password -- "<password>"');
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 12);

console.log(hash);
console.log("");
console.log("Paste this line into .env. Next.js expands $ in .env values, so each $ is escaped:");
console.log(`AUTH_PASSWORD_HASH="${hash.replaceAll("$", "\\$")}"`);
