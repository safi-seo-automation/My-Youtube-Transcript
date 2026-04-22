import { createServerClient } from '@/lib/supabase/server'
import TranscriptList from '@/components/TranscriptList'
import type { Channel, Transcript, Video } from '@/lib/types'

interface PageProps {
  searchParams: Promise<{ search?: string; channel?: string; page?: string }>
}

const PAGE_SIZE = 20

export default async function TranscriptsPage({ searchParams }: PageProps) {
  const { search = '', channel = '', page = '1' } = await searchParams
  const currentPage = Math.max(1, parseInt(page))
  const from = (currentPage - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  const supabase = await createServerClient()

  let query = supabase
    .from('transcripts')
    .select(
      `id, created_at, status, language, video_id, user_id, full_text, segments, error_message,
       videos!inner(id, video_id, title, published_at, thumbnail_url, channel_id, created_at,
         channels(id, channel_name))`,
      { count: 'exact' }
    )
    .eq('status', 'completed')
    .order('created_at', { ascending: false })
    .range(from, to)

  if (search) query = query.textSearch('full_text', search, { type: 'websearch' })
  if (channel) query = query.eq('videos.channels.id', channel)

  const [{ data: transcripts, count }, { data: channels }] = await Promise.all([
    query,
    supabase.from('channels').select('id, channel_name').order('channel_name'),
  ])

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Transcripts</h1>
        <p className="text-sm text-[#6B7280] mt-1">Browse, search, and download your transcripts</p>
      </div>

      <TranscriptList
        transcripts={(transcripts ?? []) as Array<Transcript & { videos: Video & { channels: Pick<Channel, 'id' | 'channel_name'> } }>}
        channels={(channels ?? []) as Pick<Channel, 'id' | 'channel_name'>[]}
        totalCount={count ?? 0}
        currentPage={currentPage}
        searchQuery={search}
        channelFilter={channel}
      />
    </div>
  )
}
