# PriceDrop Alert

A full-stack web app where shoppers paste an Amazon India or Flipkart product URL, set a target price, and get email alerts every 2 hours when the price drops to or below their target.

## Stack

- **Frontend** (`artifacts/pricedrop/`): React + Vite + TypeScript + Tailwind v4, shadcn/ui, framer-motion, recharts, Wouter routing
- **Backend** (`artifacts/api-server/`): Express + TypeScript, generated OpenAPI types via Orval
- **Database**: PostgreSQL (Replit-managed) with Drizzle ORM (`lib/db/`)
- **Auth**: Clerk (managed) — proxy at `/__clerk`, custom-themed sign-in/sign-up
- **Email**: Resend (preferred) with SMTP fallback via nodemailer; gracefully no-ops if neither is configured
- **API contract**: `lib/api-spec/openapi.yaml` → generates `@workspace/api-client-react` (TanStack Query hooks) and `@workspace/api-zod` (request validation)

## Domain Model

- `users` — Clerk userId mirror with email + first name (upserted on each authenticated request)
- `trackers` — one row per tracked product. `productKey` is `amazon:<ASIN>` or `flipkart:<pid>` for dedupe per user.
- `priceHistory` — every successful price check appends a row; powers the line chart on the detail page
- `notifications` — one row per "price hit target" event with savings snapshot and email-sent flag
- `jobsLog` — bookkeeping for scheduled runs (started/finished + counts)

## Scheduler

`startScheduler()` boots a `setInterval` every 2 hours (plus a 30s warm-up run on startup). Each run selects active trackers whose `lastCheckedAt` is older than ~2h, fetches the current price, appends history, and if `currentPrice <= targetPrice` flips status to `triggered`, creates a notification, and sends the email. Concurrency-guarded by `isRunning`. Per-product wait of 600–1200ms throttles outbound traffic.

## Scraper (`artifacts/api-server/src/lib/scraper.ts`)

Plain `fetch` with rotating browser User-Agent + retry on 429/503/network. Amazon parsing falls back across `productTitle` span, `a-price-whole`, `a-offscreen`, JSON `priceAmount`. Flipkart parsing falls back across the current `Nx9bqj` price div, legacy `_30jeq3`, embedded JSON. URLs are canonicalized to a stable `productKey` so two URLs for the same product can't be tracked twice by the same user.

> Note: Flipkart aggressively blocks data-center IPs (HTTP 529). Production deployments may need a residential-IP scraping proxy if Flipkart coverage is a hard requirement.

## Routes

- `GET  /api/healthz`
- `POST /api/lookup` — preview a product before saving
- `GET/POST /api/trackers` — list / create
- `GET/PATCH/DELETE /api/trackers/:id` — read with history / update target/nickname/status / delete
- `POST /api/trackers/:id/check` — force a check now
- `GET  /api/notifications`
- `GET  /api/stats/dashboard`
- `GET  /api/stats/store-breakdown`

All routes except `/healthz` go through `requireAuth` which verifies the Clerk session, fetches Clerk user details, and upserts into the `users` table.

## Frontend Pages

- `/` — public landing (signed-in users redirected to `/dashboard`)
- `/sign-in/*?` and `/sign-up/*?` — branded Clerk pages
- `/dashboard` — stat tiles, store breakdown, add-tracker form (uses `useLookupProduct` then `useCreateTracker`), tracker grid, recent alerts
- `/onboarding` — 4-step visual walkthrough
- `/trackers/:id` — detail view with recharts price history, inline target edit, pause/resume, force check, delete

All API calls go through generated TanStack hooks imported only from `@workspace/api-client-react`.

## Environment Variables

Auto-provisioned: `DATABASE_URL`, `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY`, `SESSION_SECRET`.

Optional (email): `RESEND_API_KEY` (preferred) **or** `SMTP_HOST` + `SMTP_USER` + `SMTP_PASS` + optional `SMTP_PORT`/`SMTP_SECURE`. Optional `EMAIL_FROM` overrides the default sender (defaults to `PriceDrop Alert <onboarding@resend.dev>` for Resend testing).

## Conventions

- All currency values are stored as Postgres `numeric(12,2)` and serialized to JS numbers at the route boundary.
- All UI prices use `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 })`.
- No emojis anywhere in the UI.
- Status colors: green (active), amber (triggered), slate (paused), red (error).
