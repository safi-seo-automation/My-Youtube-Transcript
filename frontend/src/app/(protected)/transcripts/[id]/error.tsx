'use client'

import { AlertCircle } from 'lucide-react'
import Link from 'next/link'

export default function TranscriptDetailError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-6">
      <div className="w-16 h-16 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-red-500">
        <AlertCircle className="w-8 h-8" />
      </div>
      <div className="text-center">
        <h2 className="text-xl font-semibold text-[#111827] mb-2">Something went wrong</h2>
        <p className="text-sm text-[#6B7280]">{error.message}</p>
      </div>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="px-4 py-2 rounded-xl bg-[#FAD4C0] text-[#7C3A1A] hover:bg-[#f0c4ae] transition-colors text-sm font-semibold"
        >
          Try again
        </button>
        <Link
          href="/transcripts"
          className="px-4 py-2 rounded-xl bg-[#F9F9F9] border border-[#E8D5C4] text-[#6B7280] hover:text-[#111827] transition-colors text-sm font-medium"
        >
          Back to Transcripts
        </Link>
      </div>
    </div>
  )
}
