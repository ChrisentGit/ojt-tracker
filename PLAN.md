# OJT Tracker (Personal) — Project Plan

> **For Claude Code:** This is the master plan. Build **one sprint at a time**, in order. Before writing code for a sprint, read this file and `CLAUDE.md`, propose a short implementation plan, and wait for approval. Do not start the next sprint until the current sprint's acceptance criteria pass.

---

## 1. Overview

A **personal, single-user** web app (installable on my phone as a PWA) for my own On-the-Job Training next semester. It helps me:

1. **Track my hours:** clock in/out at work, see rendered vs. required hours, and get a projected finish date.
2. **Log my days:** quickly write what I did, finished, and learned each day.
3. **Write my weekly reports:** generate a written narrative report from that week's logs with AI, edit it, and keep it.
4. **Stay on top of deadlines:** always see which logs are missing, which weekly reports are due or overdue, and which DTR sheets still need my supervisor's signature.

There are no other users. No supervisor/coordinator accounts and no approval workflow. My supervisor still signs the printed DTR, and the app only tracks *whether* each sheet has been signed.

**Must be usable by OJT day 1:** Sprints 0–5. Everything after that can be built during the first weeks of OJT.

---

## 2. Features

### MVP (Sprints 0–5)
- Single-user login (so the deployed app is private)
- First-run setup: OJT start date, required hours, company, schedule
- Clock in / clock out with break minutes; manual entry for forgotten days
- Weekly DTR view
- Progress dashboard: rendered and remaining hours, % complete, projected finish date
- Daily log: tasks, achievements, learnings, challenges, tools
- OJT context: company, department, role, assignment, tools (background for the AI)
- AI weekly report generator: draft → edit → save, with version history. Works for free via **copy-paste mode** (the app builds the prompt, I paste it into any free AI chat and paste the answer back); a one-tap API provider can be added later

### After MVP (Sprints 6–8)
- **Report tracker + reminders:** each week's report status and due date, overdue warnings, missing-log warnings, unsigned DTR warnings, optional email reminder
- Exports: monthly DTR PDF, weekly report PDF/DOCX, full end-of-OJT narrative compilation
- Requirements checklist (MOA, endorsement letter, waiver, medical certificate, evaluation, certificate of completion…) with optional links to the files (Google Drive etc.)
- PWA install, mobile polish, deploy

---

## 3. Business Rules (source of truth)

These rules belong in `src/lib/hours/` and `src/lib/reports/` as **pure, unit-tested functions**.

### Time
1. **Settings** (one row): `requiredHours` (default 486), `ojtStartDate`, `expectedEndDate?`, `workDays` (default Mon–Fri), `defaultDailyMinutes` (default 480), `maxDailyMinutes` (default 480), `countOvertime` (default false).
2. **Times** are stored in UTC and displayed in `Asia/Manila`. An entry's `date` is its Manila calendar date.
3. **Durations** are stored as **integer minutes**, never floats. Format them as `Xh Ym` only for display.
4. `minutes = (timeOut − timeIn) − breakMinutes`, clamped at a minimum of 0.
5. Only **one open entry** at a time. Clocking in while one is open is blocked.
6. If an entry is still open when the next Manila day starts, mark it `NEEDS_FIX`. I set the time-out manually, and it doesn't count until fixed.
7. Overlapping entries on the same day are not allowed.
8. **Credited minutes per day** are capped at `maxDailyMinutes` unless `countOvertime` is true. Any extra time is stored and shown, but not counted.
9. **Rendered hours** = sum of credited minutes from `CLOSED` entries.
10. **Projected finish date** = remaining minutes ÷ average credited minutes per work day over the last 10 work days. Count forward over work days, skipping dates in the `Holiday` table. If there is no history yet, use `defaultDailyMinutes`.

