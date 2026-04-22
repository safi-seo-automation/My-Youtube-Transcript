'use client'

import { useState } from 'react'
import { ExternalLink, Copy, Download, Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { formatDate } from '@/lib/utils'
import type { Channel, Transcript, TranscriptSegment, Video } from '@/lib/types'
import { deleteTranscript } from '@/app/(protected)/transcripts/actions'

interface TranscriptViewerProps {
  transcript: Transcript & {
    videos: Video & { channels: Pick<Channel, 'id' | 'channel_name'> }
  }
}

function formatSeconds(s: number): string {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.floor(s % 60)
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  }
  return `${m}:${String(sec).padStart(2, '0')}`
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function highlightText(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text
  const regex = new RegExp(`(${escapeRegex(query)})`, 'gi')
  const parts = text.split(regex)
  return parts.map((part, i) =>
    regex.test(part) ? (
      <mark key={i} className="bg-[#FAD4C0] text-[#7C3A1A] rounded px-0.5 not-italic">
        {part}
      </mark>
    ) : part
  )
}

export default function TranscriptViewer({ transcript }: TranscriptViewerProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [deleting, setDeleting] = useState(false)
  const video = transcript.videos
  const segments = transcript.segments as TranscriptSegment[]

  async function handleDelete() {
    if (!confirm('Delete this transcript? This cannot be undone.')) return
    setDeleting(true)
    await deleteTranscript(transcript.id, true)
  }

  const filteredSegments = searchQuery.trim()
    ? segments.filter((s) => s.text.toLowerCase().includes(searchQuery.toLowerCase()))
    : segments

  function handleCopy() {
    navigator.clipboard.writeText(transcript.full_text)
    toast.success('Copied to clipboard')
  }

  function handleDownload() {
    const blob = new Blob([transcript.full_text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${video.title.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_-]/g, '')}_transcript.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Video header */}
      <div className="bg-white border border-[#E8D5C4] rounded-2xl p-5 flex gap-4">
        {video.thumbnail_url ? (
          <img
            src={video.thumbnail_url}
            alt={video.title}
            className="w-32 h-20 object-cover rounded-xl flex-shrink-0"
          />
        ) : (
          <div className="w-32 h-20 rounded-xl flex-shrink-0 bg-[#F3E5D8] border border-[#E8D5C4]" />
        )}
        <div className="flex flex-col gap-1 min-w-0">
          <a
            href={`https://youtube.com/watch?v=${video.video_id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#111827] hover:text-[#C4724A] transition-colors line-clamp-2 flex items-start gap-1.5 group"
          >
            {video.title}
            <ExternalLink className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </a>
          <span className="text-sm text-[#6B7280]">{video.channels?.channel_name ?? 'Single video'}</span>
          {video.published_at && (
            <span className="text-xs text-[#9CA3AF]">{formatDate(video.published_at)}</span>
          )}
          <div className="flex items-center gap-2 mt-1">
            <span className="px-2 py-0.5 rounded-md text-xs bg-[#DDE8F5] text-[#3A6B96] border border-[#C8DBEE]">
              {transcript.language}
            </span>
            <span className="text-xs text-[#9CA3AF]">{segments.length} segments</span>
          </div>
        </div>
      </div>

      {/* Action bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1 min-w-48 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" />
          <input
            type="text"
            placeholder="Search within transcript…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAFAFA] border border-[#E8D5C4] text-[#111827] placeholder-[#9CA3AF] text-sm focus:outline-none focus:border-[#FAD4C0] focus:ring-2 focus:ring-[#FAD4C0]/30 transition-colors"
          />
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F9F9F9] border border-[#E8D5C4] text-[#6B7280] hover:text-[#111827] hover:border-[#D4B9A8] text-sm font-medium transition-colors"
        >
          <Copy className="w-4 h-4" />
          Copy
        </button>
        <button
          onClick={handleDownload}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F9F9F9] border border-[#E8D5C4] text-[#6B7280] hover:text-[#111827] hover:border-[#D4B9A8] text-sm font-medium transition-colors"
        >
          <Download className="w-4 h-4" />
          Download
        </button>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F9F9F9] border border-[#E8D5C4] text-red-400 hover:text-red-600 hover:border-red-200 text-sm font-medium transition-colors disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
          {deleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>

      {searchQuery && (
        <p className="text-xs text-[#9CA3AF] -mt-3">
          {filteredSegments.length} segment{filteredSegments.length !== 1 ? 's' : ''} matching &quot;{searchQuery}&quot;
        </p>
      )}

      {/* Segment list */}
      <div className="bg-white border border-[#E8D5C4] rounded-2xl overflow-hidden">
        {filteredSegments.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-[#9CA3AF]">No segments match your search.</div>
        ) : (
          <div className="divide-y divide-[#F3E5D8]">
            {filteredSegments.map((segment, i) => (
              <div
                key={i}
                className={`flex gap-3 px-5 py-3 transition-colors ${
                  searchQuery && segment.text.toLowerCase().includes(searchQuery.toLowerCase())
                    ? 'bg-[#FFF5E6]'
                    : ''
                }`}
              >
                <a
                  href={`https://youtube.com/watch?v=${video.video_id}&t=${Math.floor(segment.start)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-shrink-0 font-mono text-xs text-[#80A1C1] hover:text-[#3A6B96] transition-colors pt-0.5 w-14"
                >
                  {formatSeconds(segment.start)}
                </a>
                <p className="text-sm text-[#374151] leading-relaxed">
                  {highlightText(segment.text, searchQuery)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
