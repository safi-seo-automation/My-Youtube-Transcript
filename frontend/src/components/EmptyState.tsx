import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: { label: string; href: string }
}

export default function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[280px] gap-4 text-center px-4">
      <div className="w-14 h-14 rounded-2xl bg-[#FAD4C0] flex items-center justify-center text-[#C4724A]">
        <Icon className="w-7 h-7" />
      </div>
      <div>
        <h3 className="text-base font-semibold text-[#111827] mb-1">{title}</h3>
        <p className="text-sm text-[#6B7280] max-w-sm">{description}</p>
      </div>
      {action && (
        <Link
          href={action.href}
          className="px-4 py-2 rounded-xl bg-[#FAD4C0] text-[#7C3A1A] font-medium text-sm hover:bg-[#f0c4ae] transition-colors"
        >
          {action.label}
        </Link>
      )}
    </div>
  )
}
