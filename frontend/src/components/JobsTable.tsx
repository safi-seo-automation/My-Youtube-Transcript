'use client'

import { useTransition } from 'react'
import { RefreshCw, CheckCircle, XCircle, Loader2, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import { rerunJob } from '@/app/(protected)/jobs/actions'
import { formatDate } from '@/lib/utils'
import type { Channel, ScrapeJob } from '@/lib/types'

interface JobsTableProps {
  jobs: Array<ScrapeJob & { channels: Pick<Channel, 'channel_name'> | null }>
}

const statusConfig = {
  pending:     { label: 'Pending',     color: 'bg-stone-100 text-stone-600 border-stone-200',   Icon: Clock },
  in_progress: { label: 'In Progress', color: 'bg-blue-50 text-blue-700 border-blue-200',       Icon: Loader2 },
  completed:   { label: 'Completed',   color: 'bg-green-50 text-green-700 border-green-200',    Icon: CheckCircle },
  failed:      { label: 'Failed',      color: 'bg-red-50 text-red-600 border-red-200',          Icon: XCircle },
}

function RerunButton({ jobId }: { jobId: string }) {
  const [isPending, startTransition] = useTransition()

  function handleRerun() {
    startTransition(async () => {
      const result = await rerunJob(jobId)
      if ('error' in result) toast.error(result.error)
      else toast.success('Job queued')
    })
  }

  return (
    <button
      onClick={handleRerun}
      disabled={isPending}
      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F9F9F9] border border-[#E8D5C4] text-[#6B7280] hover:text-[#111827] hover:border-[#D4B9A8] text-xs font-medium transition-colors disabled:opacity-50"
    >
      <RefreshCw className={`w-3 h-3 ${isPending ? 'animate-spin' : ''}`} />
      Re-run
    </button>
  )
}

export default function JobsTable({ jobs }: JobsTableProps) {
  if (jobs.length === 0) {
    return (
      <div className="bg-white border border-[#E8D5C4] rounded-2xl px-5 py-12 text-center text-sm text-[#9CA3AF]">
        No jobs yet. Run a scrape to get started.
      </div>
    )
  }

  return (
    <div className="bg-white border border-[#E8D5C4] rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#F3E5D8]">
              <th className="text-left px-5 py-3 text-xs font-medium text-[#9CA3AF] uppercase tracking-wider">Channel</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-[#9CA3AF] uppercase tracking-wider">Type</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-[#9CA3AF] uppercase tracking-wider">Status</th>
              <th className="text-right px-4 py-3 text-xs font-medium text-[#9CA3AF] uppercase tracking-wider">Found</th>
              <th className="text-right px-4 py-3 text-xs font-medium text-[#9CA3AF] uppercase tracking-wider">Scraped</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-[#9CA3AF] uppercase tracking-wider">Started</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-[#9CA3AF] uppercase tracking-wider">Completed</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3E5D8]">
            {jobs.map((job) => {
              const { label, color, Icon } = statusConfig[job.status]
              return (
                <tr key={job.id} className="hover:bg-[#FDFAF7] transition-colors">
                  <td className="px-5 py-3 text-[#111827] font-medium">
                    {job.job_type === 'single_video' ? (
                      <a
                        href={job.video_url ?? '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#80A1C1] hover:text-[#3A6B96] transition-colors text-xs font-normal truncate max-w-[160px] block"
                      >
                        {job.video_url?.replace('https://www.youtube.com/watch?v=', 'youtu.be/') ?? '—'}
                      </a>
                    ) : (
                      <>
                        {job.channels?.channel_name ?? <span className="text-[#9CA3AF] italic">Deleted channel</span>}
                        {job.job_type === 'date_range' && job.date_from && job.date_to && (
                          <div className="text-xs text-[#9CA3AF] mt-0.5">
                            {formatDate(job.date_from, 'MMM d')} – {formatDate(job.date_to, 'MMM d, yyyy')}
                          </div>
                        )}
                      </>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 rounded-md text-xs font-medium bg-[#F3E5D8] text-[#8B5E3C] border border-[#E8D5C4]">
                      {job.job_type === 'date_range' ? 'Date Range' : job.job_type === 'single_video' ? 'Video URL' : 'Scheduled'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`flex items-center gap-1.5 w-fit px-2 py-1 rounded-md text-xs font-medium border ${color}`}>
                      <Icon className={`w-3 h-3 ${job.status === 'in_progress' ? 'animate-spin' : ''}`} />
                      {label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-[#6B7280]">
                    {job.videos_found ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-right text-[#6B7280]">
                    {job.videos_scraped ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-[#9CA3AF] text-xs">
                    {formatDate(job.created_at)}
                  </td>
                  <td className="px-4 py-3 text-[#9CA3AF] text-xs">
                    {job.completed_at ? formatDate(job.completed_at) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    {(job.status === 'completed' || job.status === 'failed') && (
                      <RerunButton jobId={job.id} />
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
