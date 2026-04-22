'use client'

import { useEffect, useState } from 'react'
import { CheckCircle, XCircle, Loader2, Clock } from 'lucide-react'
import { createBrowserClient } from '@/lib/supabase/client'
import type { ScrapeJob } from '@/lib/types'

const statusConfig = {
  pending:     { label: 'Pending',     color: 'bg-stone-100 text-stone-600 border-stone-200',   Icon: Clock },
  in_progress: { label: 'In Progress', color: 'bg-blue-50 text-blue-700 border-blue-200',       Icon: Loader2 },
  completed:   { label: 'Completed',   color: 'bg-green-50 text-green-700 border-green-200',    Icon: CheckCircle },
  failed:      { label: 'Failed',      color: 'bg-red-50 text-red-600 border-red-200',          Icon: XCircle },
}

export default function JobProgress({ jobId }: { jobId: string }) {
  const [job, setJob] = useState<ScrapeJob | null>(null)

  useEffect(() => {
    const supabase = createBrowserClient()

    supabase.from('scrape_jobs').select('*').eq('id', jobId).single()
      .then(({ data }) => { if (data) setJob(data as ScrapeJob) })

    const channel = supabase
      .channel(`job-progress-${jobId}`)
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'scrape_jobs', filter: `id=eq.${jobId}`,
      }, (payload) => { setJob(payload.new as ScrapeJob) })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [jobId])

  if (!job) {
    return (
      <div className="bg-white border border-[#E8D5C4] rounded-2xl p-4 animate-pulse">
        <div className="h-4 bg-[#F3E5D8] rounded w-1/3 mb-3" />
        <div className="h-2 bg-[#F3E5D8] rounded" />
      </div>
    )
  }

  const { label, color, Icon } = statusConfig[job.status]
  const found = job.videos_found ?? 0
  const scraped = job.videos_scraped ?? 0
  const progress = found > 0 ? Math.round((scraped / found) * 100) : 0

  return (
    <div className="bg-white border border-[#E8D5C4] rounded-2xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-[#111827]">Scrape Job</span>
        <span className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium border ${color}`}>
          <Icon className={`w-3 h-3 ${job.status === 'in_progress' ? 'animate-spin' : ''}`} />
          {label}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-xs text-[#6B7280]">
          <span>{found > 0 ? `${scraped} / ${found} videos` : 'Scanning channel…'}</span>
          {found > 0 && <span>{progress}%</span>}
        </div>
        <div className="w-full bg-[#F3E5D8] rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-[#FAD4C0] h-1.5 rounded-full transition-all duration-500"
            style={{ width: `${Math.max(2, progress)}%` }}
          />
        </div>
      </div>

      {job.status === 'failed' && job.error_message && (
        <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{job.error_message}</p>
      )}
      {job.status === 'completed' && (
        <p className="text-xs text-green-700 font-medium">
          Successfully transcribed {scraped} video{scraped !== 1 ? 's' : ''}.
        </p>
      )}
    </div>
  )
}
