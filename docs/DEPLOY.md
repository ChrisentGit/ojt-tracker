# Deploying OJT Tracker (Vercel + Neon)

This puts the app online so it works from your phone at the office: the database on **Neon**
and the app on **Vercel**, both on free plans and both in **Singapore**, the closest region to
Manila. Budget about 30 minutes the first time.

You'll need:

- The GitHub repo (`ChrisentGit/ojt-tracker`) pushed and up to date.
- This project on your laptop with `npm install` done (for the one-time database setup).
- A password you'll use to log in to the live app. Make it a strong one: the app is on the
  public internet, and this password is the only thing protecting your logs.

> Your local database and the live one are separate. Nothing you entered locally gets copied
> over; the live app starts empty and you go through the setup wizard there.

---

## 1. Create the database on Neon

1. Sign up at <https://neon.tech> (signing in with GitHub is easiest).
2. **Create project**:
   - Name: `ojt-tracker`
   - Region: **AWS Asia Pacific (Singapore)**. This can't be changed later.
   - Leave the Postgres version at the default.
3. On the project dashboard, click **Connect**. You need **two** connection strings:
   - **Pooled**: with *Connection pooling* **on**. The host has `-pooler` in it. This one goes
     to Vercel.
   - **Direct**: with *Connection pooling* **off**. This one is only for setting up the tables
     from your laptop.

   Both look like `postgresql://USER:PASSWORD@HOST/neondb?sslmode=require&channel_binding=require`.
   Keep them somewhere private, like a password manager; they contain the database password.

## 2. Create the tables and starting data (from your laptop)

In PowerShell, in the project folder. Paste your **direct** string between the quotes:

```powershell
$env:DATABASE_URL = "postgresql://...the DIRECT string..."
npx prisma migrate deploy
npm run db:seed
Remove-Item Env:DATABASE_URL
```

- `migrate deploy` creates the tables. It only applies migrations, it never deletes data.
  (Don't use `npm run db:migrate` here: that's for developing locally.)
- `db:seed` adds the 2027 Philippine holidays, the 3 report templates and the default checklist.
  It's safe to run again.
- Setting `$env:DATABASE_URL` first makes these commands use Neon instead of the database in your
  `.env`. The last line clears it, so later commands go back to your local database.

**Check it worked:** the seed prints `Holidays: 18 (2027)`, `Report templates: 3` and
`Requirements: 7`.

> If part of your OJT is in **2026**, those holidays aren't in the seed. After deploying, add them
> in the app: **Time → Days off → Add**.

## 3. Prepare the login values

Run these locally. They only print values, nothing is saved.

```powershell
# A new random secret for the live app (don't reuse your local one)
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# The hash of your live password
npm run hash-password -- "your-strong-password"
```

`hash-password` prints a line like `AUTH_PASSWORD_HASH="JDJiJDEy..."`. For Vercel you only
need the part **inside the quotes**.

## 4. Deploy on Vercel

