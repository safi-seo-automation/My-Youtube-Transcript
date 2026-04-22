-- Initial Schema for YouTube Transcript Scraper
-- Phase 1.3: Database Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Channels table
CREATE TABLE channels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    channel_url TEXT NOT NULL,
    channel_name TEXT NOT NULL,
    cron_schedule TEXT DEFAULT 'daily',
    is_active BOOLEAN DEFAULT true,
    last_scraped_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Videos table
CREATE TABLE videos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    channel_id UUID NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
    video_id TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    published_at DATE,
    thumbnail_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transcripts table
CREATE TABLE transcripts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    video_id UUID NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    language TEXT DEFAULT 'en',
    full_text TEXT,
    segments JSONB,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Scrape jobs table
CREATE TABLE scrape_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    channel_id UUID NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
    job_type TEXT NOT NULL CHECK (job_type IN ('scheduled', 'date_range')),
    date_from DATE,
    date_to DATE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed')),
    videos_found INTEGER DEFAULT 0,
    videos_scraped INTEGER DEFAULT 0,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- Indexes for performance
CREATE INDEX idx_channels_user_id ON channels(user_id);
CREATE INDEX idx_videos_channel_id ON videos(channel_id);
CREATE INDEX idx_videos_published_at ON videos(published_at DESC);
CREATE INDEX idx_transcripts_user_id ON transcripts(user_id);
CREATE INDEX idx_transcripts_video_id ON transcripts(video_id);
CREATE INDEX idx_transcripts_full_text ON transcripts USING gin(to_tsvector('english', full_text));
CREATE INDEX idx_scrape_jobs_user_id ON scrape_jobs(user_id);
CREATE INDEX idx_scrape_jobs_channel_id ON scrape_jobs(channel_id);
CREATE INDEX idx_scrape_jobs_status ON scrape_jobs(status);
CREATE INDEX idx_scrape_jobs_created_at ON scrape_jobs(created_at DESC);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for channels updated_at
CREATE TRIGGER update_channels_updated_at
    BEFORE UPDATE ON channels
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE transcripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE scrape_jobs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for channels
CREATE POLICY "Users can select their own channels" ON channels
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own channels" ON channels
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own channels" ON channels
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own channels" ON channels
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for videos (users can only see videos from their channels)
CREATE POLICY "Users can select videos from their channels" ON videos
    FOR SELECT USING (
        channel_id IN (SELECT id FROM channels WHERE user_id = auth.uid())
    );

CREATE POLICY "Users can insert videos for their channels" ON videos
    FOR INSERT WITH CHECK (
        channel_id IN (SELECT id FROM channels WHERE user_id = auth.uid())
    );

-- RLS Policies for transcripts
CREATE POLICY "Users can select their own transcripts" ON transcripts
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own transcripts" ON transcripts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own transcripts" ON transcripts
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own transcripts" ON transcripts
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for scrape_jobs
CREATE POLICY "Users can select their own jobs" ON scrape_jobs
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own jobs" ON scrape_jobs
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own jobs" ON scrape_jobs
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own jobs" ON scrape_jobs
    FOR DELETE USING (auth.uid() = user_id);

-- Enable Supabase Realtime for scrape_jobs
ALTER PUBLICATION supabase_realtime ADD TABLE scrape_jobs;