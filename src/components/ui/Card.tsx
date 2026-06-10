import { clsx } from "clsx"

/* ============================================================
   Card — 白背景・薄いゴールドボーダー・極薄シャドウ
   ============================================================ */
export function Card({
  children,
  className,
  noPad,
  variant = "default",
}: {
  children: React.ReactNode
  className?: string
  noPad?: boolean
  variant?: "default" | "gold" | "pink" | "lavender"
}) {
  const variants = {
    default:  "bg-white border border-[rgba(212,175,55,0.20)] shadow-[0_2px_20px_rgba(0,0,0,0.05)]",
    gold:     "bg-[#FAF5DF] border border-[rgba(212,175,55,0.35)] shadow-[0_2px_16px_rgba(212,175,55,0.08)]",
    pink:     "bg-[#FDF0F3] border border-[rgba(212,175,55,0.18)] shadow-[0_2px_16px_rgba(0,0,0,0.04)]",
    lavender: "bg-[#F3F0FB] border border-[rgba(212,175,55,0.18)] shadow-[0_2px_16px_rgba(0,0,0,0.04)]",
  }
  return (
    <div className={clsx("rounded-2xl", variants[variant], !noPad && "p-6", className)}>
      {children}
    </div>
  )
}

/* ============================================================
   KpiCard — KPI数値を大きく・一目で把握
   ============================================================ */
export function KpiCard({
  label,
  value,
  sub,
  diff,
  accent = "default",
}: {
  label: string
  value: string
  sub?: string
  diff?: number | null
  accent?: "default" | "gold" | "pink" | "lavender"
}) {
  const bg = {
    default:  "bg-white border-[rgba(212,175,55,0.20)]",
    gold:     "bg-[#FAF5DF] border-[rgba(212,175,55,0.35)]",
    pink:     "bg-[#FDF0F3] border-[rgba(212,175,55,0.20)]",
    lavender: "bg-[#F3F0FB] border-[rgba(212,175,55,0.20)]",
  }
  const positive = diff !== undefined && diff !== null && diff >= 0

  return (
    <div className={clsx(
      "rounded-2xl border p-5 shadow-[0_2px_16px_rgba(0,0,0,0.04)]",
      bg[accent]
    )}>
      {/* ラベル */}
      <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#888888] mb-3">
        {label}
      </p>
      {/* KPI数値: 34px — 一目で把握 */}
      <p className="text-[34px] font-bold tracking-tight text-[#222222] leading-none">
        {value}
      </p>
      {sub && (
        <p className="text-[12px] text-[#888888] mt-2 leading-relaxed">{sub}</p>
      )}
      {diff !== undefined && diff !== null && (
        <span className={clsx(
          "inline-flex items-center mt-2.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full",
          positive
            ? "bg-emerald-50 text-emerald-600"
            : "bg-rose-50 text-rose-600"
        )}>
          {positive ? "▲" : "▼"} {Math.abs(diff).toFixed(1)}%
          <span className="ml-1 font-normal opacity-70">先月比</span>
        </span>
      )}
    </div>
  )
}

/* ============================================================
   SectionHeader — ゴールドバー付きの見出し
   ============================================================ */
export function SectionHeader({
  label,
  sub,
  action,
  bar = false,
}: {
  label: string
  sub?: string
  action?: React.ReactNode
  bar?: boolean
}) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        {bar && <span className="gold-bar" />}
        {/* カードタイトル: 20px */}
        <h2 className="text-[20px] font-semibold text-[#222222] tracking-wide">{label}</h2>
        {sub && <p className="text-[14px] text-[#888888] mt-1">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

/* ============================================================
   PageHeader — ページ大見出し
   ============================================================ */
export function PageHeader({
  title,
  sub,
  action,
  back,
}: {
  title: string
  sub?: string
  action?: React.ReactNode
  back?: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 mb-8">
      <div className="flex items-start gap-3">
        {back}
        <div>
          <span className="gold-bar" />
          {/* ページタイトル: 24px */}
          <h1 className="text-[24px] font-bold text-[#222222] tracking-wide leading-tight">
            {title}
          </h1>
          {sub && <p className="text-[14px] text-[#888888] mt-1.5">{sub}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

/* ============================================================
   Badge
   ============================================================ */
export function Badge({
  children,
  variant = "default",
}: {
  children: React.ReactNode
  variant?: "default" | "gold" | "rose" | "sage" | "lavender"
}) {
  const styles = {
    default:  "bg-[#F0EDE8] text-[#555555]",
    gold:     "bg-[#FAF5DF] text-[#B89A20]",
    rose:     "bg-[#FDF0F3] text-[#C0506A]",
    sage:     "bg-emerald-50 text-emerald-700",
    lavender: "bg-[#F3F0FB] text-[#6050A0]",
  }
  return (
    <span className={clsx("badge", styles[variant])}>{children}</span>
  )
}

/* ============================================================
   EmptyState
   ============================================================ */
export function EmptyState({ message, sub }: { message: string; sub?: string }) {
  return (
    <div className="text-center py-16">
      <span className="gold-rule block w-12 mx-auto mb-6" />
      <p className="text-[15px] text-[#888888]">{message}</p>
      {sub && <p className="text-[13px] text-[#C8C0B8] mt-2">{sub}</p>}
      <span className="gold-rule block w-12 mx-auto mt-6" />
    </div>
  )
}
