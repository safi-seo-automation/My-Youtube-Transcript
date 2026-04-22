export type CronSchedule = 'every_6h' | 'every_12h' | 'daily' | 'weekly'
export type JobStatus = 'pending' | 'in_progress' | 'completed' | 'failed'
export type TranscriptStatus = 'pending' | 'completed' | 'failed'
export type JobType = 'scheduled' | 'date_range' | 'single_video'

export interface Channel {
  id: string
  user_id: string
  channel_url: string
  channel_name: string
  cron_schedule: CronSchedule | null
  is_active: boolean
  last_scraped_at: string | null
  created_at: string
  updated_at: string
}

export interface Video {
  id: string
  channel_id: string
  video_id: string
  title: string
  published_at: string
  thumbnail_url: string | null
  created_at: string
}

export interface TranscriptSegment {
  text: string
  start: number
  duration: number
}

export interface Transcript {
  id: string
  video_id: string
  user_id: string
  language: string
  full_text: string
  segments: TranscriptSegment[]
  status: TranscriptStatus
  error_message: string | null
  created_at: string
}

export interface ScrapeJob {
  id: string
  user_id: string
  channel_id: string | null
  job_type: JobType
  date_from: string | null
  date_to: string | null
  video_url: string | null
  status: JobStatus
  videos_found: number | null
  videos_scraped: number | null
  error_message: string | null
  created_at: string
  completed_at: string | null
}

export const CRON_SCHEDULE_LABELS: Record<CronSchedule, string> = {
  every_6h: 'Every 6 hours',
  every_12h: 'Every 12 hours',
  daily: 'Daily',
  weekly: 'Weekly',
}
