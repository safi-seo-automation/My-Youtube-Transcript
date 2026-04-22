'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Search, ChevronLeft, ChevronRight, FileText, Trash2 } from 'lucide-react'
import { formatDate, truncate } from '@/lib/utils'
import type { Channel, Transcript, Video } from '@/lib/types'
import { deleteTranscript } from '@/app/(protected)/transcripts/actions'

type TranscriptWithJoins = Transcript & {
  videos: Video & { channels: Pick<Channel, 'id' | 'channel_name'> }
}

interface TranscriptListProps {
  transcripts: TranscriptWithJoins[]
  channels: Pick<Channel, 'id' | 'channel_name'>[]
  totalCount: number
  currentPage: number
  searchQuery: string
  channelFilter: string
}

const PAGE_SIZE = 20

export default function TranscriptList({
  transcripts,
  channels,
  totalCount,
  currentPage,
  searchQuery,
  channelFilter,
}: TranscriptListProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [inputValue, setInputValue] = useState(searchQuery)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  async function handleDelete(e: React.MouseEvent, id: string) {
    e.preventDefault()
    if (!confirm('Delete this transcript? This cannot be undone.')) return
    setDeletingId(id)
    await deleteTranscript(id)
    setDeletingId(null)
    router.refresh()
  }

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  function pushParams(updates: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(updates)) {
      if (value) params.set(key, value)
      else params.delete(key)
    }
    router.push(`/transcripts?${params.toString()}`)
  }

  function handleSearchChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value
    setInputValue(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      pushParams({ search: value, page: '' })
    }, 300)
  }

  function handleChannelChange(e: React.ChangeEvent<HTMLSelectElement>) {
    pushParams({ channel: e.target.value, page: '' })
  }

  function handlePage(newPage: number) {
    pushParams({ page: String(newPage) })
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex-1 min-w-48 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" />
          <input
            type="text"
            placeholder="Search transcripts…"
            value={inputValue}
            onChange={handleSearchChange}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#E8D5C4] text-[#111827] placeholder-[#9CA3AF] text-sm focus:outline-none focus:border-[#FAD4C0] focus:ring-2 focus:ring-[#FAD4C0]/30 transition-colors"
          />
        </div>
        <select
          value={channelFilter}
          onChange={handleChannelChange}
          className="px-3 py-2 rounded-xl bg-white border border-[#E8D5C4] text-[#111827] text-sm focus:outline-none focus:border-[#FAD4C0] transition-colors appearance-none min-w-40"
        >
          <option value="">All channels</option>
          {channels.map((ch) => (
            <option key={ch.id} value={ch.id}>{ch.channel_name}</option>
          ))}
        </select>
      </div>

      {/* Count */}
      <p className="text-xs text-[#9CA3AF] -mt-3">
        {totalCount} transcript{totalCount !== 1 ? 's' : ''}
        {searchQuery && ` matching "${searchQuery}"`}
      </p>

      {/* Grid */}
      {transcripts.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[200px] gap-3 text-center">
          <FileText className="w-10 h-10 text-[#D4B9A8]" />
          <p className="text-sm text-[#9CA3AF]">No transcripts found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {transcripts.map((transcript) => (
            <div key={transcript.id} className="relative group">
            <Link
              href={`/transcripts/${transcript.id}`}
              className="bg-white border border-[#E8D5C4] rounded-2xl p-4 hover:border-[#FAD4C0] hover:shadow-sm transition-all flex flex-col gap-3 group block"
            >
              <button
                onClick={(e) => handleDelete(e, transcript.id)}
                disabled={deletingId === transcript.id}
                className="absolute top-3 right-3 z-10 p-1.5 rounded-lg bg-white border border-[#E8D5C4] text-[#9CA3AF] hover:text-red-500 hover:border-red-200 opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50"
                title="Delete transcript"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              {transcript.videos.thumbnail_url ? (
                <img
                  src={transcript.videos.thumbnail_url}
                  alt={transcript.videos.title}
                  className="w-full h-32 object-cover rounded-xl"
                />
              ) : (
                <div className="w-full h-32 rounded-xl bg-[#F3E5D8] border border-[#E8D5C4]" />
              )}
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-medium text-[#111827] group-hover:text-[#C4724A] transition-colors line-clamp-2">
                  {truncate(transcript.videos.title, 80)}
                </h3>
                <p className="text-xs text-[#6B7280]">{transcript.videos.channels?.channel_name ?? 'Single video'}</p>
                <div className="flex items-center gap-2 mt-1">
                  {transcript.videos.published_at && (
                    <span className="text-xs text-[#9CA3AF]">{formatDate(transcript.videos.published_at)}</span>
                  )}
                  <span className="px-1.5 py-0.5 rounded text-xs bg-[#DDE8F5] text-[#3A6B96] border border-[#C8DBEE]">
                    {transcript.language}
                  </span>
                </div>
              </div>
            </Link>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <button
            onClick={() => handlePage(currentPage - 1)}
            disabled={currentPage <= 1}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F9F9F9] border border-[#E8D5C4] text-[#6B7280] hover:text-[#111827] text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          <span className="text-sm text-[#9CA3AF]">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => handlePage(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F9F9F9] border border-[#E8D5C4] text-[#6B7280] hover:text-[#111827] text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  )
}
