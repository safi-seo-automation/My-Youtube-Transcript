import { Tv2 } from 'lucide-react'
import { createServerClient } from '@/lib/supabase/server'
import ChannelCard from '@/components/ChannelCard'
import AddChannelDialog from '@/components/AddChannelDialog'
import EmptyState from '@/components/EmptyState'
import type { Channel } from '@/lib/types'

export default async function ChannelsPage() {
  const supabase = await createServerClient()
  const { data: channels } = await supabase
    .from('channels')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Channels</h1>
          <p className="text-sm text-[#6B7280] mt-1">Manage the YouTube channels you want to scrape</p>
        </div>
        <AddChannelDialog />
      </div>

      {!channels || channels.length === 0 ? (
        <EmptyState
          icon={Tv2}
          title="No channels yet"
          description="Add a YouTube channel to start scraping transcripts automatically or on demand."
          action={{ label: 'Add your first channel', href: '#' }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {channels.map((channel) => (
            <ChannelCard key={channel.id} channel={channel as Channel} />
          ))}
        </div>
      )}
    </div>
  )
}
