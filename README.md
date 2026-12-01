# Clubline

Multi-tenant website builder for sports clubs, academies, leagues and tournaments.
Next.js App Router + SQLite (`node:sqlite`), no external services required to run.

## Run

```bash
bun install
cp .env.example .env     # optional: Stripe / mail / AI keys
bun run dev              # http://127.0.0.1:3000
```

The database is created and seeded on first request at `data/clubline.db`.
Schema migrations for older files run automatically (`src/lib/db/migrations.ts`).

### Deploying to Vercel

The deployment bundle is read-only, so runtime storage is resolved by probing for a
writable directory (`src/lib/storage.ts`): `<cwd>/data` locally, the OS temp directory
(`/tmp/clubline-data`) on Vercel and similar serverless hosts. Uploads follow the same
rule (`/tmp/uploads`). Set `CLUBLINE_STORAGE_DIR` to point at a mounted volume if you
need the data to survive restarts.

Because serverless filesystems are ephemeral and not shared between instances, the
database and uploads reset on cold starts. Use a managed database and object storage
for durable production data.

### Super admin on Vercel

The platform super admin is created/reconciled on every boot from:

| Variable | Default | Notes |
| --- | --- | --- |
| `SUPER_ADMIN_EMAIL` | `admin@clubline.app` | Login email (username) |
| `SUPER_ADMIN_PASSWORD` | `Admin123!` | Set this in production; rotate by changing it |
| `SUPER_ADMIN_NAME` | `Avery Cole` | Display name |

Set them in **Vercel → Project → Settings → Environment Variables (Production)** and
redeploy. `SUPER_ADMIN_PASSWORD` is re-hashed on boot if it changed, so rotating the
variable is enough. The one-click demo logins on `/login` are hidden in production
builds unless `SHOW_DEMO_ACCOUNTS=1`; the platform console can never be reached
through them.

Sessions are **stateless signed cookies** (`SESSION_SECRET`, falling back to
`SUPER_ADMIN_PASSWORD`), because Vercel runs several isolated instances and each has
its own `/tmp` database. Set `SESSION_SECRET` to a long random string in production.

`/login` shows a copy-ready **Demo access** panel with the super admin and the
Lakeside United demo client. The super admin password is masked once
`SUPER_ADMIN_PASSWORD` is set; set `HIDE_LOGIN_HINTS=1` to hide the panel entirely.

## Scripts

| Command | Purpose |
| --- | --- |
| `bun run dev` | Dev server on 127.0.0.1:3000 |
| `bun run build` / `bun run start` | Production build and server |
| `bun run typecheck` | `tsc --noEmit` |
| `bun test` | Unit tests for the sanitizer and plan gating |
| `bun run seed` | Re-run the demo seed |

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Super admin | `SUPER_ADMIN_EMAIL` (default `admin@clubline.app`) | `SUPER_ADMIN_PASSWORD` (default `Admin123!`) |
| Tenant owner (Pro) | `owner@lakesideunited.com` | `Demo1234!` |
| Tenant owner (Growth) | `director@summithoops.com` | `Demo1234!` |
| Tenant owner (Starter) | `admin@pinevalleylittleleague.org` | `Demo1234!` |
| Tenant owner (Enterprise) | `hello@metroeliteperformance.com` | `Demo1234!` |

## Architecture

- `src/app/admin/*` — platform console (customers, plans, features, templates, billing, tickets, settings).
- `src/app/dashboard/*` — tenant console (pages, editor entry, sports data, media, theme, domains, billing, support).
- `src/app/editor/[pageId]` — visual editor; saves through `POST /api/pages/[id]/save`.
- `src/app/s/[site]` and `src/app/d/[domain]` — published sites, routed by `src/middleware.ts` on Host.
- `src/lib/auth/*` — scrypt passwords, hashed session tokens, `requireTenant` / `requireTenantOwner` guards.
- `src/lib/db/*` — schema, migrations, seed and the table-mapped repository. Every tenant query is scoped by `tenant_id` from the session.
- `src/lib/features.ts` — plan rank, feature matrix and per-section plan overrides, enforced server-side.
- `src/lib/services/*` — site publishing, billing, email, integrations, analytics, AI and webhooks.

## Publishing model

Publishing writes an immutable snapshot to `page_versions` (`kind = 'published'`).
Public pages read only the latest published snapshot, so drafts never leak; the editor
preview (`/preview/[pageId]`) renders live sections for signed-in members only.

## Integrations

Configured in **Admin → Settings** with environment variables as fallback:
Stripe (verified against `/v1/account`), Resend/Postmark mail, OpenAI for the copy assistant,
Google Maps, and an https outbound webhook that receives `notification` events as JSON.

Without a Stripe key the app records invoices in clearly-labelled test mode — it never fakes a charge.

## Known limitations

- SQLite + local `public/uploads` storage assume one persistent host; on serverless (Vercel) they run from `/tmp` and reset on cold starts, so production needs Postgres and object storage.
- Mail and payment calls are wired but have not been exercised against live providers.
- Registration forms are rate limited but have no CAPTCHA.