1. Sign up at <https://vercel.com> with your **ChrisentGit** GitHub account.
2. **Add New… → Project**, then **Import** `ChrisentGit/ojt-tracker`.
   (If it isn't listed, click *Adjust GitHub App Permissions* and give Vercel access to the repo.)
3. Framework preset: **Next.js** (detected). Leave the build and install commands as they are.
4. Open **Environment Variables** and add these four. Paste values **without quotes**:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | The **pooled** Neon string (host contains `-pooler`) |
   | `AUTH_SECRET` | The random secret from step 3 |
   | `AUTH_EMAIL` | The email you'll log in with |
   | `AUTH_PASSWORD_HASH` | The value from `hash-password`, without `AUTH_PASSWORD_HASH=` and without the quotes |

   The AI and email variables in `.env.example` stay unset: copy-paste mode needs none of them.

5. Click **Deploy** and wait for it to finish (a couple of minutes).

The server region is already set to Singapore by `vercel.json`. You can confirm it under
**Project → Settings → Functions**, which should show `sin1`.

## 5. First run

1. Open the address Vercel gives you, e.g. `https://ojt-tracker-xxxx.vercel.app`.
2. Log in with `AUTH_EMAIL` and your live password.
3. The setup wizard opens, in three steps:
   - **Hours & dates:** OJT start date and required hours.
   - **Schedule:** work days, hours per day, the daily cap, when reports are due, and whether
     the DTR is monthly or twice a month.
   - **You & company:** your name, school and course (they go on the DTR and report headers),
     plus company, department, role and supervisor.
4. In **Settings → OJT context**, add the company overview, your current assignment, the
   tools you use and any extra notes. The AI reports are written from this plus your daily logs.

## 6. Install it on your phone

This is the Sprint 8 "done" check: it installs on your phone and works from the office.

- **Android (Chrome):** open the app address, log in, then tap **⋮ → Install app** (or
  *Add to Home screen*). It opens full-screen with the lime `//` icon.
- **iPhone (Safari):** open the address, tap **Share → Add to Home Screen → Add**. It must be
  Safari; other iPhone browsers can't install web apps the same way.

Then try it for real: clock in from the home-screen icon at the office, write a log, and check
the dashboard. There's no offline mode, so it needs a connection (mobile data is fine).

---

## Updating the live app

- **Code changes:** push to `main`. Vercel builds and deploys automatically. Check the
  deployment in the Vercel dashboard if something looks off.
- **Database changes** (a new migration in `prisma/migrations`): apply it to Neon **before**
  pushing the code that needs it, with the **direct** string, same as step 2:

  ```powershell
  $env:DATABASE_URL = "postgresql://...the DIRECT string..."
  npx prisma migrate deploy
  Remove-Item Env:DATABASE_URL
  ```

- **Changing an environment variable** (new password, new secret): edit it in
  **Project → Settings → Environment Variables**, then **Deployments → ⋯ → Redeploy** on the
  latest deployment. Changes only apply after a redeploy.

## Changing your password

1. `npm run hash-password -- "new-password"` locally.
2. Replace `AUTH_PASSWORD_HASH` in Vercel with the new value (no quotes), then redeploy.

Changing `AUTH_SECRET` logs you out everywhere. Do that if you think someone else got into
your session.

## Backups

- **Exports → Backup → Download all data (JSON)** saves everything: settings, time entries,
  logs, reports and their versions, the checklist and days off. Do it every week or two and keep
  the file somewhere safe (Google Drive is fine).
- There's no "import backup" button yet. The JSON is a full record you can read or restore
  from with a script if you ever need to.
- Neon can also restore the database to an earlier point in time from its dashboard. How far
  back depends on the plan; check the current free-plan limit on Neon's pricing page.

## Troubleshooting

| What you see | What to check |
| --- | --- |
| "Invalid email or password" on the live app | `AUTH_EMAIL` matches exactly. `AUTH_PASSWORD_HASH` is only the value: no `AUTH_PASSWORD_HASH=` and no quotes. You redeployed after changing either. |
| The first page load after a while takes a few seconds | Normal on Neon's free plan: the database sleeps when idle and wakes on the first request. |
| "Something went wrong" on every page | In Vercel, open **Deployments → (latest) → Logs**. Database errors usually mean `DATABASE_URL` is wrong or isn't the pooled string. |
| A log error mentioning *channel binding* or *SCRAM* | Remove `&channel_binding=require` from the end of `DATABASE_URL`, then redeploy. |
| A log warning that `sslmode=require` is treated as `verify-full` | Harmless. To silence it, change `sslmode=require` to `sslmode=verify-full` in `DATABASE_URL`. |
| `migrate deploy` fails to connect | You used the pooled string. Use the **direct** one (no `-pooler` in the host). |
| The setup wizard appears again after you finished it | You're on a different database than you think: check `DATABASE_URL` in Vercel points to the same Neon project you seeded. |
| No "Install app" option on Android | Open the site in Chrome itself (not inside Messenger or another app's browser) and make sure the address starts with `https://`. |

## Costs

Both free plans are enough for one person's OJT: Vercel Hobby for the app, and Neon Free for the
database. Neither needs a credit card to start. If you later add an AI API provider, that's
billed separately by the provider (see `PLAN.md` §10).
