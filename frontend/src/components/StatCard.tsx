import type { LucideIcon } from 'lucide-react'

interface StatCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  description?: string
  accent?: 'peach' | 'blue' | 'green' | 'amber'
  trend?: {
    value: number
    label: string
    isPositive: boolean
  }
}

const accentMap = {
  peach: { bg: 'bg-[#FAD4C0]', iconBg: 'bg-[#f0c4ae]', iconColor: 'text-[#C4724A]', valueBg: '' },
  blue:  { bg: 'bg-[#DDE8F5]', iconBg: 'bg-[#c8dbee]', iconColor: 'text-[#3A6B96]', valueBg: '' },
  green: { bg: 'bg-green-50',  iconBg: 'bg-green-100',  iconColor: 'text-green-700', valueBg: '' },
  amber: { bg: 'bg-amber-50',  iconBg: 'bg-amber-100',  iconColor: 'text-amber-700', valueBg: '' },
}

export default function StatCard({ title, value, icon: Icon, description, accent = 'peach', trend }: StatCardProps) {
  const colors = accentMap[accent]
  return (
    <div className={`flex flex-col justify-between p-5 rounded-2xl ${colors.bg} relative overflow-hidden group transition-transform hover:-translate-y-0.5`}>
      <div className="absolute -bottom-4 -right-4 opacity-10 pointer-events-none">
        <Icon className="w-24 h-24" />
      </div>

      <div className="flex items-center justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl ${colors.iconBg} flex items-center justify-center ${colors.iconColor}`}>
          <Icon className="w-5 h-5" />
        </div>
        {trend && (
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${trend.isPositive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
            {trend.isPositive ? '+' : '-'}{Math.abs(trend.value)}%
          </span>
        )}
      </div>

      <div>
        <p className="text-3xl font-bold text-[#111827] tracking-tight">{value}</p>
        <p className="text-sm font-medium text-[#6B7280] mt-1">{title}</p>
        {description && <p className="text-xs text-[#9CA3AF] mt-0.5">{description}</p>}
        {trend && <p className="text-xs text-[#9CA3AF] mt-1">{trend.label}</p>}
      </div>
    </div>
  )
}
