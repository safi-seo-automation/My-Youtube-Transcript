# YouTube Transcript Scraper — Final Plan

## Overview

A multi-user SaaS web app that allows users to:

- Track YouTube channels
- Automatically scrape transcripts of new videos on a user-defined schedule
- Scrape all video transcripts within a specific date range
- Browse, search, and download saved transcripts

---

## Tech Stack

| Layer            | Technology                          |
| ---------------- | ----------------------------------- |
| **Frontend**     | Next.js (React) — hosted on Supabase / Vercel |
| **Auth**         | Supabase Auth (email/password, OAuth) |
| **Database**     | Supabase (PostgreSQL)               |
| **Realtime**     | Supabase Realtime (live status updates) |
| **API Layer**    | Supabase Edge Functions (Deno/TS) for lightweight endpoints |
| **Python Worker** | Separate Python service (deployed on Railway/Render/Fly.io) triggered by cron or Supabase webhooks |
| **Scraping**     | `scrapetube` (channel video listing) + `youtube-transcript-api` (transcript extraction) |

---

## Database Schema (Supabase / PostgreSQL)

### `users` (managed by Supabase Auth)

Supabase handles this automatically via `auth.users`.

### `channels`

| Column         | Type        | Description                          |
| -------------- | ----------- | ------------------------------------ |
| id             | uuid (PK)   | Auto-generated                       |
| user_id        | uuid (FK)   | References auth.users                |
| channel_url    | text        | YouTube channel URL                  |
| channel_name   | text        | Display name (auto-fetched)         
|
| cron_schedule  | text        | User-defined schedule (e.g., "every 6h", "daily") |
| is_active      | boolean     | Enable/disable auto-scraping         |
| created_at     | timestamptz | Auto-generated                       |
| updated_at     | timestamptz | Auto-updated                         |

### `videos`

| Column         | Type        | Description                          |
| -------------- | ----------- | ------------------------------------ |
| id             | uuid (PK)   | Auto-generated                       |
| channel_id     | uuid (FK)   | References channels                  |
| video_id       | text        | YouTube video ID (unique)            |
| title          | text        | Video title                          |
| published_at   | timestamptz | Video publish date                   |
| thumbnail_url  | text        | Video thumbnail                      |
| created_at     | timestamptz | Auto-generated                       |

### `transcripts`

| Column         | Type        | Description                          |
| -------------- | ----------- | ------------------------------------ |
| id             | uuid (PK)   | Auto-generated                       |
| video_id       | uuid (FK)   | References videos                    |
| user_id        | uuid (FK)   | References auth.users                |
| language       | text        | Transcript language code (e.g., "en") |
| full_text      | text        | Complete transcript as plain text    |
| segments       | jsonb       | Timestamped segments array           |
| status         | text        | "pending", "completed", "failed"     |
| error_message  | text        | Error details if failed              |
| created_at     | timestamptz | Auto-generated                       |

### `scrape_jobs`

| Column         | Type        | Description                          |
| -------------- | ----------- | ------------------------------------ |
| id             | uuid (PK)   | Auto-generated                       |
| user_id        | uuid (FK)   | References auth.users                |
| channel_id     | uuid (FK)   | References channels                  |
| job_type       | text        | "scheduled" or "date_range"          |
| date_from      | date        | Start date (for date range scrapes)  |
| date_to        | date        | End date (for date range scrapes)    |
| status         | text        | "pending", "in_progress", "completed", "failed" |
| videos_found   | int         | Number of videos found               |
| videos_scraped | int         | Number of transcripts scraped        |
| created_at     | timestamptz | Auto-generated                       |
| completed_at   | timestamptz | When the job finished                |

---

## App Pages & Features

### 1. Auth Pages

- `/login` — email/password + Google OAuth
- `/signup` — registration
- `/forgot-password` — password reset

### 2. Dashboard (`/dashboard`)

- Overview stats: total channels tracked, total transcripts, recent activity
- List of recent scrape jobs with status
- Quick action buttons: "Add Channel", "Date Range Scrape"

### 3. Channels (`/channels`)

- List all tracked channels with status (active/paused)
- Add new channel: paste URL, set cron schedule (dropdown: every 6h, 12h, daily, weekly)
- Edit/delete channels
- Toggle active/inactive

### 4. Date Range Scrape (`/scrape`)

- Select a tracked channel (or paste a new channel URL)
- Pick date range (date picker: from → to)
- Start scrape → shows progress in real-time
- Lists all videos found in range with scrape status

### 5. Transcripts (`/transcripts`)

