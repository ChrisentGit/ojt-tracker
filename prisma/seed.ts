// `npm run db:seed`: safe to run more than once.
// Holidays are upserted by date. Templates and requirements are only created if
// missing, so edits you make in the app are never overwritten.
import "dotenv/config";
import { db } from "../src/lib/db";
import { parseDateOnly } from "../src/lib/dates";
import { HOLIDAYS_2027 } from "../src/lib/seed-data/holidays";
import { DEFAULT_REQUIREMENTS } from "../src/lib/seed-data/requirements";
import { REPORT_TEMPLATES } from "../src/lib/seed-data/templates";

async function main() {
  for (const holiday of HOLIDAYS_2027) {
    const date = parseDateOnly(holiday.date);
    await db.holiday.upsert({
      where: { date },
      create: { date, name: holiday.name },
      update: { name: holiday.name },
    });
  }
  console.log(`Holidays: ${HOLIDAYS_2027.length} (2027)`);

  for (const template of REPORT_TEMPLATES) {
    await db.reportTemplate.upsert({
      where: { id: template.id },
      create: { id: template.id, name: template.name, sections: [...template.sections] },
      update: {},
    });
  }
  console.log(`Report templates: ${REPORT_TEMPLATES.length}`);

  for (const [index, requirement] of DEFAULT_REQUIREMENTS.entries()) {
    await db.requirement.upsert({
      where: { id: requirement.id },
      create: { id: requirement.id, name: requirement.name, sortOrder: index },
      update: {},
    });
  }
  console.log(`Requirements: ${DEFAULT_REQUIREMENTS.length}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
