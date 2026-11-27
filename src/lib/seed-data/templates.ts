/** Report templates seeded on first run (PLAN.md §4). Stable ids keep the seed idempotent. */
export const DEFAULT_TEMPLATE_ID = "tpl-default-narrative";

export const REPORT_TEMPLATES = [
  {
    id: DEFAULT_TEMPLATE_ID,
    name: "Default narrative",
    sections: [
      "Introduction",
      "Tasks and Activities",
      "Accomplishments",
      "Learnings",
      "Challenges and Solutions",
      "Plans for Next Week",
    ],
  },
  {
    id: "tpl-day-by-day",
    name: "Day-by-day",
    sections: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Weekly Reflection"],
  },
  {
    id: "tpl-brief",
    name: "Brief",
    sections: ["Summary", "Highlights"],
  },
] as const;
