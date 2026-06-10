"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { clsx } from "clsx"
import {
  Home, Users, TrendingUp, ShoppingBag,
  Settings, CalendarDays,
  LogOut, Zap, AlertTriangle,
  Sparkles, MessageCircle, UserRound,
  CalendarCheck, Scissors,
} from "lucide-react"
import { createSupabaseClient } from "@/lib/supabase/client"

const nav = [
  { href: "/",           label: "ダッシュボード", icon: Home },
  { href: "/action",     label: "今日やること",   icon: Zap },
  { href: "/churn-risk", label: "フォロー推奨顧客", icon: AlertTriangle },
  { href: "/insights",   label: "AIマネージャー",  icon: Sparkles },
  { href: "/ai-partner", label: "AIパートナー",    icon: MessageCircle },
  { href: "/reservations", label: "予約管理",      icon: CalendarCheck },
  { href: "/services",    label: "予約メニュー",   icon: Scissors },
  { href: "/customers",  label: "顧客管理",       icon: Users },
  { href: "/sales",      label: "売上分析",       icon: TrendingUp },
  { href: "/products",   label: "商品管理",       icon: ShoppingBag },
  { href: "/staff",      label: "スタッフ",       icon: UserRound },
  { href: "/calendar",   label: "予約カレンダー", icon: CalendarDays },
  { href: "/settings",   label: "店舗設定",       icon: Settings },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    const supabase = createSupabaseClient()
    await supabase.auth.signOut()
    router.push("/login")
    router.refresh()
  }

  return (
    <aside
      className="hidden md:flex flex-col bg-white border-r border-[#E8E4DE] min-h-screen flex-shrink-0"
      style={{ width: "280px" }}
    >
      {/* ── ブランドロゴ ── */}
      <div className="px-8 pt-10 pb-8">
        <div className="w-full h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-50 mb-8" />
        <div className="text-center">
          <p className="font-mincho text-[22px] text-[#222222] tracking-[0.20em] leading-tight">
            Salon Planner
          </p>
          <p className="text-[11px] text-[#D4AF37] mt-2.5 tracking-[0.18em]">
            あなたのサロン専属アドバイザー
          </p>
        </div>
        <div className="w-full h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-40 mt-8" />
      </div>

      {/* ── ナビゲーション ── */}
      <nav className="flex flex-col gap-0.5 px-4 flex-1">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href)
          // calendar と staff はサブアイテム扱い（少し小さく）
          const secondary = href === "/calendar" || href === "/staff"
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-3.5 px-4 rounded-xl transition-all duration-200",
                secondary ? "py-2.5 text-[14px] min-h-[44px]" : "py-3.5 text-[15px] min-h-[52px]",
                active
                  ? "bg-[#FAF5DF] text-[#B89A20] font-semibold"
                  : secondary
                    ? "text-[#999999] hover:bg-[#FAFAF8] hover:text-[#555555]"
                    : "text-[#555555] hover:bg-[#FAFAF8] hover:text-[#222222]"
              )}
            >
              <Icon className={clsx(
                "flex-shrink-0",
                secondary ? "w-4 h-4" : "w-5 h-5",
                active ? "stroke-[2.0] text-[#D4AF37]" : "stroke-[1.5]"
              )} />
              <span className="tracking-wide">{label}</span>
              {active && (
                <span className="ml-auto w-1 h-5 rounded-full bg-gradient-to-b from-[#D4AF37] to-[#B89A20]" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* ── フッター ── */}
      <div className="px-4 py-6 border-t border-[#E8E4DE]">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl text-[15px] text-[#888888] hover:bg-rose-50 hover:text-rose-500 transition-all duration-200 min-h-[52px]"
        >
          <LogOut className="w-5 h-5 flex-shrink-0 stroke-[1.5]" />
          <span className="tracking-wide">ログアウト</span>
        </button>
        <p className="text-[10px] text-[#C8C0B8] text-center mt-4 tracking-widest uppercase">
          Salon Planner v2.0
        </p>
      </div>
    </aside>
  )
}
