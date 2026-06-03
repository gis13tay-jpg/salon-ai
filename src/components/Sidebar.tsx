"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { clsx } from "clsx"
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  BarChart2,
  UserCog,
  Sparkles,
} from "lucide-react"

const nav = [
  { href: "/", label: "ダッシュボード", icon: LayoutDashboard },
  { href: "/customers", label: "顧客一覧", icon: Users },
  { href: "/this-month", label: "今月の対象者", icon: CalendarCheck },
  { href: "/sales", label: "売上分析", icon: BarChart2 },
  { href: "/staff", label: "スタッフ分析", icon: UserCog },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="hidden md:flex flex-col w-56 bg-white border-r border-stone-200 min-h-screen">
      <div className="flex items-center gap-2 px-5 py-6 border-b border-stone-100">
        <Sparkles className="w-5 h-5 text-rose-400" />
        <span className="font-bold text-base text-stone-800 tracking-wide">AI店長</span>
      </div>

      <nav className="flex flex-col gap-1 px-3 py-4 flex-1">
        {nav.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={clsx(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
              pathname === href
                ? "bg-rose-50 text-rose-700 font-semibold"
                : "text-stone-600 hover:bg-stone-50 hover:text-stone-900"
            )}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </Link>
        ))}
      </nav>

      <div className="px-5 py-4 text-xs text-stone-400 border-t border-stone-100">
        MVP v1.0
      </div>
    </aside>
  )
}
