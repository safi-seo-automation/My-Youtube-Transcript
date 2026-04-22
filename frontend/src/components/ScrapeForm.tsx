'use client'

import { useEffect, useState, useTransition } from 'react'
import { Tv2, Link2 } from 'lucide-react'
import { createScrapeJob } from '@/app/(protected)/scrape/actions'
import JobProgress from '@/components/JobProgress'

interface ScrapeFormProps {
  channels: { id: string; channel_name: string }[]
}

type Mode = 'channel' | 'video'

export default function ScrapeForm({ channels }: ScrapeFormProps) {
  const [mode, setMode] = useState<Mode>('channel')
  const [activeJobId, setActiveJobId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [today, setToday] = useState('')
  const [dateFrom, setDateFrom] = useState('')

  useEffect(() => {
    setToday(new Date().toISOString().split('T')[0])
  }, [])

  function handleModeChange(next: Mode) {
    setMode(next)
    setError(null)
    setActiveJobId(null)
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const formData = new FormData(e.currentTarget)
    formData.set('mode', mode)

    if (mode === 'channel') {
      const from = formData.get('date_from') as string
      const to = formData.get('date_to') as string
      if (from && to) {
        if (new Date(from) > new Date(to)) {
          setError('Start date cannot be after end date')
          return
        }
        const diffDays = (new Date(to).getTime() - new Date(from).getTime()) / (1000 * 60 * 60 * 24)
        if (diffDays > 365) {
          setError('Date range cannot exceed 1 year')
          return
        }
      }
    }

    startTransition(async () => {
      const result = await createScrapeJob(formData)
      if ('error' in result) {
        setError(result.error)
      } else {
        setActiveJobId(result.jobId)
        ;(e.target as HTMLFormElement).reset()
        setDateFrom('')
      }
    })
  }

  return (
    <div className="flex flex-col gap-6 max-w-xl">
      <div className="bg-white border border-[#E8D5C4] rounded-2xl overflow-hidden">
        {/* Tab bar */}
        <div className="flex border-b border-[#E8D5C4]">
          <TabButton
            active={mode === 'channel'}
            onClick={() => handleModeChange('channel')}
            icon={<Tv2 className="w-4 h-4" />}
            label="Channel + Date Range"
          />
          <TabButton
            active={mode === 'video'}
            onClick={() => handleModeChange('video')}
            icon={<Link2 className="w-4 h-4" />}
            label="Video URL"
          />
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          {mode === 'channel' ? (
            <>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#374151]">Channel</label>
                <select
                  name="channel_id"
                  required
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAFAFA] border border-[#E8D5C4] text-[#111827] text-sm focus:outline-none focus:border-[#FAD4C0] transition-colors appearance-none"
                >
                  <option value="">Select a channel…</option>
                  {channels.map((ch) => (
                    <option key={ch.id} value={ch.id}>{ch.channel_name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-[#374151]">From</label>
                  <input
                    name="date_from"
                    type="date"
                    required
                    max={today || undefined}
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAFAFA] border border-[#E8D5C4] text-[#111827] text-sm focus:outline-none focus:border-[#FAD4C0] transition-colors"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-[#374151]">To</label>
                  <input
                    name="date_to"
                    type="date"
                    required
                    min={dateFrom || undefined}
                    max={today || undefined}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAFAFA] border border-[#E8D5C4] text-[#111827] text-sm focus:outline-none focus:border-[#FAD4C0] transition-colors"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[#374151]">YouTube Video URL</label>
              <input
                name="video_url"
                type="url"
                required
                placeholder="https://youtube.com/watch?v=… or youtu.be/…"
                className="w-full px-3 py-2.5 rounded-xl bg-[#FAFAFA] border border-[#E8D5C4] text-[#111827] placeholder-[#9CA3AF] text-sm focus:outline-none focus:border-[#FAD4C0] focus:ring-2 focus:ring-[#FAD4C0]/30 transition-colors"
              />
              <p className="text-xs text-[#9CA3AF]">
                Works for any YouTube video — even from channels you haven&apos;t added.
              </p>
            </div>
          )}

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full px-4 py-2.5 rounded-xl bg-[#FAD4C0] text-[#7C3A1A] font-semibold text-sm hover:bg-[#f0c4ae] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isPending ? 'Queuing…' : mode === 'video' ? 'Scrape Video' : 'Start Scrape'}
          </button>
        </form>
      </div>

      {activeJobId && <JobProgress jobId={activeJobId} />}
    </div>
  )
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
        active
          ? 'bg-[#FFF5E6] text-[#7C3A1A] border-b-2 border-[#C4724A]'
          : 'text-[#9CA3AF] hover:text-[#6B7280] hover:bg-[#FDFAF7]'
      }`}
    >
      {icon}
      {label}
    </button>
  )
}
