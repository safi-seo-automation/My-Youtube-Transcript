-- Allow single-video jobs that aren't tied to a channel

-- Make channel_id nullable in scrape_jobs
ALTER TABLE scrape_jobs ALTER COLUMN channel_id DROP NOT NULL;

-- Add video_url column for single-video jobs
ALTER TABLE scrape_jobs ADD COLUMN IF NOT EXISTS video_url TEXT;

-- Expand job_type check to include single_video
ALTER TABLE scrape_jobs DROP CONSTRAINT IF EXISTS scrape_jobs_job_type_check;
ALTER TABLE scrape_jobs ADD CONSTRAINT scrape_jobs_job_type_check
    CHECK (job_type IN ('scheduled', 'date_range', 'single_video'));

-- Make channel_id nullable in videos (single-video scrapes have no channel)
ALTER TABLE videos ALTER COLUMN channel_id DROP NOT NULL;

-- Add user_id to videos so single-video scrapes can still apply RLS
ALTER TABLE videos ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Fix videos RLS to cover both channel-linked and channelless videos
DROP POLICY IF EXISTS "Users can select videos from their channels" ON videos;
CREATE POLICY "Users can select videos from their channels" ON videos
    FOR SELECT USING (
        (channel_id IS NOT NULL AND channel_id IN (SELECT id FROM channels WHERE user_id = auth.uid()))
        OR (channel_id IS NULL AND user_id = auth.uid())
    );

DROP POLICY IF EXISTS "Users can insert videos for their channels" ON videos;
CREATE POLICY "Users can insert videos for their channels" ON videos
    FOR INSERT WITH CHECK (
        (channel_id IS NOT NULL AND channel_id IN (SELECT id FROM channels WHERE user_id = auth.uid()))
        OR (channel_id IS NULL AND user_id = auth.uid())
    );
