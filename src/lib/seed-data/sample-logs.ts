import { SAMPLE_NOTE, sampleDates } from "./sample-time";
import type { WorkCalendar } from "@/lib/hours/projection";

type SampleLog = {
  tasks: string;
  achievements?: string;
  learnings?: string;
  challenges?: string;
  tools: string[];
};

/**
 * Realistic IT-intern logs for sample work days 5–14 (the last two weeks).
 * Day 10 is the sample absence, so it has no log. Days 0–4 are left unlogged on purpose,
 * so the missing-logs list has something to show.
 */
const LOGS: Record<number, SampleLog> = {
  5: {
    tasks:
      "Orientation with the IT team\nSet up my workstation and company accounts\nRead the help desk ticket guidelines",
    learnings: "How tickets are prioritized (P1 to P4) and who handles each level",
    tools: ["Windows 11", "Outlook", "Jira Service Management"],
  },
  6: {
    tasks: "Shadowed a senior tech on walk-in help desk requests\nReset passwords for 3 users in Active Directory",
    achievements: "Closed my first two tickets with supervision",
    learnings: "Password resets must be verified with the employee ID first",
    tools: ["Active Directory", "Jira Service Management"],
  },
  7: {
    tasks: "Half day: inventoried laptops in the storage room and updated the asset sheet",
    achievements: "Listed 42 laptops with serial numbers and condition",
    tools: ["Google Sheets"],
  },
  8: {
    tasks: "Imaged 5 laptops for new hires\nInstalled standard software and joined them to the domain",
    learnings: "Using a prepared image saves about 40 minutes per laptop",
    challenges: "One laptop failed to boot from USB; fixed by turning off Secure Boot in BIOS",
    tools: ["Clonezilla", "Windows 11", "Active Directory"],
  },
  9: {
    tasks: "Answered help desk tickets: printer issues, VPN access, Outlook sync\nUpdated the printer troubleshooting guide",
    achievements: "Resolved 6 tickets on my own",
    tools: ["Jira Service Management", "FortiClient VPN", "Outlook"],
  },
  11: {
    tasks: "Replaced a faulty network cable in the finance office\nTested ports with a cable tester and labeled them",
    learnings: "How to read the patch panel labels and trace a port to the switch",
    tools: ["Cable tester"],
  },
  12: {
    tasks: "Morning: help desk tickets\nAfternoon: helped set up the conference room projector and video call system",
    achievements: "Conference room was ready before the 3 PM client meeting",
    challenges: "HDMI adapter was not detected; swapped it for a USB-C dock that worked",
    tools: ["Jira Service Management", "Microsoft Teams"],
  },
  13: {
    tasks: "Forgot to clock in, entered time manually\nCleaned up duplicate rows in the asset sheet\nDrafted a checklist for new-hire laptop setup",
    achievements: "Checklist approved by my supervisor for team use",
    tools: ["Google Sheets", "Google Docs"],
  },
  14: {
    tasks: "Help desk tickets\nWeekly team meeting: presented the laptop inventory status",
    learnings: "Keep updates short and lead with the numbers",
    tools: ["Jira Service Management", "Google Slides"],
  },
};

export type SampleLogRow = SampleLog & { date: string };

/** Sample logs for `npm run db:seed:sample`. `tasks` starts with SAMPLE_NOTE so they can be removed safely. */
export function buildSampleLogs(today: string, calendar: WorkCalendar): SampleLogRow[] {
  const dates = sampleDates(today, calendar);
  return Object.entries(LOGS).map(([index, log]) => ({
    ...log,
    date: dates[Number(index)],
    tasks: `${SAMPLE_NOTE} ${log.tasks}`,
  }));
}
