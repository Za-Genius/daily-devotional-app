# Daily Devotional App

## What we are building
A website that shows one devotional per day. A single admin writes and schedules devotionals. The public reads today's and past ones without logging in.

## Stack (do not add to it without asking)
- One Cloudflare Worker with Static Assets (not Cloudflare Pages)
- React + Vite + TypeScript, using the Cloudflare Vite plugin
- React Router for pages
- Hono for the API
- Cloudflare D1, with drizzle orm and drizzle-kit cli included 
- tanstack query for client query and mutation/form submission
- Zod for request validation
- tailwind 
- Vitest with the Cloudflare Workers test integration

Check current Cloudflare documentation before writing config or using Cloudflare APIs. Do not rely on memory.

## Core rules
1. A devotional has a `publish_date` (`YYYY-MM-DD`). There is at most one per date.
2. "Today" is always calculated on the server in the `Africa/Lagos` timezone (`APP_TIMEZONE` variable). Never use the visitor's clock or a plain UTC date.
3. Scheduling needs no cron job. Public queries return only rows where `publish_date <= today`.
4. Public endpoints must never return a future devotional, including its title, by any route.
5. If today has no devotional, show the most recent past one, clearly labelled with its own date.
6. Render devotional text as plain text that keeps line breaks (`white-space: pre-wrap`). Never use `dangerouslySetInnerHTML`.
7. Required fields: `title`, `scripture_reference`, `body`, `reflection`. Optional: `scripture_text`, `prayer`. The API validates this with the shared Zod schema, and the new, edit and bulk forms use the same schema before submitting.
8. Form labels, in order: title, Read (`scripture_reference`), Key verse (`scripture_text`), Devotion (`body`), Reflect (`reflection`), Pray (`prayer`). The public page renders the sections in that same order.

## Database
```sql
CREATE TABLE devotionals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  publish_date TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  scripture_reference TEXT NOT NULL,
  scripture_text TEXT,
  body TEXT NOT NULL,
  reflection TEXT,
  prayer TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
```

## Pages
| Path | Purpose |
|---|---|
| `/` | Today's devotional, with links to previous and next available days |
| `/devotional/:date` | A past devotional |
| `/archive` | Past devotionals, newest first, grouped by month, paginated |
| `/admin/login` | Password form |
| `/admin` | List with Published / Today / Scheduled status, edit and delete |
| `/admin/new` | Single entry form |
| `/admin/bulk` | Bulk entry form |
| `/admin/edit/:id` | Edit form |

## API
Public:
- `GET /api/devotionals/today`
- `GET /api/devotionals/:date` (404 if missing or in the future)
- `GET /api/devotionals?page=` (date, title, scripture reference only)

Admin (session required, except login):
- `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/me`
- `GET /api/admin/devotionals`, `GET /api/admin/devotionals/:id`
- `POST /api/admin/devotionals`
- `POST /api/admin/devotionals/bulk`
- `PUT /api/admin/devotionals/:id`, `DELETE /api/admin/devotionals/:id`

A date already in use returns 409 and names the date.

## Admin authentication
- Single admin, no users table, no sign-up.
- `ADMIN_PASSWORD` is a Worker secret (`.dev.vars` locally, gitignored). It must be a random password of 20+ characters.
- Compare SHA-256 digests of the submitted and stored password using a timing-safe comparison.
- On success, create a random 32-byte token. Store only its SHA-256 hash in `sessions`, with a 30-day expiry.
- Cookie: `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`.
- Rate limit login by IP with the Workers Rate Limiting binding (5 per 60 seconds).
- One middleware protects every `/api/admin/*` route except login. Reject state-changing requests whose `Origin` does not match the site.
- The React route guard is for convenience only. The API is the real protection.

## Bulk entry
- Starts with one entry card. "Add another" appends a card with its date set to the previous card's date + 1.
- Each card: date, title, Read, Key verse, Devotion, Reflect (required), Pray, remove button.
- Maximum 31 entries per submission.
- Flag duplicate dates before submitting. The server checks again, both within the batch and against the database.
- All or nothing: insert with `db.batch()`. If any entry fails, save none and show which one failed and why.
- Auto-save the unsent form to `localStorage`, so pasted text survives a refresh or an expired session. Clear it only after a successful save.

## Config
- Static assets: `not_found_handling = "single-page-application"`, and `/api/*` runs the Worker first.
- D1 binding name: `DB`.

## Working rules
- Build one phase at a time. Stop after each and tell me how to check it.
- Run the type check and tests before saying a phase is done.
- Commit after each working phase.
- Never commit secrets.
- Do not run remote migrations or deploy without asking me.
