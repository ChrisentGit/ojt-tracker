// `npm run db:check`: verifies that Prisma can reach the database in DATABASE_URL.
import "dotenv/config";
import { db } from "../src/lib/db";

async function main() {
  const [row] = await db.$queryRaw<{ db: string; version: string }[]>`
    SELECT current_database() AS db, version() AS version`;
  console.log(`Connected to "${row.db}": ${row.version.split(",")[0]}`);
}

main()
  .catch((error: unknown) => {
    console.error("Database connection failed:");
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
