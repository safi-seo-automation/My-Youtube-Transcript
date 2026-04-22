import { createServerClient } from '@/lib/supabase/server'
import StatCard from '@/components/StatCard'
import RealtimeJobsFeed from '@/components/RealtimeJobsFeed'
import { Tv2, FileText, Activity, Plus, Play, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import type { ScrapeJob } from '@/lib/types'

export default async function DashboardPage() {
  const supabase = await createServerClient()

  const [
    { count: channelsCount },
    { count: transcriptsCount },
    { data: recentJobs },
  ] = await Promise.all([
    supabase.from('channels').select('*', { count: 'exact', head: true }),
    supabase.from('transcripts').select('*', { count: 'exact', head: true }),
    supabase.from('scrape_jobs')
      .select('id, channel_id, job_type, status, created_at, videos_found, videos_scraped')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  const activeJobsCount = recentJobs?.filter(
    (j) => j.status === 'in_progress' || j.status === 'pending'
  ).length ?? 0

  return (
    <div className="flex flex-col gap-4">
      {/* Page title */}
      <div className="mb-2">
        <h1 className="text-2xl font-bold text-[#111827]">Overview</h1>
        <p className="text-sm text-[#6B7280] mt-0.5">Your transcript workspace at a glance</p>
      </div>

      {/* Bento grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 auto-rows-min">

        {/* Welcome hero card — peach, col-span-5 */}
        <div className="md:col-span-5 bg-[#FAD4C0] rounded-2xl p-6 flex flex-col justify-between min-h-[160px]">
          <div>
            <p className="text-xs font-semibold text-[#C4724A] uppercase tracking-wider mb-2">Transcript Proxy</p>
            <h2 className="text-3xl font-bold text-[#3D1A0A] leading-tight">
              {channelsCount ?? 0}
              <span className="text-lg font-medium text-[#7C4A2D] ml-2">channels tracked</span>
            </h2>
            <p className="text-sm text-[#8C5040] mt-1">Monitoring YouTube for new transcripts</p>
          </div>
          <Link
            href="/channels"
            className="mt-4 self-start flex items-center gap-1.5 text-sm font-semibold text-[#7C3A1A] hover:text-[#3D1A0A] transition-colors"
          >
            Manage channels <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Transcripts stat — blue, col-span-4 */}
        <div className="md:col-span-4">
          <StatCard
            title="Stored Transcripts"
            value={transcriptsCount ?? 0}
            icon={FileText}
            description="Indexed and searchable"
            accent="blue"
          />
        </div>

        {/* Active jobs stat — amber, col-span-3 */}
        <div className="md:col-span-3">
          <StatCard
            title="Active Scrapes"
            value={activeJobsCount}
            icon={Activity}
            description="Currently processing"
            accent="amber"
          />
        </div>

        {/* Recent jobs feed — col-span-8 */}
        <div className="md:col-span-8 bg-white border border-[#E8D5C4] rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#F3E5D8]">
            <h2 className="text-sm font-semibold text-[#111827]">Recent Scrape Jobs</h2>
            <Link
              href="/jobs"
              className="flex items-center gap-1 text-xs font-medium text-[#80A1C1] hover:text-[#3A6B96] transition-colors"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <RealtimeJobsFeed initialJobs={(recentJobs ?? []) as ScrapeJob[]} />
        </div>

        {/* Quick actions — col-span-4 */}
        <div className="md:col-span-4 flex flex-col gap-3">
          <Link
            href="/channels"
            className="flex items-center gap-4 p-5 rounded-2xl bg-white border border-[#E8D5C4] hover:border-[#FAD4C0] hover:bg-[#FFFAF5] transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#FAD4C0] flex items-center justify-center text-[#C4724A] group-hover:bg-[#f0c4ae] transition-colors flex-shrink-0">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#111827]">Add Channel</p>
              <p className="text-xs text-[#9CA3AF] mt-0.5">Track a YouTube channel</p>
            </div>
          </Link>

          <Link
            href="/scrape"
            className="flex items-center gap-4 p-5 rounded-2xl bg-white border border-[#E8D5C4] hover:border-[#80A1C1] hover:bg-[#F5F8FC] transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#DDE8F5] flex items-center justify-center text-[#3A6B96] group-hover:bg-[#c8dbee] transition-colors flex-shrink-0">
              <Play className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#111827]">Manual Scrape</p>
              <p className="text-xs text-[#9CA3AF] mt-0.5">Fetch by date range</p>
            </div>
          </Link>

          <Link
            href="/transcripts"
            className="flex items-center gap-4 p-5 rounded-2xl bg-white border border-[#E8D5C4] hover:border-[#16A34A]/40 hover:bg-green-50/50 transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center text-green-600 group-hover:bg-green-100 transition-colors flex-shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#111827]">Browse Transcripts</p>
              <p className="text-xs text-[#9CA3AF] mt-0.5">Search and download</p>
            </div>
          </Link>
        </div>

      </div>
    </div>
  )
}
