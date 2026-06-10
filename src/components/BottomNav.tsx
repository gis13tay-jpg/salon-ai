"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { clsx } from "clsx"
import { Home, Users, Zap, Sparkles, MessageCircle } from "lucide-react"

const tabs = [
  { href: "/",         label: "ホーム",     icon: Home },
  { href: "/action",   label: "やること",   icon: Zap },
  { href: "/insights", label: "インサイト", icon: Sparkles },
  { href: "/ai-partner", label: "パートナー", icon: MessageCircle },
  { href: "/customers",label: "顧客",       icon: Users },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 safe-bottom"
      style={{
        background: "rgba(255,255,255,0.96)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderTop: "1px solid #E8E4DE",
      }}
    >
      <div className="flex">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex-1 flex flex-col items-center justify-center py-3 gap-1 relative transition-all duration-200",
                active ? "text-[#D4AF37]" : "text-[#AAAAAA]"
              )}
            >
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-gradient-to-r from-[#D4AF37] to-[#B89A20] rounded-b-full" />
              )}
              <Icon className={clsx(
                "w-5 h-5 transition-all",
                active ? "stroke-[2.2]" : "stroke-[1.5]"
              )} />
              <span className={clsx(
                "text-[11px] tracking-wide",
                active ? "font-bold" : "font-medium"
              )}>
                {label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
