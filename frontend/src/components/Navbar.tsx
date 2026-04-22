'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Tv2,
  Download,
  FileText,
  Activity,
  LogOut,
} from 'lucide-react'
import { logout } from '@/app/auth/actions'
import { useTransition } from 'react'

const navLinks = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Channels', href: '/channels', icon: Tv2 },
  { name: 'Scrape', href: '/scrape', icon: Download },
  { name: 'Transcripts', href: '/transcripts', icon: FileText },
  { name: 'Jobs', href: '/jobs', icon: Activity },
]

export default function Navbar() {
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()

  const handleLogout = () => {
    startTransition(async () => {
      await logout()
    })
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 min-h-screen bg-white border-r border-[#E8D5C4] sticky top-0">
        {/* Logo */}
        <div className="p-6 pb-4">
          <Link href="/dashboard" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-[#FAD4C0] flex items-center justify-center text-[#7C3A1A] shadow-sm group-hover:bg-[#f0c4ae] transition-colors">
              <Tv2 className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-[#111827]">Transcript<span className="text-[#C4724A]">Proxy</span></span>
          </Link>
        </div>

        {/* Nav links */}
        <nav className="flex-1 px-3 py-2 flex flex-col gap-0.5">
          {navLinks.map((link) => {
            const isActive = pathname === link.href || (link.href !== '/dashboard' && pathname.startsWith(link.href))
            const Icon = link.icon
            return (
              <Link
                key={link.name}
                href={link.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#FAD4C0] text-[#7C3A1A]'
                    : 'text-[#6B7280] hover:bg-[#FFF0E6] hover:text-[#111827]'
                }`}
              >
                <Icon className={`w-4.5 h-4.5 flex-shrink-0 ${isActive ? 'text-[#C4724A]' : 'text-[#9CA3AF]'}`} style={{ width: '18px', height: '18px' }} />
                {link.name}
              </Link>
            )
          })}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-[#F3E5D8]">
          <button
            onClick={handleLogout}
            disabled={isPending}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#6B7280] hover:bg-red-50 hover:text-red-600 transition-all disabled:opacity-50 text-left"
          >
            {isPending ? (
              <div className="w-[18px] h-[18px] border-2 border-[#E8D5C4] border-t-[#C4724A] rounded-full animate-spin flex-shrink-0" />
            ) : (
              <LogOut className="flex-shrink-0" style={{ width: '18px', height: '18px' }} />
            )}
            Log out
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-[#E8D5C4] pb-safe">
        <div className="flex items-center justify-around px-2 py-2">
          {navLinks.map((link) => {
            const isActive = pathname === link.href || (link.href !== '/dashboard' && pathname.startsWith(link.href))
            const Icon = link.icon
            return (
              <Link
                key={link.name}
                href={link.href}
                className={`flex flex-col items-center justify-center p-2 min-w-[56px] rounded-xl transition-all ${
                  isActive ? 'text-[#C4724A]' : 'text-[#9CA3AF]'
                }`}
              >
                <div className={`mb-1 p-1 rounded-lg transition-all ${isActive ? 'bg-[#FAD4C0]' : ''}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-medium">{link.name}</span>
              </Link>
            )
          })}
          <button
            onClick={handleLogout}
            disabled={isPending}
            className="flex flex-col items-center justify-center p-2 min-w-[56px] rounded-xl text-[#9CA3AF] hover:text-red-500 transition-all"
          >
            <div className="mb-1 p-1">
              <LogOut className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-medium">Out</span>
          </button>
        </div>
      </nav>
    </>
  )
}
