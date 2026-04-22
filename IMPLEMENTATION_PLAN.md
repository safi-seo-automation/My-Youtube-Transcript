# YouTube Transcript Scraper — Full Implementation Plan

## Context

Greenfield SaaS project. Only `PLAN.md` exists — no code, no git repo, no configs. The goal is to build a multi-user web app that tracks YouTube channels, scrapes video transcripts on demand or on a schedule, and lets users browse/search/download them.

**Stack:** Next.js (frontend) + Supabase (auth/DB/realtime) + Python worker (scraping)

---

## Phase 1 — Project Setup & Foundation

### Step 1.1: Initialize Git
- Run `git init`, create `.gitignore` (node_modules, .next, .env, __pycache__, .venv, dist, .vercel)

### Step 1.2: Environment Template
- Create `.env.example` with `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `WORKER_POLL_INTERVAL`

### Step 1.3: Database Schema
- **File:** `supabase/migrations/001_initial_schema.sql`
- Tables: `channels`, `videos`, `transcripts`, `scrape_jobs`
  - `channels`: id, user_id, channel_url, channel_name, cron_schedule, is_active, last_scraped_at, created_at, updated_at
  - `videos`: id, channel_id, video_id (unique), title, published_at, thumbnail_url, created_at
  - `transcripts`: id, video_id, user_id, language, full_text, segments (jsonb), status (pending/completed/failed), error_message, created_at
  - `scrape_jobs`: id, user_id, channel_id, job_type (scheduled/date_range), date_from, date_to, status (pending/in_progress/completed/failed), videos_found, videos_scraped, error_message, created_at, completed_at
- Indexes: user_id lookups, published_at, full-text GIN index on transcripts.full_text
- RLS policies: users see/manage only their own data across all tables
- `updated_at` trigger on channels
- Enable Supabase Realtime publication on `scrape_jobs`

### Step 1.4: Initialize Next.js Frontend
- `npx create-next-app@latest frontend/ --typescript --tailwind --eslint --app`
- Install: `@supabase/supabase-js @supabase/ssr lucide-react date-fns react-hot-toast clsx tailwind-merge`

### Step 1.5: Initialize Python Worker
- **Files:** `worker/requirements.txt`, `worker/config.py`, `worker/Dockerfile`
- Dependencies: `supabase`, `scrapetube`, `youtube-transcript-api`, `apscheduler`, `fastapi`, `uvicorn`, `python-dotenv`, `httpx`

### Step 1.6: Supabase Client Utilities
- `frontend/lib/supabase/client.ts` — `createBrowserClient()` for Client Components
- `frontend/lib/supabase/server.ts` — `createServerClient()` for Server Components / Actions
- `frontend/lib/supabase/middleware.ts` — session refresh helper `updateSession()`
- `frontend/middleware.ts` — root middleware: calls `updateSession()`, redirects unauthenticated users to `/login`

**Verification:** `npm run dev` starts; navigating to `/dashboard` redirects to `/login`

---

## Phase 2 — Authentication

### Step 2.1: Enable Auth in Supabase Dashboard
- Enable Email + Google OAuth providers in the Supabase dashboard

### Step 2.2: Auth Server Actions
- **File:** `frontend/app/auth/actions.ts`
- Functions: `login()`, `signup()`, `logout()`, `forgotPassword()`, `signInWithGoogle()`

### Step 2.3: OAuth Callback Route
- **File:** `frontend/app/auth/callback/route.ts`
- Exchanges auth code for session → redirects to `/dashboard`

### Step 2.4–2.6: Auth Pages
- `frontend/app/login/page.tsx` — email/password form + Google OAuth button + links to signup/forgot-password
- `frontend/app/signup/page.tsx` — email/password/confirm-password form
- `frontend/app/forgot-password/page.tsx` — email input → sends reset link

### Step 2.7: useUser Hook
- **File:** `frontend/lib/hooks/useUser.ts`
- Client hook: `getUser()` + `onAuthStateChange` listener

**Verification:** Full signup → login → logout → protected route redirect flow works

---

## Phase 3 — Core Frontend Shell

### Step 3.1: Root Layout
- **File:** `frontend/app/layout.tsx` — Inter font, globals.css, `<Toaster>` from react-hot-toast

### Step 3.2: Landing Page
- **File:** `frontend/app/page.tsx` — Hero + feature highlights + CTA buttons (signup/login). Redirects to `/dashboard` if already logged in.

### Step 3.3: Navbar Component
- **File:** `frontend/components/Navbar.tsx`
- Sidebar (desktop) / bottom bar (mobile)
- Links: Dashboard, Channels, Scrape, Transcripts, Jobs + logout
- Active state via `usePathname()`

### Step 3.4: Protected Route Group Layout
- **File:** `frontend/app/(protected)/layout.tsx`
- Server component, verifies auth via `getUser()`, renders `<Navbar>` + `<main>`

### Step 3.5: Dashboard Page Skeleton
- **File:** `frontend/app/(protected)/dashboard/page.tsx`
- Fetches: channel count, transcript count, recent 5 jobs
- Renders: `StatCard` components + recent activity table + quick action buttons
- **File:** `frontend/components/StatCard.tsx`

**Verification:** Authenticated users see sidebar + dashboard with stat cards

---

## Phase 4 — Channel Management

### Step 4.1: TypeScript Types
- **File:** `frontend/lib/types.ts`
- Interfaces: `Channel`, `Video`, `Transcript`, `TranscriptSegment`, `ScrapeJob`

### Step 4.2: Channel Server Actions
- **File:** `frontend/app/(protected)/channels/actions.ts`
- `addChannel()`, `updateChannel()`, `deleteChannel()`, `toggleChannelActive()` — each calls `revalidatePath('/channels')`

### Step 4.3: Channels List Page
- **File:** `frontend/app/(protected)/channels/page.tsx`
- Server component; renders grid of `ChannelCard` + `AddChannelDialog` button

### Step 4.4: ChannelCard Component
- **File:** `frontend/components/ChannelCard.tsx`
- Shows: channel name, URL, cron badge, active toggle, last scraped time, edit/delete buttons

### Step 4.5: Add/Edit Dialogs
- `frontend/components/AddChannelDialog.tsx` — modal form: URL, name, cron_schedule dropdown
- `frontend/components/EditChannelDialog.tsx` — same form pre-populated
- `cron_schedule` options: `every_6h`, `every_12h`, `daily`, `weekly`

**Verification:** Full CRUD works; RLS prevents cross-user data access

---

## Phase 5 — Python Worker Core

### Step 5.1: Database Client
- **File:** `worker/database.py` — service_role key (bypasses RLS)
- Functions: `get_pending_jobs()`, `update_job_status()`, `upsert_video()`, `insert_transcript()`, `get_active_channels_due_for_scrape()`, `update_channel_last_scraped()`, `create_scrape_job()`

### Step 5.2: Scraper Module
- **File:** `worker/scraper.py`
- **No API key required** — uses `scrapetube` + `youtube-transcript-api` only

#### `parse_relative_date(text) → datetime | None`
Converts YouTube's relative timestamps (e.g. `"3 days ago"`, `"1 week ago"`) into approximate `datetime` objects.
- Handles units: `second`, `minute`, `hour`, `day`, `week`, `month` (×30 days), `year` (×365 days)
- Also matches `"Streamed X ago"` patterns via fallback regex
- Returns `None` if the text cannot be parsed (caller must skip/log those videos)

#### `fetch_channel_videos(channel_id, start_date, end_date) → list[dict]`
Scans a channel for videos within a date range — **no YouTube Data API key needed**.
- Calls `scrapetube.get_channel(channel_id, sort_by="newest")` (lazy generator, newest-first)
- For each video, reads `publishedTimeText.simpleText` and converts it via `parse_relative_date()`
- **Early-stop strategy:** because results are newest-first, stops iterating once a video is older than `start_date` — avoids scanning the whole channel
- Videos newer than `end_date` are skipped but iteration continues
- Videos with unparseable dates are skipped and counted separately
- Returns list of dicts: `{ video_id, title, published (YYYY-MM-DD), published_text }`

#### `fetch_transcript(video_id) → list[dict]`
- Instantiates `YouTubeTranscriptApi()` and calls `.fetch(video_id)` (instance-based API — old class methods removed in v1.0.3+)
- Iterates `.snippets` to produce `[{ text, start, duration }, ...]`
- Raises `TranscriptsDisabled`, `NoTranscriptFound`, or `VideoUnavailable` — caller handles these

#### `save_transcript(video_info, snippets, output_dir)`
- Sanitises title into a filesystem-safe name (alphanumeric + ` _-`, max 80 chars)
- Writes `{published}_{title_safe}_{video_id}.txt` (plain text, newline-joined)
- Writes `{published}_{title_safe}_{video_id}.json` with full metadata + segments array

### Step 5.3: Data Models
- **File:** `worker/models.py` — dataclasses `VideoInfo`, `TranscriptResult`

### Step 5.4: Job Processor
- **File:** `worker/processor.py`
- `process_job(job)`: in_progress → fetch videos → upsert videos → fetch transcripts → insert transcripts → update progress → completed
- 2s delay between transcript fetches for rate limiting

### Step 5.5: FastAPI Entry Point
- **File:** `worker/main.py`
- APScheduler lifespan; polls `scrape_jobs` every `WORKER_POLL_INTERVAL` seconds
- Endpoints: `GET /health`, `POST /scrape/trigger`

**Verification:** Insert test `scrape_job` → worker picks it up → videos + transcripts appear in DB

---

## Phase 6 — Manual Scraping (Date Range)

> **Scraping approach:** No YouTube Data API key is required. The worker uses `scrapetube` to list channel videos (sorted newest-first) and `youtube-transcript-api` to fetch transcripts. Videos are filtered by approximating their publish date from YouTube's relative-time strings ("3 days ago", etc.).

### Step 6.1: Scrape Page + Actions
- `frontend/app/(protected)/scrape/actions.ts` — `createScrapeJob()`: validates that `date_from < date_to` and max range ≤ 1 year, then inserts a `date_range` job into `scrape_jobs` referencing the channel's `channel_id` (not the URL)
- `frontend/app/(protected)/scrape/page.tsx` — server component; passes channels list to `ScrapeForm`

### Step 6.2: ScrapeForm Component
- **File:** `frontend/components/ScrapeForm.tsx`
- Inputs: channel dropdown (shows name, stores `channel_id`), date-from / date-to date pickers
- Client-side validation: start must be before end
- After submit: renders `JobProgress` component with the new job ID

### Step 6.3: Worker Job Processing for Date-Range Jobs
When the worker picks up a `date_range` job it calls:
1. `fetch_channel_videos(channel_id, date_from, date_to)` — scans newest-first, early-stops when videos fall before `date_from`
2. Upserts each found video into the `videos` table
3. For each video, calls `fetch_transcript(video_id)` with a 2 s inter-request delay
4. Updates `videos_found` and `videos_scraped` counters on the job row in real time
5. Logs skipped videos (unparseable dates) to `scrape_jobs.error_message` as a JSON array

### Step 6.4: JobProgress Component
- **File:** `frontend/components/JobProgress.tsx`
- Polls `scrape_jobs` every 3 s (upgraded to Realtime in Phase 9)
- Shows status badge + progress bar (`videos_scraped / videos_found`)
- Displays a "skipped" count alongside the progress bar so users know about unparseable-date videos
- Stops polling when status is `completed` or `failed`

**Verification:** Select channel → pick dates → submit → worker scans channel newest-first → progress bar fills → transcripts appear in DB

---

## Phase 7 — Transcript Management

### Step 7.1: Transcripts List Page
- **File:** `frontend/app/(protected)/transcripts/page.tsx`
- Full-text search via `textSearch()` on Supabase; channel filter; pagination (20/page)
- Joins: transcripts → videos → channels

### Step 7.2: TranscriptList Component
- **File:** `frontend/components/TranscriptList.tsx`
- Search bar, channel filter dropdown, transcript card grid, pagination controls

### Step 7.3: Single Transcript Page
- **File:** `frontend/app/(protected)/transcripts/[id]/page.tsx`
- Fetches transcript with joined video/channel data; renders `TranscriptViewer`

### Step 7.4: TranscriptViewer Component
- **File:** `frontend/components/TranscriptViewer.tsx`
- Video header (title, channel name, YouTube link)
- Action bar: search within transcript, copy to clipboard, download as `.txt`
- Timestamped segment list with in-transcript search highlighting

### Step 7.5: Utility Functions
- **File:** `frontend/lib/utils.ts`
- `cn()` (clsx + tailwind-merge), `formatDate()`, `formatRelativeTime()`, `truncate()`

**Verification:** Browse → filter → search → view full transcript → copy → download

---

## Phase 8 — Scheduled Scraping

### Step 8.1: Scheduler Module
- **File:** `worker/scheduler.py`
- `check_channels_for_scheduled_scrapes()`: checks `last_scraped_at` + interval, creates `scheduled` jobs for due channels
- Schedule map: `every_6h` → 6h, `every_12h` → 12h, `daily` → 24h, `weekly` → 7d
- Update `worker/main.py`: add as second APScheduler job (runs every 5 minutes)

### Step 8.2: Jobs History Page
- **File:** `frontend/app/(protected)/jobs/page.tsx`
- Fetches last 50 jobs with channel names; renders `JobsTable`

### Step 8.3: JobsTable Component
- **File:** `frontend/components/JobsTable.tsx`
- Columns: Channel, Type, Status (color badge), Videos Found/Scraped, Created, Completed, Actions
- "Re-run" button for failed jobs

### Step 8.4: Re-run Action
- **File:** `frontend/app/(protected)/jobs/actions.ts`
- `rerunJob(jobId)`: copies original job params into a new `pending` job

**Verification:** Channel with past `last_scraped_at` → worker auto-creates scheduled job → appears on /jobs

---

## Phase 9 — Realtime Updates

### Step 9.1: Upgrade JobProgress to Realtime
- **Modify:** `frontend/components/JobProgress.tsx`
- Replace `setInterval` polling with `supabase.channel().on('postgres_changes', ...)` filtered by `id=eq.{jobId}`

### Step 9.2: Realtime Dashboard Feed
- **File:** `frontend/components/RealtimeJobsFeed.tsx`
- Subscribes to all `scrape_jobs` INSERT/UPDATE events
- Live-updates the dashboard activity list without page refresh

### Step 9.3: (Optional) Realtime Jobs Page
- Add realtime listener to the jobs table so statuses update live

**Verification:** Progress bar updates via WebSocket; confirm in DevTools Network tab

---

## Phase 10 — Polish & Deployment

### Step 10.1: Loading & Error States
- `loading.tsx` for each protected route — skeleton pulse animations
- `error.tsx` for each protected route — error message + retry button
- `frontend/components/EmptyState.tsx` — icon + message + optional CTA link
- `frontend/app/not-found.tsx`, `frontend/app/global-error.tsx`

### Step 10.2: Worker Rate Limiting
- `fetch_transcript_with_retry()` — exponential backoff, 3 retries, base 2s delay
- Processing lock (`threading.Lock`) to prevent concurrent job processing

### Step 10.3: Input Validation
- Channel URL regex: `youtube.com/@handle` or `youtube.com/channel/ID`
- Date range: `from < to`, max 1 year in the past
- Duplicate channel check per user before insert

### Step 10.4: Deployment
- **Frontend → Vercel:** set root to `frontend/`, add env vars, deploy
- **Worker → Railway/Render:** set root to `worker/`, Dockerfile auto-detected, add env vars
- Files: `frontend/vercel.json`, `worker/render.yaml`

### Step 10.5: Global Error Pages
- 404 page, global error boundary

**Verification:** Full E2E test: signup → add channel → trigger scrape → view transcript → download → scheduled scrape runs

---

## Complete File Manifest (~55 files)

```
First-App/
├── .gitignore
├── .env.example
├── PLAN.md
├── IMPLEMENTATION_PLAN.md
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
├── frontend/
│   ├── middleware.ts
│   ├── vercel.json
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── not-found.tsx
│   │   ├── global-error.tsx
│   │   ├── auth/
│   │   │   ├── actions.ts
│   │   │   └── callback/route.ts
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   ├── forgot-password/page.tsx
│   │   └── (protected)/
│   │       ├── layout.tsx
│   │       ├── dashboard/page.tsx, loading.tsx, error.tsx
│   │       ├── channels/page.tsx, actions.ts, loading.tsx, error.tsx
│   │       ├── scrape/page.tsx, actions.ts, loading.tsx, error.tsx
│   │       ├── transcripts/page.tsx, [id]/page.tsx, loading.tsx, error.tsx
│   │       └── jobs/page.tsx, actions.ts, loading.tsx, error.tsx
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── StatCard.tsx
│   │   ├── EmptyState.tsx
│   │   ├── ChannelCard.tsx
│   │   ├── AddChannelDialog.tsx
│   │   ├── EditChannelDialog.tsx
│   │   ├── ScrapeForm.tsx
│   │   ├── DateRangePicker.tsx
│   │   ├── JobProgress.tsx
│   │   ├── JobsTable.tsx
│   │   ├── TranscriptList.tsx
│   │   ├── TranscriptViewer.tsx
│   │   └── RealtimeJobsFeed.tsx
│   └── lib/
│       ├── types.ts
│       ├── utils.ts
│       ├── hooks/
│       │   └── useUser.ts
│       └── supabase/
│           ├── client.ts
│           ├── server.ts
│           └── middleware.ts
└── worker/
    ├── main.py
    ├── scraper.py
    ├── processor.py
    ├── scheduler.py
    ├── database.py
    ├── models.py
    ├── config.py
    ├── requirements.txt
    ├── Dockerfile
    └── render.yaml
