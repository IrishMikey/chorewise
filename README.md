# ChoreWise

A multi-tenant, installable PWA for households to share and track a cleaning rota: configurable member rotation, recurring tasks with auto-reset, a shared supplies list, and push reminders.

> The name is a placeholder — rename freely, it's only used as a display string and package name.

## Stack

- **Next.js** (App Router) on Vercel
- **shadcn/ui** (Base UI primitives) + Tailwind v4
- **Supabase** — Postgres, Auth (magic link + Google), Realtime
- **Vercel Cron** for task resets and reminders
- **Web Push** (VAPID) for notifications

## Project setup

### 1. Install dependencies

```bash
yarn install
```

### 2. Supabase project

Create a project at [supabase.com](https://supabase.com), then apply the migrations in `supabase/migrations/` in order (Supabase Dashboard → SQL Editor, or `supabase db push` with the CLI).

Enable auth providers under **Authentication → Providers**:
- **Email**: enable "Email OTP" / magic link (on by default).
- **Google**: create an OAuth client in Google Cloud Console, add the callback URL Supabase shows you, and paste the client ID/secret into the Google provider settings. This step is manual — it isn't something a migration or the Supabase API can set up for you.

Add your site's URLs under **Authentication → URL Configuration** (Site URL + Redirect URLs), including `http://localhost:3000/auth/callback` for local dev and `https://<your-domain>/auth/callback` for production.

### 3. Environment variables

Copy `.env.example` to `.env.local` and fill in:

- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Project Settings → API.
- `SUPABASE_SERVICE_ROLE_KEY` — same page, **service_role** secret. Server-only; every privileged write in the app goes through this key from an API route (never from the browser) after an explicit auth/membership check — see `src/lib/api-auth.ts`.
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` — generate with `yarn dlx web-push generate-vapid-keys`.
- `VAPID_SUBJECT` — a `mailto:` address, required by the Web Push protocol.
- `CRON_SECRET` — any random string (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). Vercel automatically sends it as `Authorization: Bearer $CRON_SECRET` on Cron Job requests once the env var is set, which is what the cron routes check.
- `NEXT_PUBLIC_SITE_URL` — `http://localhost:3000` locally, your production URL on Vercel.

### 4. Run it

```bash
yarn dev
```

## Deploying to Vercel

1. Import the repo into Vercel.
2. Add all the env vars above (Project Settings → Environment Variables) — including `CRON_SECRET`, which activates the automatic cron auth header.
3. The cron routes (`/api/cron/reset`, `/api/cron/reminders`) run every 15 minutes from GitHub Actions (`.github/workflows/cron.yml`), because Vercel Hobby only allows daily cron jobs. Set repo secret `CRON_SECRET` (same value as on Vercel) and repo variable `APP_URL`. `vercel.json` keeps a daily run as a backup.
   - **Hobby plan note:** Vercel's free tier limits cron job frequency (historically once/day). Both endpoints are idempotent and timezone-boundary-aware regardless of how often they're actually invoked — a coarser schedule just means resets/reminders land somewhat later than the exact boundary, not incorrectly. Tighten the schedule if you're on Pro.
4. Deploy. Update the Supabase Auth redirect URLs and Google OAuth callback to match your production domain.

## Installing as an app

- **iOS (Safari):** open the site → Share → **Add to Home Screen**. Push notifications only become available after this step (iOS 16.4+ restriction) — the app explains this in-app rather than failing silently.
- **Android (Chrome):** open the site → menu → **Install app** (or you'll be prompted automatically).

## Architecture notes

- **RLS everywhere.** Every table has row-level security scoped by household membership (`src/lib/*` helper functions `is_household_member` / `is_household_admin`, used both in Postgres policies and in API route auth checks). Membership grants `SELECT` only — all writes go through API routes using the service role key.
- **Realtime sync.** The dashboard subscribes to Postgres changes on the household's rows (`src/hooks/use-household-data.ts`) so ticks/edits from other members show up live.
- **Offline.** The service worker (`public/sw.js`) runtime-caches navigations and static assets so the app opens and is readable when offline. Ticks made offline are queued in `localStorage` (`src/lib/offline-queue.ts`) and replayed on reconnect; a small offline banner explains what's happening.
- **Timezone-aware scheduling.** Task resets and reminders are computed per-household in that household's own IANA timezone (`src/lib/timezone.ts`, `src/lib/task-reset.ts`, `src/lib/reminders.ts`), not server UTC — and the checks are idempotent, so they're safe to run at any cron frequency.

## Phase 2 (not built)

**Demo mode**: a public, no-signup demo household pre-populated with fake members and plausible tick history, reset on a schedule, so the app can be shown off without an account. Not implemented yet.

If revisiting this: the seeding logic already lives in one place (`src/lib/seed-data.ts` + the household-creation route), so a demo-household seeder would reuse it rather than duplicate it. The main new pieces would be a public read-only route that bypasses the auth-gated `/dashboard` layout, and a cron job to reset the demo household's data on a schedule.
