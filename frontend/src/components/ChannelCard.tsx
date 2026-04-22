'use client'

import { useEffect, useState, useTransition } from 'react'
import { ExternalLink, Trash2, Download, ChevronDown, ChevronUp } from 'lucide-react'
import toast from 'react-hot-toast'
import { deleteChannel, toggleChannelActive } from '@/app/(protected)/channels/actions'
import { createScrapeJob } from '@/app/(protected)/scrape/actions'
import EditChannelDialog from '@/components/EditChannelDialog'
import JobProgress from '@/components/JobProgress'
import { CRON_SCHEDULE_LABELS, type Channel } from '@/lib/types'
import { formatRelativeTime, truncate } from '@/lib/utils'

export default function ChannelCard({ channel }: { channel: Channel }) {
  const [isPending, startTransition] = useTransition()
  const [scrapeOpen, setScrapeOpen] = useState(false)
  const [activeJobId, setActiveJobId] = useState<string | null>(null)
  const [scrapeError, setScrapeError] = useState<string | null>(null)
  const [isScrapePending, startScrapeTransition] = useTransition()
  const [today, setToday] = useState('')
  const [dateFrom, setDateFrom] = useState('')

  useEffect(() => {
    const now = new Date()
    setToday(now.toISOString().split('T')[0])
    const thirtyDaysAgo = new Date(now)
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    setDateFrom(thirtyDaysAgo.toISOString().split('T')[0])
  }, [])

  function handleToggle() {
    startTransition(async () => {
      const result = await toggleChannelActive(channel.id, !channel.is_active)
      if ('error' in result) toast.error(result.error)
    })
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${channel.channel_name}"? This cannot be undone.`)) return
    const result = await deleteChannel(channel.id)
    if ('error' in result) toast.error(result.error)
    else toast.success('Channel deleted')
  }

  function handleScrapeSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setScrapeError(null)
    const formData = new FormData(e.currentTarget)
    formData.set('mode', 'channel')
    formData.set('channel_id', channel.id)

    const from = formData.get('date_from') as string
    const to = formData.get('date_to') as string

    if (new Date(from) > new Date(to)) {
      setScrapeError('Start date cannot be after end date')
      return
    }
    const diffDays = (new Date(to).getTime() - new Date(from).getTime()) / (1000 * 60 * 60 * 24)
    if (diffDays > 365) {
      setScrapeError('Date range cannot exceed 1 year')
      return
    }

    startScrapeTransition(async () => {
      const result = await createScrapeJob(formData)
      if ('error' in result) {
        setScrapeError(result.error)
      } else {
        setActiveJobId(result.jobId)
        setScrapeOpen(false)
        toast.success('Scrape job queued')
      }
    })
  }

  return (
    <div className="bg-white border border-[#E8D5C4] rounded-2xl p-5 hover:border-[#FAD4C0] hover:shadow-sm transition-all flex flex-col gap-4">
      {/* Row 1: name + toggle */}
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-[#111827] leading-tight">{channel.channel_name}</h3>
        <button
          onClick={handleToggle}
          disabled={isPending}
          title={channel.is_active ? 'Disable auto-scrape' : 'Enable auto-scrape'}
          className={`relative flex-shrink-0 w-10 h-5 rounded-full transition-colors ${
            channel.is_active ? 'bg-[#FAD4C0]' : 'bg-[#E5E7EB]'
          } ${isPending ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <span className={`absolute top-0.5 w-4 h-4 rounded-full shadow-sm transition-transform ${
            channel.is_active ? 'bg-[#C4724A] translate-x-5' : 'bg-white translate-x-0.5'
          }`} />
        </button>
      </div>

      {/* Row 2: URL */}
      <a
        href={channel.channel_url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1.5 text-xs text-[#9CA3AF] hover:text-[#80A1C1] transition-colors group"
      >
        <span className="truncate">{truncate(channel.channel_url, 50)}</span>
        <ExternalLink className="w-3 h-3 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
      </a>

      {/* Row 3: badges */}
      <div className="flex items-center gap-2 flex-wrap">
        {channel.cron_schedule ? (
          <span className="px-2 py-1 rounded-md text-xs font-medium bg-[#DDE8F5] text-[#3A6B96] border border-[#C8DBEE]">
            {CRON_SCHEDULE_LABELS[channel.cron_schedule]}
          </span>
        ) : (
          <span className="px-2 py-1 rounded-md text-xs font-medium bg-[#F9F9F9] text-[#9CA3AF] border border-[#E8D5C4]">
            No schedule
          </span>
        )}
        {channel.last_scraped_at && (
          <span className="text-xs text-[#9CA3AF]" suppressHydrationWarning>
            Scraped {formatRelativeTime(channel.last_scraped_at)}
          </span>
        )}
      </div>

      {/* Inline scrape form */}
      {scrapeOpen && (
        <form
          onSubmit={handleScrapeSubmit}
          className="flex flex-col gap-3 pt-3 border-t border-[#F3E5D8]"
        >
          <p className="text-xs font-medium text-[#374151]">Select date range to scrape</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-[#9CA3AF]">From</label>
              <input
                name="date_from"
                type="date"
                required
                max={today || undefined}
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[#FAFAFA] border border-[#E8D5C4] text-[#111827] text-xs focus:outline-none focus:border-[#FAD4C0] transition-colors"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-[#9CA3AF]">To</label>
              <input
                name="date_to"
                type="date"
                required
                min={dateFrom || undefined}
                max={today || undefined}
                className="w-full px-2.5 py-2 rounded-lg bg-[#FAFAFA] border border-[#E8D5C4] text-[#111827] text-xs focus:outline-none focus:border-[#FAD4C0] transition-colors"
              />
            </div>
          </div>
          {scrapeError && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
              {scrapeError}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => { setScrapeOpen(false); setScrapeError(null) }}
              className="flex-1 px-3 py-1.5 rounded-lg bg-[#F9F9F9] border border-[#E8D5C4] text-[#6B7280] text-xs font-medium transition-colors hover:text-[#111827]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isScrapePending}
              className="flex-1 px-3 py-1.5 rounded-lg bg-[#FAD4C0] text-[#7C3A1A] text-xs font-semibold hover:bg-[#f0c4ae] disabled:opacity-50 transition-colors"
            >
              {isScrapePending ? 'Queuing…' : 'Start Scrape'}
            </button>
          </div>
        </form>
      )}

      {/* Job progress */}
      {activeJobId && <JobProgress jobId={activeJobId} />}

      {/* Row 4: actions */}
      <div className="flex items-center gap-2 pt-1 border-t border-[#F3E5D8]">
        <button
          onClick={() => { setScrapeOpen((o) => !o); setScrapeError(null) }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
            scrapeOpen
              ? 'bg-[#FAD4C0] border-[#E8C4AE] text-[#7C3A1A]'
              : 'bg-[#F9F9F9] border-[#E8D5C4] text-[#6B7280] hover:text-[#111827] hover:border-[#D4B9A8]'
          }`}
        >
          <Download className="w-3 h-3" />
          Scrape
          {scrapeOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
        <EditChannelDialog channel={channel} />
        <button
          onClick={handleDelete}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F9F9F9] border border-[#E8D5C4] text-[#9CA3AF] hover:text-red-600 hover:border-red-200 hover:bg-red-50 text-xs font-medium transition-colors"
        >
          <Trash2 className="w-3 h-3" />
          Delete
        </button>
      </div>
    </div>
  )
}
