# CLAUDE.md — OJT Tracker (Personal)

## Project
A personal, single-user Next.js app for tracking my own OJT: hours (DTR), daily logs, AI-generated weekly narrative reports, and reminders for missing logs, due reports, and unsigned DTR sheets. There are no other users or roles. The full plan, data model, business rules, and sprints are in `PLAN.md`. Read it before starting any task.

## Workflow rules
- Work on **one sprint at a time** from `PLAN.md`. Don't build features from later sprints.
- Before coding, give a short plan (files to create or change, approach) and wait for approval.
- Before saying a task is done, run `npm run lint`, `npm run typecheck`, and `npm test` and fix any failures.
- When a sprint's acceptance criteria pass, suggest a commit message (Conventional Commits, e.g. `feat(time): add clock in/out`).
- If a rule in `PLAN.md` §3 is unclear or conflicts with something, ask instead of guessing.
- Keep it simple: this is a single-user app. Don't add roles, multi-tenancy, or user tables.

## Stack
Next.js 15 App Router · TypeScript strict · PostgreSQL · Prisma · NextAuth.js v5 (Credentials, single user from env) · Tailwind · shadcn/ui · Zod · React Hook Form · date-fns-tz · Tiptap · (AI: copy-paste mode, optional API provider later) · @react-pdf/renderer · docx · Vitest

## Code conventions
- Server Components by default; use `"use client"` only for interactive pieces.
- Mutations go through Server Actions in `src/server/actions/`. Every action must:
  1. check the session (`requireAuth()`)
  2. validate input with a Zod schema from `src/lib/validations/`
  3. return `{ ok: true, data } | { ok: false, error }`, never throw raw errors to the client
- Hours, projection, week, due-date, and "needs attention" logic live in `src/lib/hours/` and `src/lib/reports/` as **pure functions with unit tests**. UI and actions never duplicate this logic.
- Durations are **integer minutes**. Timestamps are stored in UTC and displayed in `Asia/Manila` via `src/lib/dates.ts`.
- Use `any` only with a comment explaining why.
- Use shadcn/ui components first. Design mobile-first: I'll mostly use this on my phone at the office.

## AI report generator rules
- **Copy-paste mode is the default and must always work.** The app builds the prompt; I paste it into a free AI chat and paste the answer back. No API key is required. See `PLAN.md` §4 Modes.
- All AI code lives in `src/lib/ai/`. Both modes share the prompt builder, the JSON extraction (`parse.ts`) and the Zod schema. An API provider (added later) sits behind `generateWeeklyReport()`; UI and actions never call an SDK directly.
- Pasted results are validated **on the server** in a server action. If they're invalid, show a clear error, save nothing, and let me paste again.
- API providers are called **only from server actions**. Never expose an API key to the client. On invalid JSON from an API, retry once, then return a friendly error.
- The prompt must say to use only the provided logs and context and never invent facts.
- AI output (pasted or API) is always saved as a draft version.
- Tests never call a real API. Mock the provider.

## Environment
- I develop on **Windows** (PowerShell). Keep npm scripts cross-platform (use `rimraf` / `cross-env` if needed; no bash-only syntax). Save files as UTF-8 without BOM.
- Env vars: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_EMAIL`, `AUTH_PASSWORD_HASH`. Optional: `AI_PROVIDER`, `AI_MODEL`, `AI_DAILY_LIMIT` (default 10), and the chosen provider's key (`GEMINI_API_KEY` or `ANTHROPIC_API_KEY`), all only needed once an API provider is added; `RESEND_API_KEY`, `REMINDER_EMAIL`, `CRON_SECRET`.
- Never commit `.env`; keep `.env.example` updated.

## Commands
- `npm run dev` · `npm run lint` · `npm run typecheck` · `npm test`
- `npm run db:migrate` · `npm run db:seed` · `npm run db:studio`
- `npm run db:seed:sample` → dev-only sample time entries (`-- --remove` deletes them)
- `npm run hash-password -- "<password>"` → prints the bcrypt hash for `AUTH_PASSWORD_HASH`
