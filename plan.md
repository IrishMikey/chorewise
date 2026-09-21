# Build: **Rotawise** — a shared household cleaning rota PWA

> *Rotawise is a placeholder name — feel free to flag if something better fits, but use it consistently throughout for now.*

Build a multi-tenant, installable Progressive Web App for households to share and track a cleaning rota. Any user can sign up, create a household, invite others, define their own rotation pattern and tasks, and tick things off with live sync between members.

This is a portfolio piece as well as a working product — code quality, polish and design matter as much as the feature list.

## Stack
- **Next.js** (App Router), deployed to Vercel
- **shadcn/ui** + Tailwind for all UI — no other component library
- **Supabase** for auth, database and Realtime sync
- **Vercel Cron** for scheduled task resets and reminders (simpler than pg_cron, which can't call external URLs without pg_net)
- **Web Push** (VAPID keys, service worker) for notifications

**Mobile-first throughout.** Design for a phone held one-handed first, scale up to desktop after. This lives on a home screen, so it should feel like a native app: thumb-reachable controls, generous tap targets, no desktop layout squeezed down.

## Auth & multi-tenancy
- **Supabase Auth** with email magic link **and Google sign-in**
- On first login, a user either **creates a household** or **joins one via invite code / invite link**
- A household has many members; a user can belong to multiple households and switch between them
- Household creator is admin (can edit rotation, tasks, remove members); other members can tick tasks and toggle buys
- **RLS on every table**, scoped by household membership. All privileged writes go through Next.js API routes using the service role key — never direct from the browser.

## Core features

### 1. Configurable rotation
Admin defines a repeating rotation of **N weeks**, and for each week assigns **any combination of household members** (one, several, or all). The pattern then repeats indefinitely from a chosen **start date** (defaults to the current Monday).

Example: a 4-week pattern of `[Alice+Bob] → [Bob] → [Alice] → [Alice+Bob]`.

The app auto-calculates the current week from today's date and shows who's on this week, plus a look-ahead of upcoming weeks.

### 2. Tasks
Fully user-managed — **add, edit, reorder and delete tasks**, each assigned a frequency:
- **Daily**
- **Every N days** (user sets N, anchored to the rotation start date)
- **Weekly**
- **Monthly**

Tasks show as checkboxes grouped by frequency, synced live across members via Supabase Realtime. Each ticked task shows **who ticked it and when**.

**Seed a sensible default task list** on household creation so a new household isn't staring at an empty screen — daily (cooker, rubbish), weekly (hoover, mop, surfaces & sink, oven & microwave, mirror, tea towels, recycling), monthly (windows, couch, restock check). Fully editable afterwards.

### 3. Task resets
Tasks auto-uncheck at the start of each new period, via **Vercel Cron jobs** hitting protected API routes, so it happens whether or not anyone opens the app:
- Daily → midnight
- Every N days → every N days from the anchor date
- Weekly → Monday 00:00
- Monthly → 1st of the month

Respect each household's **configured timezone** (default Europe/Dublin).

### 4. Household supplies list
A simple shared list of items to keep stocked, each with a "running low" toggle showing who flagged it. User-managed (add/edit/delete). Seed with a few defaults (cooking oil, cleaning supplies, spices & herbs, room spray).

### 5. Notifications (Web Push)
**Scheduled reminders** — fired by Vercel Cron hitting API routes (Web Push can't be scheduled client-side). Sensible defaults, adjustable per household:
- Daily 7:00pm — daily tasks outstanding
- Weekly Sunday 6:00pm — the week ahead, naming who's on rota
- Monthly 1st at 10:00am — monthly tasks

**Activity push** — when a member ticks a task, push to the *other* members: "Alice just did the hoover 🧹". Un-ticking is silent.

Store each browser's push subscription per user/household. **iOS only permits push once the app is added to the home screen (iOS 16.4+)** — handle the permission prompt gracefully and explain this to iOS users rather than silently failing.

### 6. Shared-space rule
A small, persistent, editable household note. Default text: "Everyone's responsible for shared areas between rota days — don't wait for the next clean day."

## Offline behaviour
Service worker caches last known state so the app opens and is readable offline. Ticks made offline queue locally and sync on reconnect. Subtle offline indicator when disconnected.

## Database
Full schema plus migrations. Roughly:
- `households` — name, timezone, rotation start date, rotation length, shared-space note
- `household_members` — user, household, role (admin/member), display name
- `rotation_weeks` — household, week index, assigned member IDs
- `tasks` — household, name, frequency, interval_days, sort order, checked, checked_by, checked_at, last_reset_at
- `supplies` — household, item, running_low, updated_by, updated_at
- `push_subscriptions` — user, household, subscription JSON
- `invites` — household, code, expiry

Seed defaults on household creation (tasks, supplies, a starter rotation).

## UI
- shadcn/ui components throughout, Tailwind for layout
- Mobile-first, one-handed use
- Current week + who's on it prominent at the top, then tasks by frequency, then supplies
- Light and dark mode
- Empty states, loading skeletons and error states handled properly — this is a portfolio piece
- Should feel like an app, not a webpage

## Deliverable
- Working Next.js project, deployable to Vercel
- PWA manifest + service worker (installable, offline-capable)
- Supabase schema, migrations, seed logic, RLS policies
- `vercel.json` with cron schedules, and the API routes they hit (secured with a cron secret)
- `.env.example` covering Supabase keys, VAPID keys, cron secret
- README with setup, deploy, and install steps for iOS (Safari → Share → Add to Home Screen) and Android (Chrome → Install App)

Skip app icons for now — use generated placeholders.

## Phase 2 (do not build yet — note in the README)
**Demo mode**: a public, no-signup demo household pre-populated with fake members and plausible tick history, so the app can be shown off in a portfolio without anyone needing an account. Reset on a schedule. Flag anywhere in the architecture where building this later would be easier if handled now.

Ask me before making structural decisions I haven't specified.