### Logs & reports
11. At most **one daily log per date**. Days with time entries but no log are listed as **missing**.
12. **Report week** = Monday–Sunday (Manila), identified by `weekStart` (the Monday's date). Week 1 is the week containing `ojtStartDate`.
13. **Report due date** = `weekStart + reportDueOffsetDays` (setting; default 7 → due the following Monday).
14. **Report statuses:** `NOT_STARTED → DRAFT → FINAL → SUBMITTED` (SUBMITTED = I handed it to my coordinator outside the app; store `submittedAt`).
15. A report is **overdue** if today > due date and status ≠ `SUBMITTED`. It's **due soon** if the due date is within 2 days.
16. A weekly report can be generated once its week has **at least 1 daily log**. If a work day with time entries has no log, warn before generating.
17. **The AI only writes from what I provided** (daily logs + OJT context + extra notes). It must never invent tasks, tools, people, numbers, or results.
18. AI output is always a draft. Regenerating keeps earlier versions, and I can restore any version.
19. Max `AI_DAILY_LIMIT` **API** generations per day (default 10) to control cost. Copy-paste mode is free, so pasted results don't count toward the limit.

### DTR signatures
20. A DTR **period** is monthly by default (setting: `dtrPeriod` = `MONTHLY` | `SEMI_MONTHLY`). For each period I can mark "printed" and "signed by supervisor". Past periods that aren't signed show on the dashboard as reminders.

---

## 4. AI Weekly Report Generator

### Inputs
1. **OJT context** (saved once, editable anytime): company overview, department/team, role/position, current assignment/projects, tools & technologies, extra notes ("I'm on the IT support desk, not development").
2. **That week's daily logs:** date, credited hours, tasks, achievements, learnings, challenges, tools.
3. **Per-report options:** extra notes for this week, tone (`formal` / `semi-formal`), length (`short` ~250 / `standard` ~500 / `detailed` ~800 words), language (English / Filipino / Taglish), template.

### Output (structured)
Request **JSON** from the model and validate it with Zod:
```ts
{
  title: string,                 // "Weekly Narrative Report — Week 3 (Feb 9–13, 2027)"
  summary: string,
  sections: { heading: string, body: string }[],   // follows the template
  highlights: string[],
  learnings: string[],
  challenges: { issue: string, resolution?: string }[],
  plansNextWeek?: string         // only if I mentioned plans
}
```
Convert to a Tiptap document for editing. Store both the raw JSON (in the version) and the edited content.

### Templates
`ReportTemplate` rows (editable in Settings), seeded with:
- **Default narrative:** Introduction → Tasks and Activities → Accomplishments → Learnings → Challenges and Solutions → Plans for Next Week
- **Day-by-day:** a paragraph per day + weekly reflection
- **Brief:** summary + bullet highlights

If my school gives a required format, I'll add it as a template and set it as the default.

### Prompt (in `src/lib/ai/prompts/weekly-report.ts`)
- **System:** "You write OJT weekly narrative reports for a Filipino IT student. Write in first person, past tense, in the requested tone, length, and language. Use ONLY facts from the provided context and logs. Never invent tasks, tools, names, numbers, or outcomes. If a section has no supporting facts, return an empty string for it. Return only valid JSON matching the schema."
- **User:** labeled blocks: `<context>`, `<template_sections>`, `<options>`, `<logs>` (one block per day), `<notes>`.

### Modes
1. **Copy-paste (default, free, built in Sprint 5).** No API key needed.
   1. The app builds one prompt: the system instructions + the labeled blocks above, combined into a single text, because chat apps have no separate system field.
   2. I tap **Copy prompt** and paste it into any free AI chat (claude.ai, ChatGPT, Gemini…).
   3. I paste the answer into a **Paste result** box.
   4. The server pulls the JSON out of it (strips ```` ```json ```` fences and text around the JSON), validates it with the same Zod schema, and saves it as a draft version with `source = "AI_PASTE"`.
   5. If it doesn't validate, show what's wrong and let me paste again. There's no automatic retry.
2. **API provider (later, optional).** A one-tap **Generate** button that calls a provider from the server. Candidates: Gemini API free tier (if it's still available), or the Anthropic API (paid credits). The button only shows when a provider is configured in env. Copy-paste mode always stays available as the fallback.

### Implementation
- All AI code is in `src/lib/ai/`. The prompt builder, JSON extraction (`parse.ts`) and Zod schema are shared by both modes, so a pasted result and an API result go through the same validation.
- One interface for API providers: `generateWeeklyReport(input): Promise<ReportJson>`, with the provider picked by `AI_PROVIDER` and the model by `AI_MODEL`. Sprint 5 defines the interface with no real provider; one gets added when I decide which.
- API calls happen only in a server action. API keys stay on the server.
- Handle explicitly: invalid or unparseable pasted JSON (show the error and let me paste again), empty week. Once an API provider exists, also: invalid JSON (retry once, then error), timeout, daily limit reached.
- Tests: log compiler, prompt builder, JSON extraction from messy pasted text (fences, extra prose, invalid JSON), schema validation. Any provider tests use a mock.

---

## 5. Tech Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 15 (App Router), TypeScript (strict) |
| Database | PostgreSQL (local in dev, Neon in production) |
| ORM | Prisma |
| Auth | NextAuth.js v5 Credentials, **single user**: email + bcrypt hash from env, no user table |
| UI | Tailwind CSS + shadcn/ui, lucide-react |
| Forms/validation | React Hook Form + Zod |
| Dates | date-fns + date-fns-tz |
| Mutations | Server Actions (session check + Zod in every action) |
| AI | Copy-paste mode (no SDK, free) by default; optional API provider behind an interface later (Gemini free tier or `@anthropic-ai/sdk`) |
| Editor | Tiptap |
| Exports | @react-pdf/renderer (PDF), `docx` (Word) |
| Reminders (optional) | Vercel Cron + Resend (weekly email) |
| Testing | Vitest |
| Deployment | Vercel + Neon |

Use whatever versions `npm` installs today, and check each library's current docs during setup.

---

## 6. Data Model (Prisma draft)

```prisma
enum EntrySource  { CLOCK MANUAL }
enum EntryStatus  { OPEN CLOSED NEEDS_FIX }
enum ReportStatus { DRAFT FINAL SUBMITTED }   // NOT_STARTED = no row yet
enum DtrPeriodType { MONTHLY SEMI_MONTHLY }

model Settings {
  id                  Int      @id @default(1)    // single row
  requiredHours       Int      @default(486)
  ojtStartDate        DateTime @db.Date
  expectedEndDate     DateTime? @db.Date
  workDays            Int[]    @default([1,2,3,4,5])  // 1=Mon … 7=Sun
  defaultDailyMinutes Int      @default(480)
  maxDailyMinutes     Int      @default(480)
  countOvertime       Boolean  @default(false)
  reportDueOffsetDays Int      @default(7)
  dtrPeriod           DtrPeriodType @default(MONTHLY)
  // OJT context for the AI
  companyName         String?
  companyOverview     String?
  department          String?
  roleTitle           String?
  supervisorName      String?
  assignment          String?
  toolsUsed           String[]
  extraContext        String?
  defaultTemplateId   String?
  updatedAt           DateTime @updatedAt
}

model TimeEntry {
  id           String      @id @default(cuid())
  date         DateTime    @db.Date
  timeIn       DateTime
  timeOut      DateTime?
  breakMinutes Int         @default(0)
  minutes      Int?
  source       EntrySource @default(CLOCK)
  status       EntryStatus @default(OPEN)
  note         String?
  createdAt    DateTime    @default(now())
  updatedAt    DateTime    @updatedAt
  @@index([date])
}

model DailyLog {
  id           String   @id @default(cuid())
  date         DateTime @unique @db.Date
  tasks        String
  achievements String?
  learnings    String?
  challenges   String?
  tools        String[]
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}

model ReportTemplate {
  id       String   @id @default(cuid())
  name     String
  sections String[]
  reports  WeeklyReport[]
}

model WeeklyReport {
  id          String         @id @default(cuid())
  weekStart   DateTime       @unique @db.Date
  weekNumber  Int
  templateId  String
  template    ReportTemplate @relation(fields: [templateId], references: [id])
  title       String
  content     Json                         // Tiptap JSON
  status      ReportStatus   @default(DRAFT)
  submittedAt DateTime?
  versions    WeeklyReportVersion[]
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt
}

model WeeklyReportVersion {
  id        String       @id @default(cuid())
  reportId  String
  report    WeeklyReport @relation(fields: [reportId], references: [id], onDelete: Cascade)
  source    String       // "AI" | "AI_PASTE" | "MANUAL_SAVE"
  aiOutput  Json?
  content   Json
  options   Json?
  model     String?
  createdAt DateTime     @default(now())
}

model DtrPeriod {
  id         String    @id @default(cuid())
  start      DateTime  @db.Date
  end        DateTime  @db.Date
  printedAt  DateTime?
  signedAt   DateTime?
  @@unique([start, end])
}

model Requirement {
  id        String    @id @default(cuid())
  name      String
  notes     String?
  dueDate   DateTime? @db.Date
  doneAt    DateTime?
  fileUrl   String?
  sortOrder Int       @default(0)
}

model Holiday {
  id   String   @id @default(cuid())
  date DateTime @unique @db.Date
  name String
}

model AiUsage {
  id           String   @id @default(cuid())
  feature      String
  inputTokens  Int?
  outputTokens Int?
  createdAt    DateTime @default(now())
  @@index([createdAt])
}
```

---

## 7. Pages

```
/login
/setup              → first-run wizard (dates, hours, schedule, company/context); redirect here until Settings exists
/                   → dashboard: clock button + live timer, hours ring, projected finish,
                      "Needs attention" panel (missing logs, reports due/overdue, unsigned DTR, NEEDS_FIX entries)
/time               → weekly DTR, manual entry, fix NEEDS_FIX entries
/time/dtr           → DTR sheets per period: download, mark printed / signed
/time/days-off      → holidays & days off (Holiday table): holidays, suspensions, leave; not work days
/logs               → calendar + daily log form, missing-days list
/reports            → list of all OJT weeks: week #, dates, log count, status, due date, overdue badge
/reports/[week]     → log preview → options → Generate → editor → Save / Mark final / Mark submitted; version history
/exports            → DTR PDF per period (+ mark printed/signed), report PDF/DOCX, full compilation
/checklist          → requirements checklist
/settings           → OJT settings, context, links to days off, checklist and exports
```

`middleware.ts` protects everything except `/login`. Every server action also checks the session.

---

## 8. Folder Structure

```
src/
  app/
    login/ setup/ time/ logs/ reports/ exports/ checklist/ settings/
    page.tsx                       # dashboard
    api/auth/[...nextauth]/route.ts
    api/cron/reminder/route.ts     # optional weekly email
  components/
    ui/                            # shadcn
    dashboard/ time/ logs/ reports/ shared/
  lib/
    auth.ts  db.ts  dates.ts
    hours/      compute.ts projection.ts *.test.ts
    reports/    weeks.ts status.ts attention.ts *.test.ts
    ai/         provider.ts weekly-report.ts prompts/ schema.ts parse.ts *.test.ts
    exports/    dtr-pdf.tsx report-docx.ts
    validations/
  server/
    actions/  queries/
prisma/
  schema.prisma  seed.ts
```

---

## 9. Sprints

Each sprint ends with: a working app, passing `npm run lint`, `npm run typecheck`, and `npm test`, plus one git commit.

### Sprint 0 — Project setup
- Next.js 15 (TS, Tailwind, App Router, `src/`, ESLint); shadcn/ui; Prisma; Zod; RHF; date-fns(-tz); Vitest
- Scripts: `dev`, `build`, `lint`, `typecheck`, `test`, `db:migrate`, `db:seed`, `db:studio`, `hash-password`
- `.env.example`
- **Done when:** the app runs, a sample test passes, and Prisma connects to local Postgres.

### Sprint 1 — Schema, login, setup wizard
- Full schema from §6 + migration
- Single-user NextAuth Credentials (`AUTH_EMAIL`, `AUTH_PASSWORD_HASH`); `npm run hash-password` script to generate the hash
- Middleware protection
- `/setup` wizard → creates `Settings`
- Seed: PH holidays for the OJT year, 3 report templates, default requirement checklist
- **Done when:** I can log in, the setup wizard saves my settings, and unauthenticated access redirects to `/login`.

### Sprint 2 — Time tracking
- Dashboard clock-in/out button with live timer; break minutes on clock-out
- `/time`: weekly DTR, manual entry, edit/delete, fix `NEEDS_FIX`
- Rules 2–7 enforced on the server
- **Done when:** double clock-in is blocked, overlaps are rejected, and an entry left open overnight becomes `NEEDS_FIX`.

### Sprint 3 — Hours engine + dashboard
- `lib/hours/` pure functions + tests: break deduction, daily cap, overtime, overnight entry, projection skipping weekends/holidays, no-history fallback
- Dashboard: hours ring, rendered/remaining, % done, projected finish, this week's total
- Seed option: 3 weeks of sample time entries (dev only)
- **Done when:** the tests pass and the dashboard matches hand calculations for the seed data.

### Sprint 4 — Daily logs + OJT context
- `/logs`: calendar with logged days marked; form with tasks, achievements, learnings, challenges, tools (tag input with suggestions from past logs)
- "Log today" prompt after clock-out
- Missing-days list
- Context fields in `/settings`
- Seed option: 2 weeks of realistic logs (dev only)
- **Done when:** one log per day saves and edits correctly, and missing days are listed correctly.

### Sprint 5 — AI weekly report generator
- `lib/ai/`: `compileWeekLogs()`, prompt builder, JSON extraction from pasted text (`parse.ts`), Zod schema, and the provider interface (no real provider yet; see §4 Modes)
- `lib/reports/weeks.ts`: list OJT weeks with week numbers
- `/reports` list + `/reports/[week]` flow: preview → options → **Copy prompt** → **Paste result** → Tiptap editor → Save (version) → Mark final / Mark submitted
- Version history + restore (pasting again creates a new version and keeps the old ones)
- Tests: log compiler, prompt builder, JSON extraction from messy pasted text, schema validation
- **Done when:** the copied prompt for the seeded week has the context, options and every log of that week; pasting a valid answer saves a draft version; pasting invalid or broken JSON shows a clear error and saves nothing; edits save as versions; pasting again keeps old versions.
- **Later (separate task, when I decide):** add an API provider (Gemini free tier or Anthropic) behind `generateWeeklyReport()`, with a Generate button, retry-once on invalid JSON, and the `AI_DAILY_LIMIT` check via `AiUsage`.

**→ Ready for OJT day 1.**

### Sprint 6 — Report tracker + reminders
- `lib/reports/status.ts` + `attention.ts` (pure, tested): due dates, due soon, overdue, missing logs, unsigned DTR periods, `NEEDS_FIX` entries
- Dashboard "Needs attention" panel with links to each item
- `/reports` list shows due dates and badges
- DTR periods: auto-generate from start date; mark printed / signed
- Optional: Vercel Cron (e.g., Sunday evening) → Resend email summary of what's due
- **Done when:** seeded data shows the right overdue, due-soon, and missing items, and marking items done clears them.

### Sprint 7 — Exports
- DTR PDF per period (my info, company, daily rows, totals, signature lines)
- Weekly report → PDF and DOCX (header: name, company, week #, dates, hours that week)
- Full narrative compilation: cover page + all FINAL/SUBMITTED reports in order
- **Done when:** the files download and print cleanly on A4/Letter.

### Sprint 8 — Checklist, PWA, deploy
- `/checklist`: requirements with due dates, done toggle, optional file link (pasted, not uploaded); "due soon" = within 7 days; overdue items show on the checklist only, not the dashboard
- `/time/days-off`: add/remove holidays and days off (holiday, no work / suspended, leave, or any reason). Stored in `Holiday`, so the projection skips them (rule 10, leave included) and the DTR prints the reason in Remarks; hours logged on such a day still count
- PWA manifest + icons; mobile layout pass on every page; loading/empty/error states
- README with screenshots (portfolio-ready even though it's personal)
- Deploy to Vercel + Neon; run migrations + seed holidays/templates
- **Done when:** it installs on my phone and works from the office.

---

## 10. Notes
- **Privacy:** it's only me, but the logs may mention company work. Avoid putting confidential company data in logs. In copy-paste mode the prompt goes to whatever chat app I paste it into, and free chat apps and free API tiers may use what I send to train their models. Check their data settings, and turn off training in the chat app if it lets me.
- **AI cost:** copy-paste mode is free. If an API provider is added later, only the selected week is sent and usage is recorded in `AiUsage`. The Claude API is billed separately from a Claude Pro subscription.
- **Backup:** add a simple "Export all data (JSON)" button in Settings so the OJT records never depend on one database.

---

## 11. Open Decisions (settle before Sprint 1)
- [ ] Required hours for my program (486? 600?)
- [ ] OJT start date and expected end date
- [ ] When are weekly reports due (e.g., following Monday)?
- [ ] Does my school have a required weekly report format? → add as a template
- [ ] Is the DTR signed monthly or semi-monthly? Is there an official DTR form layout to copy?
- [ ] Email reminders: yes/no
- [ ] API provider for one-tap generation: is the Gemini API free tier still available? If yes, add it as the provider; otherwise stay on copy-paste mode or use paid Anthropic credits