```

---

## Phase Dependency Graph

```
Phase 1 (Foundation) ──┬──────────────────────► Phase 5 (Worker Core)
                       │                              │
                       ▼                              │
                 Phase 2 (Auth)                       │
                       │                              │
                       ▼                              │
                 Phase 3 (Shell)                      │
                       │                              │
                       ▼                              │
                 Phase 4 (Channels) ──────────────────┤
                       │                              │
                       ▼                              ▼
                 Phase 6 (Manual Scraping) ◄──────────┘
                       │
                       ▼
                 Phase 7 (Transcripts)
                       │
                       ▼
                 Phase 8 (Scheduled Scraping)
                       │
                       ▼
                 Phase 9 (Realtime)
                       │
                       ▼
                 Phase 10 (Polish & Deploy)
```

> Phases 1–4 (frontend) and Phase 5 (worker) can be developed in parallel. They converge at Phase 6.

---

## Key Library APIs (Current Versions)

| Library | Version | Key API |
|---|---|---|
| `youtube-transcript-api` | 1.0.3+ | `YouTubeTranscriptApi().fetch(video_id)` — instance-based (old class methods removed) |
| `scrapetube` | 2.6.0 | `scrapetube.get_channel(channel_id, sort_by="newest")` — pass bare channel ID, not full URL |
| `@supabase/ssr` | latest | `createBrowserClient()` / `createServerClient()` — replaces deprecated `auth-helpers-nextjs` |
| `apscheduler` | 3.x | `AsyncIOScheduler` with `add_job(func, 'interval', seconds=N)` |

---

## Reference Implementation — Standalone Channel Transcript Scraper

> This is the canonical reference script (`worker/scraper_standalone.py`) that the scraper module is derived from.  
> Run it directly for one-off channel scans without the full web app.

```
pip install scrapetube youtube-transcript-api
```

**Configuration block** (top of file):

```python
CHANNEL_ID = "UC2ojq-nuP8ceeHqiroeKhBA"   # bare channel ID
START_DATE = "2026-03-18"                   # YYYY-MM-DD, inclusive
END_DATE   = "2026-03-25"                   # YYYY-MM-DD, inclusive
OUTPUT_DIR = "transcripts"                  # relative output folder
```

**Execution flow:**

1. `get_videos_from_channel(channel_id, start_date, end_date)`  
   - Iterates `scrapetube.get_channel(channel_id, sort_by="newest")`  
   - Parses `publishedTimeText.simpleText` via `parse_relative_date()`  
   - Skips videos that are too recent; **stops early** when a video predates `start_date`  
   - Prints `✅ in-range`, `⏭️ too recent / unparseable`, `⏹️ older than range` for each video

2. For each in-range video, calls `extract_transcript(video_id)`  
   - Uses `YouTubeTranscriptApi().fetch(video_id)` and reads `.snippets`

3. `save_transcript(video_info, snippets, output_dir)`  
   - Saves `{date}_{safe_title}_{video_id}.txt` and `.json` side-by-side  
   - JSON includes `video_id`, `title`, `published`, `segments[]`, and `full_text`

4. Prints the full transcript to stdout after each successful save

5. Prints a summary: total / succeeded / failed, with URLs for failed videos

**Known limitation:** `publishedTimeText` is a relative string (e.g. "3 days ago"), so the inferred date is approximate (±1 day for recent videos, larger drift for months/years). For production use the worker can store the precise `published_at` from the YouTube Data API if accuracy is critical.
