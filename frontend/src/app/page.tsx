import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'

export default async function LandingPage() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/dashboard')
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF5E6] text-[#111827]">
      {/* Navbar */}
      <header className="flex items-center justify-between px-8 py-5 max-w-7xl mx-auto w-full border-b border-[#E8D5C4]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FAD4C0] flex items-center justify-center text-[#C4724A]">
            <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span className="text-lg font-bold tracking-tight text-[#111827]">Transcript Proxy</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm font-medium text-[#6B7280] hover:text-[#111827] transition-colors">
            Log in
          </Link>
          <Link
            href="/signup"
            className="text-sm font-semibold px-4 py-2 rounded-xl bg-[#FAD4C0] text-[#7C3A1A] hover:bg-[#f0c4ae] transition-colors"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 py-20">
        <div className="max-w-3xl mx-auto flex flex-col items-center gap-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FAD4C0] text-[#7C3A1A] text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C4724A] animate-pulse" />
            Now in public beta
          </div>

          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-[#111827] leading-[1.1]">
            Turn YouTube videos into{' '}
            <span className="text-[#C4724A]">searchable text.</span>
          </h1>

          <p className="text-lg text-[#6B7280] max-w-xl leading-relaxed">
            Automatically track YouTube channels, extract full transcripts, and make them searchable.
            No API keys needed.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-3 mt-2">
            <Link
              href="/signup"
              className="px-7 py-3.5 rounded-xl bg-[#FAD4C0] text-[#7C3A1A] font-semibold text-base hover:bg-[#f0c4ae] transition-colors"
            >
              Start scraping free
            </Link>
            <Link
              href="/login"
              className="px-7 py-3.5 rounded-xl bg-white border border-[#E8D5C4] text-[#374151] font-medium text-base hover:border-[#D4B9A8] hover:bg-[#FDFAF7] transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>

        {/* Feature Cards */}
        <div className="w-full max-w-5xl mx-auto mt-24 grid grid-cols-1 md:grid-cols-3 gap-5 px-4">
          <FeatureCard
            title="Automated Scraping"
            description="Set schedules mapping to daily, weekly, or 6-hourly intervals to auto-pull new transcripts."
            icon="M13 10V3L4 14h7v7l9-11h-7z"
            accent="peach"
          />
          <FeatureCard
            title="No API Keys Required"
            description="Our scraper works out of the box using smart extraction techniques. No rate limits from YouTube Data API."
            icon="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
            accent="blue"
          />
          <FeatureCard
            title="Full-Text Search"
            description="Search instantly across thousands of transcripts with precise timestamp highlighting."
            icon="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            accent="green"
          />
        </div>
      </main>

      <footer className="py-8 border-t border-[#E8D5C4] text-center text-[#9CA3AF] text-sm">
        <p>© {new Date().getFullYear()} Transcript Proxy. All rights reserved.</p>
      </footer>
    </div>
  )
}

function FeatureCard({ title, description, icon, accent }: {
  title: string
  description: string
  icon: string
  accent: 'peach' | 'blue' | 'green'
}) {
  const accentMap = {
    peach: 'bg-[#FAD4C0] text-[#C4724A]',
    blue: 'bg-[#DDE8F5] text-[#3A6B96]',
    green: 'bg-green-100 text-green-700',
  }

  return (
    <div className="flex flex-col gap-4 p-6 rounded-2xl bg-white border border-[#E8D5C4] hover:border-[#FAD4C0] hover:shadow-sm transition-all text-left">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accentMap[accent]}`}>
        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
        </svg>
      </div>
      <h3 className="text-base font-semibold text-[#111827]">{title}</h3>
      <p className="text-sm text-[#6B7280] leading-relaxed">{description}</p>
    </div>
  )
}
