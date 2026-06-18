# Nanometer — Tempo Trainer

A mobile-first **PWA** for metronome-driven workout tracking. Build exercises and
workouts, run them with a **two-phase metronome**, and watch an **effort rating**
roll up into streaks, personal bests and graphs.

- 📱 **Install on your phone**: open the URL → *Add to Home Screen*. Works on PC too.
- 🎵 **Two-phase metronome**: each rep is split into two phases (e.g. lowering /
  lifting) with a configurable split %, producing a **mid beep** at the transition and
  an **end beep** at the rep boundary.
- 📊 **Effort rating**: a single, tunable number derived from reps × tempo × added
  weight, shown live while editing and aggregated into daily / per-exercise /
  per-workout statistics.
- ☁️ **Accounts + cloud sync** via Supabase (Postgres + Auth, free tier).

## Tech stack

React + TypeScript + Vite · Tailwind CSS · React Router · TanStack Query ·
Recharts · Web Audio API · `vite-plugin-pwa` · Supabase.

## The effort rating

All effort math lives in one place — [`src/lib/rating.ts`](src/lib/rating.ts) — used
for both the live preview and the value stored on every set.

```
setRating = reps × (tempoMs / T_REF) × (1 + addedWeight / W_REF)
```

- **Weight** is the *added* external load. `0` = pure bodyweight (no load term —
  effort comes from reps × tempo). Adding a plate scales effort up.
- **Slower tempo** (larger `tempoMs`) = more time under tension = more effort.
- The metronome **split** is pacing only; it does **not** change the rating.
- `T_REF` (2000 ms) and `W_REF` (20 kg) are tunable constants in that file.

## Local setup

1. **Install deps**
   ```bash
   npm install
   ```
2. **Create a Supabase project** at [supabase.com](https://supabase.com) (free).
3. **Run the schema**: open the Supabase **SQL editor** and paste/run
   [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql). It creates
   every table, Row Level Security policies, and a trigger that makes a profile on
   sign-up.
4. **Configure env**: copy `.env.example` to `.env` and fill in your project URL and
   anon key (Supabase → *Project Settings → API*).
   ```bash
   cp .env.example .env
   ```
5. **Run it**
   ```bash
   npm run dev
   ```
   Open http://localhost:5173. (Until `.env` is set, the app shows a friendly setup
   screen instead of crashing.)

> Auth uses email + password. For instant local testing, disable “Confirm email” in
> Supabase → *Authentication → Providers → Email*, or confirm via the emailed link.

## Scripts

| command | purpose |
| --- | --- |
| `npm run dev` | dev server |
| `npm run build` | typecheck + production build (also generates the service worker) |
| `npm run preview` | serve the production build |
| `npx vitest run` | unit tests (rating engine + stats math) |
| `npm run lint` | eslint |

## Deploy (so your phone can reach it)

Any static host works; the build output is `dist/`. HTTPS is required for the PWA /
Web Audio / service worker.

**Vercel** (or Netlify):

1. Push the repo to GitHub and import it.
2. Framework preset: **Vite**. Build command `npm run build`, output `dist`.
3. Add env vars `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Deploy, open the URL on your phone, and **Add to Home Screen**.

Single-page routing: configure a catch-all rewrite to `/index.html` (Vercel does this
for Vite automatically; on Netlify add `/* /index.html 200`).

## Project layout

```
src/
  lib/        rating engine, metronome, supabase client, types, format helpers
  app/        providers, router, layout + bottom nav, auth guard
  components/ shared UI (Button, Card, SetFields, NumberStepper, Charts, icons…)
  features/
    auth/       sign in / sign up
    dashboard/  streaks, totals, recent sessions, trend
    exercises/  CRUD + live rating preview
    workouts/   CRUD, reorder, live per-item + total rating
    sessions/   run screen (two-phase metronome) + set logging
    stats/      personal bests, day/exercise/workout graphs, day breakdown
    settings/   profile, units, sign out
supabase/migrations/  SQL schema + RLS
```
