import { createServerClient } from '@/lib/supabase/server'
import JobsTable from '@/components/JobsTable'
import type { Channel, ScrapeJob } from '@/lib/types'

export default async function JobsPage() {
  const supabase = await createServerClient()

  const { data: jobs } = await supabase
    .from('scrape_jobs')
    .select('*, channels(channel_name)')
    .order('created_at', { ascending: false })
    .limit(50)

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Jobs</h1>
        <p className="text-sm text-[#6B7280] mt-1">History of all scrape jobs</p>
      </div>

      <JobsTable
        jobs={(jobs ?? []) as Array<ScrapeJob & { channels: Pick<Channel, 'channel_name'> | null }>}
      />
    </div>
  )
}
