import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { createServerClient } from '@/lib/supabase/server'
import TranscriptViewer from '@/components/TranscriptViewer'
import type { Channel, Transcript, TranscriptSegment, Video } from '@/lib/types'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function TranscriptPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createServerClient()

  const { data } = await supabase
    .from('transcripts')
    .select('*, videos(*, channels(id, channel_name))')
    .eq('id', id)
    .single()

  if (!data) notFound()

  const transcript = {
    ...data,
    segments: (data.segments ?? []) as TranscriptSegment[],
    videos: {
      ...(data.videos as Video & { channels: Pick<Channel, 'id' | 'channel_name'> }),
    },
  } as Transcript & { videos: Video & { channels: Pick<Channel, 'id' | 'channel_name'> } }

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/transcripts"
        className="flex items-center gap-1.5 text-sm text-[#9CA3AF] hover:text-[#6B7280] transition-colors w-fit"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Transcripts
      </Link>

      <TranscriptViewer transcript={transcript} />
    </div>
  )
}
