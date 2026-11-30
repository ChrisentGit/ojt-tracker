# OJT//TRACKER

A personal, mobile-first web app for tracking my On-the-Job Training: hours, daily logs,
weekly narrative reports, DTR sheets and school requirements, all in one place on my phone.

It's built for one user (me), so there are no accounts, roles or teams: just a single login
from environment variables. It installs to the home screen like an app.

<table>
  <tr>
    <td><img src="docs/screenshots/dashboard.png" alt="Dashboard with the punch clock and the needs-attention list" width="220"></td>
    <td><img src="docs/screenshots/time.png" alt="Weekly time sheet with daily totals" width="220"></td>
    <td><img src="docs/screenshots/weekly-report.png" alt="Weekly report page with the AI options" width="220"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/logs.png" alt="Daily logs calendar with missing days" width="220"></td>
    <td><img src="docs/screenshots/checklist.png" alt="Requirements checklist with due dates" width="220"></td>
    <td><img src="docs/screenshots/dashboard-light.png" alt="Hours card in the light theme" width="220"></td>
  </tr>
</table>

<sub>Screenshots use sample data.</sub>

## What it does

- **Punch clock.** Clock in and out in one tap. Breaks, a daily cap and overnight shifts are
  handled, and entries left open overnight are flagged to fix. Manual entries for days I forgot.
- **Hours and projected finish.** Rendered vs. required hours, and a finish date projected from
  my recent average, skipping weekends, holidays and days off.
- **Daily logs.** Tasks, achievements, learnings, challenges and tools for each day, with a
  calendar that marks days that have hours but no log yet.
- **AI weekly reports.** The app builds a prompt from that week's logs and my OJT context. I paste
  it into any free AI chat and paste the answer back. The answer is validated on the server and
  saved as a draft I can edit, with version history. No API key needed.
- **Deadlines.** Report due dates, overdue and due-soon warnings, unsigned DTR sheets and missing
  logs, all collected in a "Needs attention" list on the dashboard.
- **Exports.** Monthly or semi-monthly DTR sheets (PDF) with signature lines, weekly reports
  (PDF/Word), a full narrative compilation, and a JSON backup of everything. A4 or Letter.
- **Holidays and days off.** Philippine holidays are preloaded; I can add suspensions or leave
  so they don't count as work days.
- **Requirements checklist.** MOA, medical certificate, evaluation and the rest, with due dates
  and links to the files in Google Drive.
- **Installable, dark by default.** A "Night shift" theme (with a light mode), made for using on
  a phone at the office.

## Stack

Next.js 15 (App Router, Server Actions) · TypeScript (strict) · PostgreSQL + Prisma 7 ·
Auth.js v5 (credentials, single user) · Tailwind CSS 4 + shadcn/ui (Base UI) · Zod ·
React Hook Form · Tiptap · @react-pdf/renderer · docx · date-fns-tz · Vitest

Some choices worth noting:

- **Business rules are pure functions with unit tests** (`src/lib/hours`, `src/lib/reports`):
  break deduction, the daily cap, overtime, week numbers, due dates, the finish projection and the
  "needs attention" list. Pages and actions call them instead of re-implementing them.
- **Every mutation is a Server Action** that checks the session, validates with Zod and returns
  `{ ok, data } | { ok, error }`, so the UI never sees a raw error.
- **Time is stored in UTC and shown in Asia/Manila.** Durations are integer minutes.
- **Copy-paste AI mode is the default and always works.** An API provider can be added later
  behind the same prompt builder, JSON parser and schema (`src/lib/ai`).

## Run it locally (Windows)

You need **Node.js 22.12 or newer** (Vitest and Prisma 7 need it) and **PostgreSQL** (any
recent version, running locally).

```powershell
npm install
Copy-Item .env.example .env
```

Fill in `.env`:

| Variable | What to put |
| --- | --- |
| `DATABASE_URL` | Your local database, e.g. `postgresql://postgres:PASSWORD@localhost:5432/ojt_tracker?schema=public` |
| `AUTH_SECRET` | Any long random string: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `AUTH_EMAIL` | The email you'll log in with |
| `AUTH_PASSWORD_HASH` | The line printed by `npm run hash-password -- "your password"` |

Then create the tables, add the holidays, report templates and checklist, and start the app:

```powershell
npm run db:migrate
npm run db:seed
npm run dev
```

Open <http://localhost:3000>, log in, and the setup wizard asks for your OJT dates, hours and schedule.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / run it |
| `npm run lint` · `npm run typecheck` · `npm test` | ESLint · TypeScript · Vitest |
| `npm run db:migrate` | Apply migrations locally (creates new ones when the schema changes) |
| `npm run db:seed` | Holidays, report templates and the default checklist. Safe to run again |
| `npm run db:seed:sample` | **Dev only:** 3 weeks of sample time entries and logs (`-- --remove` deletes them) |
| `npm run db:studio` | Browse the database in Prisma Studio |
| `npm run hash-password -- "<password>"` | Prints the `AUTH_PASSWORD_HASH` line for `.env` |
| `npm run icons` | Redraws the app icons (`scripts/generate-icons.ts`) |

## Deploying

It runs on **Vercel** with a **Neon** Postgres database, both on free plans, in Singapore (the
closest region to Manila). The step-by-step guide is in [docs/DEPLOY.md](docs/DEPLOY.md).

## Project layout

```
src/
  app/            routes: (app)/ pages behind login, login/, setup/, api/ (auth, exports)
  components/     UI by feature (time, logs, reports, checklist, …), shared/ and ui/ (shadcn)
  lib/
    hours/        hours, projection, days off: pure functions + tests
    reports/      weeks, due dates, DTR periods, attention list, checklist: pure + tests
    ai/           prompt builder, JSON parsing and schema for weekly reports
    exports/      DTR / report / compilation documents (PDF and Word)
    validations/  Zod schemas shared by forms and server actions
  server/
    actions/      Server Actions (all writes)
    queries/      server-only reads
prisma/           schema, migrations, seed scripts
docs/             deploy guide and screenshots
```

## A note on privacy

Daily logs can mention company work. Keep confidential details out of them. In copy-paste mode
the prompt goes to whichever AI chat you paste it into, and free chat apps may use what you send
to train their models, so check that app's data settings and turn training off if you can.

The whole app is behind one login, and Exports → Backup downloads everything as JSON so the
records never depend on a single database.
