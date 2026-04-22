import { Tv2 } from 'lucide-react'
import { createServerClient } from '@/lib/supabase/server'
import ScrapeForm from '@/components/ScrapeForm'
import EmptyState from '@/components/EmptyState'

export default async function ScrapePage() {
  const supabase = await createServerClient()
  const { data: channels } = await supabase
    .from('channels')
    .select('id, channel_name')
    .eq('is_active', true)
    .order('channel_name')

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Manual Scrape</h1>
        <p className="text-sm text-[#6B7280] mt-1">Fetch transcripts for a specific date range</p>
      </div>

      {!channels || channels.length === 0 ? (
        <EmptyState
          icon={Tv2}
          title="No active channels"
          description="You need at least one active channel before you can run a manual scrape."
          action={{ label: 'Go to Channels', href: '/channels' }}
        />
      ) : (
        <ScrapeForm channels={channels} />
      )}
    </div>
  )
}
