import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 px-4 bg-[#FFF5E6]">
      <h1 className="text-8xl font-bold text-[#FAD4C0]">
        404
      </h1>
      <div className="text-center">
        <h2 className="text-2xl font-semibold text-[#111827] mb-2">Page not found</h2>
        <p className="text-[#6B7280]">The page you&apos;re looking for doesn&apos;t exist or has been moved.</p>
      </div>
      <Link
        href="/dashboard"
        className="px-5 py-2.5 rounded-xl bg-[#FAD4C0] text-[#7C3A1A] text-sm font-semibold hover:bg-[#f0c4ae] transition-colors"
      >
        Go to Dashboard
      </Link>
    </div>
  )
}