- Browse all saved transcripts
- Filter by channel, date, language
- Search across transcript text
- View full transcript with timestamps
- Download as `.txt` file
- Copy to clipboard

### 6. Scrape Jobs (`/jobs`)

- History of all scrape jobs (scheduled + manual)
- Status, progress, error details
- Re-run failed jobs

---

## Python Worker — How It Works

The Python worker is a standalone service that:

1. **Polls** the `scrape_jobs` table for pending jobs (or is triggered via webhook)
2. **Fetches** video list from the channel using `scrapetube`
3. **Filters** videos by date range (if date_range job) or picks latest (if scheduled job)
4. **Scrapes** transcripts using `youtube-transcript-api`
5. **Writes** results back to Supabase (`videos` + `transcripts` tables)
6. **Updates** job status in real-time

### Worker Endpoints

```
POST /scrape/channel      — Scrape latest video from a channel
POST /scrape/date-range   — Scrape all videos in a date range
GET  /health              — Health check
```

### Cron Behavior

- The worker runs a cron loop internally (APScheduler)
- Every minute, it checks `channels` table for channels due for scraping
- Compares `cron_schedule` against last scrape time
- Creates a `scrape_job` and processes it

---

## Flow Diagrams

### Scheduled Scrape Flow

```
[Cron Tick] → Worker checks channels table
  → Finds channels due for scrape
  → Creates scrape_job (status: pending)
  → Fetches latest video via scrapetube
  → Checks if video already exists in DB
  → If new: scrapes transcript → saves to DB
  → Updates scrape_job (status: completed)
  → Supabase Realtime pushes update to frontend
```

### Date Range Scrape Flow

```
[User clicks "Scrape"] → Frontend creates scrape_job in Supabase
  → Worker picks up pending job
  → Fetches all videos from channel via scrapetube
  → Filters by date_from / date_to
  → For each video: scrape transcript → save to DB
  → Updates progress in real-time (videos_scraped count)
  → Updates scrape_job (status: completed)
```

---

## Project Structure

```
First-App/
├── frontend/                   # Next.js app
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx            # Landing page
│   │   ├── login/
│   │   ├── signup/
│   │   ├── dashboard/
│   │   ├── channels/
│   │   ├── scrape/
│   │   ├── transcripts/
│   │   └── jobs/
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── ChannelCard.tsx
│   │   ├── TranscriptViewer.tsx
│   │   ├── DateRangePicker.tsx
│   │   ├── JobStatus.tsx
│   │   └── ...
│   ├── lib/
│   │   ├── supabase.ts         # Supabase client
│   │   └── utils.ts
│   ├── package.json
│   └── next.config.js
│
├── worker/                     # Python scraping worker
│   ├── main.py                 # Entry point + scheduler
│   ├── scraper.py              # scrapetube + youtube-transcript-api logic
│   ├── database.py             # Supabase client (supabase-py)
│   ├── models.py               # Data models
│   ├── config.py               # Environment variables
│   ├── requirements.txt
│   └── Dockerfile
│
├── supabase/
│   └── migrations/             # SQL migration files
│       └── 001_initial_schema.sql
│
├── PLAN.md                     # This file
└── .env.example                # Environment variables template
```

---

## Environment Variables

```env
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Worker (Python)
WORKER_POLL_INTERVAL=60        # seconds between job checks
```

---

## Implementation Order

### Phase 1 — Foundation
1. Set up Supabase project (DB schema, auth, RLS policies)
2. Initialize Next.js frontend with Supabase Auth
3. Build the Python worker with basic scraping

### Phase 2 — Core Features
4. Dashboard page
5. Channel management (add/edit/delete/toggle)
6. Manual date range scrape with progress tracking
7. Transcript viewer + search + download

### Phase 3 — Scheduling
8. Cron scheduler in Python worker
9. Scrape job history page
10. Supabase Realtime for live status updates

### Phase 4 — Polish
11. Error handling and retry logic
12. Rate limiting (YouTube may throttle)
13. UI polish, loading states, empty states
14. Deploy frontend (Vercel) + worker (Railway/Render/Fly.io)

---

## Considerations

- **YouTube Rate Limits**: `youtube-transcript-api` can get throttled. Add delays between requests and retry logic.
- **Videos Without Transcripts**: Some videos have no captions. Handle gracefully with clear error messages.
- **Language Support**: `youtube-transcript-api` supports multiple languages. Let users pick preferred language.
- **RLS Policies**: Supabase Row Level Security ensures users can only see their own data.
- **Cost**: Supabase free tier (500MB DB, 50k auth users). Worker hosting ~$5-7/month on Railway/Render.
