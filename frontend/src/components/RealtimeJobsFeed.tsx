'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CheckCircle, XCircle, Loader2, Clock } from 'lucide-react'
import { createBrowserClient } from '@/lib/supabase/client'
import { formatDate } from '@/lib/utils'
import type { ScrapeJob } from '@/lib/types'

interface RealtimeJobsFeedProps {
  initialJobs: ScrapeJob[]
}

const statusConfig = {
  pending:     { label: 'Pending',     color: 'bg-stone-100 text-stone-600 border-stone-200',   Icon: Clock },
  in_progress: { label: 'In Progress', color: 'bg-blue-50 text-blue-700 border-blue-200',       Icon: Loader2 },
  completed:   { label: 'Completed',   color: 'bg-green-50 text-green-700 border-green-200',    Icon: CheckCircle },
  failed:      { label: 'Failed',      color: 'bg-red-50 text-red-600 border-red-200',          Icon: XCircle },
}

export default function RealtimeJobsFeed({ initialJobs }: RealtimeJobsFeedProps) {
  const [jobs, setJobs] = useState<ScrapeJob[]>(initialJobs)

  useEffect(() => {
    const supabase = createBrowserClient()
    const channel = supabase
      .channel('all-scrape-jobs')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scrape_jobs' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setJobs((prev) => [payload.new as ScrapeJob, ...prev].slice(0, 5))
        } else if (payload.eventType === 'UPDATE') {
          setJobs((prev) =>
            prev.map((j) => (j.id === (payload.new as ScrapeJob).id ? (payload.new as ScrapeJob) : j))
          )
        }
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  if (jobs.length === 0) {
    return (
      <p className="text-sm text-[#9CA3AF] py-8 text-center">
        No recent jobs. <Link href="/scrape" className="text-[#80A1C1] hover:underline">Run a scrape</Link> to get started.
      </p>
    )
  }

  return (
    <div className="divide-y divide-[#F3E5D8]">
      {jobs.map((job) => {
        const { label, color, Icon } = statusConfig[job.status]
        const found = job.videos_found ?? 0
        const scraped = job.videos_scraped ?? 0
        return (
          <div key={job.id} className="flex items-center justify-between py-3 px-5 gap-4 hover:bg-[#FFFAF5] transition-colors">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-sm font-medium text-[#111827] truncate">
                {job.job_type === 'date_range' ? 'Date Range' : 'Scheduled'} scrape
              </span>
              <span className="text-xs text-[#9CA3AF]">{formatDate(job.created_at)}</span>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              {found > 0 && (
                <span className="text-xs text-[#6B7280]">{scraped}/{found} videos</span>
              )}
              <span className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border ${color}`}>
                <Icon className={`w-3 h-3 ${job.status === 'in_progress' ? 'animate-spin' : ''}`} />
                {label}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
