'use client'

import { useState, useTransition } from 'react'
import { Pencil, X, Tv2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { updateChannel } from '@/app/(protected)/channels/actions'
import { CRON_SCHEDULE_LABELS, type Channel } from '@/lib/types'

export default function EditChannelDialog({ channel }: { channel: Channel }) {
  const [isOpen, setIsOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function close() { setIsOpen(false); setError(null) }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await updateChannel(formData)
      if ('error' in result) { setError(result.error) }
      else { close(); toast.success('Channel updated') }
    })
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F9F9F9] border border-[#E8D5C4] text-[#6B7280] hover:text-[#111827] hover:border-[#D4B9A8] text-xs font-medium transition-colors"
      >
        <Pencil className="w-3 h-3" />
        Edit
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={close} />
          <div className="relative w-full max-w-md bg-white border border-[#E8D5C4] rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#FAD4C0] flex items-center justify-center text-[#C4724A]">
                  <Tv2 className="w-4 h-4" />
                </div>
                <h2 className="text-base font-semibold text-[#111827]">Edit Channel</h2>
              </div>
              <button onClick={close} className="text-[#9CA3AF] hover:text-[#6B7280] transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form key={channel.id} onSubmit={handleSubmit} className="flex flex-col gap-4">
              <input type="hidden" name="id" value={channel.id} />

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#374151]">Channel URL</label>
                <input
                  name="channel_url"
                  type="url"
                  required
                  defaultValue={channel.channel_url}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAFAFA] border border-[#E8D5C4] text-[#111827] text-sm focus:outline-none focus:border-[#FAD4C0] focus:ring-2 focus:ring-[#FAD4C0]/30 transition-colors"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#374151]">Display Name</label>
                <input
                  name="channel_name"
                  type="text"
                  required
                  defaultValue={channel.channel_name}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAFAFA] border border-[#E8D5C4] text-[#111827] text-sm focus:outline-none focus:border-[#FAD4C0] focus:ring-2 focus:ring-[#FAD4C0]/30 transition-colors"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#374151]">Auto-scrape schedule</label>
                <select
                  name="cron_schedule"
                  defaultValue={channel.cron_schedule ?? 'none'}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAFAFA] border border-[#E8D5C4] text-[#111827] text-sm focus:outline-none focus:border-[#FAD4C0] transition-colors appearance-none"
                >
                  <option value="none">No schedule</option>
                  {(Object.entries(CRON_SCHEDULE_LABELS) as [string, string][]).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>

              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>
              )}

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={close}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#F9F9F9] border border-[#E8D5C4] text-[#6B7280] hover:text-[#111827] text-sm font-medium transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={isPending}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#FAD4C0] text-[#7C3A1A] font-semibold text-sm hover:bg-[#f0c4ae] disabled:opacity-50 transition-colors">
                  {isPending ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
