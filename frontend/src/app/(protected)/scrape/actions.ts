'use server'

import { revalidatePath } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'

function extractYouTubeVideoId(url: string): string | null {
  try {
    const u = new URL(url)
    // youtu.be/VIDEO_ID
    if (u.hostname === 'youtu.be') return u.pathname.slice(1).split('?')[0] || null
    // youtube.com/watch?v=VIDEO_ID
    if (u.searchParams.get('v')) return u.searchParams.get('v')
    // youtube.com/shorts/VIDEO_ID or /embed/VIDEO_ID or /v/VIDEO_ID
    const match = u.pathname.match(/\/(shorts|embed|v)\/([^/?&]+)/)
    if (match) return match[2]
    return null
  } catch {
    return null
  }
}

export async function createScrapeJob(
  formData: FormData
): Promise<{ error: string } | { jobId: string }> {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const mode = formData.get('mode') as string // 'channel' | 'video'

  if (mode === 'video') {
    const video_url = (formData.get('video_url') as string)?.trim()
    if (!video_url) return { error: 'Please enter a video URL' }

    const videoId = extractYouTubeVideoId(video_url)
    if (!videoId) return { error: 'Could not extract a video ID from that URL' }

    const { data, error } = await supabase
      .from('scrape_jobs')
      .insert({
        user_id: user.id,
        channel_id: null,
        job_type: 'single_video',
        video_url: `https://www.youtube.com/watch?v=${videoId}`,
        status: 'pending',
      })
      .select('id')
      .single()

    if (error) return { error: error.message }
    revalidatePath('/scrape')
    revalidatePath('/jobs')
    return { jobId: data.id }
  }

  // mode === 'channel'
  const channel_id = formData.get('channel_id') as string
  const date_from = formData.get('date_from') as string
  const date_to = formData.get('date_to') as string

  if (!channel_id) return { error: 'Please select a channel' }
  if (!date_from || !date_to) return { error: 'Please select a date range' }

  const from = new Date(date_from)
  const to = new Date(date_to)

  if (from > to) return { error: 'Start date cannot be after end date' }

  const diffDays = (to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)
  if (diffDays > 365) return { error: 'Date range cannot exceed 1 year' }

  const { data, error } = await supabase
    .from('scrape_jobs')
    .insert({
      user_id: user.id,
      channel_id,
      job_type: 'date_range',
      date_from,
      date_to,
      status: 'pending',
    })
    .select('id')
    .single()

  if (error) return { error: error.message }

  revalidatePath('/scrape')
  revalidatePath('/jobs')
  return { jobId: data.id }
}
