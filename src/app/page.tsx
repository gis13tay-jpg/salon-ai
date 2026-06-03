import { supabase, SALON_ID } from "@/lib/supabase"
import { addDays, format, startOfMonth, endOfMonth, subMonths } from "@/lib/date"
import Link from "next/link"
import { Users, TrendingUp, ShoppingBag, CalendarCheck, ArrowRight, Sparkles } from "lucide-react"

async function getDashboardData() {
  const now = new Date()
  const thisMonthStart = format(startOfMonth(now))
  const thisMonthEnd = format(endOfMonth(now))
  const lastMonthStart = format(startOfMonth(subMonths(now, 1)))
  const lastMonthEnd = format(endOfMonth(subMonths(now, 1)))

  const [visitsThisMonth, purchasesThisMonth, visitsLastMonth, purchasesLastMonth, customers] =
    await Promise.all([
      supabase
        .from("visits")
        .select("treatment_price, customer_id")
        .eq("salon_id", SALON_ID)
        .gte("visited_at", thisMonthStart)
        .lte("visited_at", thisMonthEnd),
      supabase
        .from("purchases")
        .select("unit_price, quantity")
        .eq("salon_id", SALON_ID)
        .gte("purchased_at", thisMonthStart)
        .lte("purchased_at", thisMonthEnd),
      supabase
        .from("visits")
        .select("treatment_price")
        .eq("salon_id", SALON_ID)
        .gte("visited_at", lastMonthStart)
        .lte("visited_at", lastMonthEnd),
      supabase
        .from("purchases")
        .select("unit_price, quantity")
        .eq("salon_id", SALON_ID)
        .gte("purchased_at", lastMonthStart)
        .lte("purchased_at", lastMonthEnd),
      supabase
        .from("customers")
        .select("id, visit_cycle_days")
        .eq("salon_id", SALON_ID),
    ])

  const treatmentSalesThis = (visitsThisMonth.data ?? []).reduce((s, v) => s + v.treatment_price, 0)
  const productSalesThis = (purchasesThisMonth.data ?? []).reduce(
    (s, p) => s + p.unit_price * p.quantity,
    0
  )
  const totalSalesThis = treatmentSalesThis + productSalesThis

  const treatmentSalesLast = (visitsLastMonth.data ?? []).reduce((s, v) => s + v.treatment_price, 0)
  const productSalesLast = (purchasesLastMonth.data ?? []).reduce(
    (s, p) => s + p.unit_price * p.quantity,
    0
  )
  const totalSalesLast = treatmentSalesLast + productSalesLast

  const visitCount = new Set((visitsThisMonth.data ?? []).map((v) => v.customer_id)).size
  const avgSpend = visitCount > 0 ? Math.round(totalSalesThis / visitCount) : 0

  // 今月来店対象者数
  const allCustomers = customers.data ?? []
  const today = new Date()
  let thisMonthTargets = 0
  for (const c of allCustomers) {
    if (!c.visit_cycle_days) continue
    const dueDate = addDays(today, -c.visit_cycle_days)
    if (dueDate >= startOfMonth(today) && dueDate <= endOfMonth(today)) thisMonthTargets++
  }

  return {
    totalSalesThis,
    totalSalesLast,
    treatmentSalesThis,
    productSalesThis,
    treatmentSalesLast,
    productSalesLast,
    visitCount,
    avgSpend,
    thisMonthTargets,
    customerCount: allCustomers.length,
  }
}

function calcDiff(a: number, b: number): number | null {
  if (b === 0) return null
  return ((a - b) / b) * 100
}

export default async function DashboardPage() {
  const d = await getDashboardData()
  const totalDiff = calcDiff(d.totalSalesThis, d.totalSalesLast)
  const productDiff = calcDiff(d.productSalesThis, d.productSalesLast)
  const treatmentDiff = calcDiff(d.treatmentSalesThis, d.treatmentSalesLast)

  const aiComments = buildAiComments(d, totalDiff, productDiff)
  const currentMonth =
    `${new Date().getFullYear()}年${new Date().getMonth() + 1}月`

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-stone-800">ダッシュボード</h1>
        <p className="text-sm text-stone-500 mt-1">{currentMonth}の状況</p>
      </div>

      {/* KPIカード */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard
          label="今月の総売上"
          value={`¥${d.totalSalesThis.toLocaleString()}`}
          diff={totalDiff}
          icon={<TrendingUp className="w-5 h-5 text-rose-400" />}
        />
        <KpiCard
          label="施術売上"
          value={`¥${d.treatmentSalesThis.toLocaleString()}`}
          diff={treatmentDiff}
          icon={<TrendingUp className="w-5 h-5 text-pink-400" />}
        />
        <KpiCard
          label="物販売上"
          value={`¥${d.productSalesThis.toLocaleString()}`}
          diff={productDiff}
          icon={<ShoppingBag className="w-5 h-5 text-amber-400" />}
        />
        <KpiCard
          label="来店人数"
          value={`${d.visitCount}名`}
          sub={`客単価 ¥${d.avgSpend.toLocaleString()}`}
          icon={<Users className="w-5 h-5 text-sky-400" />}
        />
      </div>

      {/* AIコメント */}
      <div className="bg-white rounded-2xl border border-rose-100 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-rose-400" />
          <h2 className="font-semibold text-stone-800">AI分析コメント</h2>
          <span className="ml-auto text-xs text-stone-400">データ自動分析</span>
        </div>
        <ul className="space-y-3">
          {aiComments.map((c, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-stone-700">
              <span className="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full bg-rose-50 text-rose-500 text-xs flex items-center justify-center font-bold">
                {i + 1}
              </span>
              {c}
            </li>
          ))}
        </ul>
      </div>

      {/* クイックリンク */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <QuickLink
          href="/this-month"
          icon={<CalendarCheck className="w-5 h-5 text-emerald-500" />}
          label="今月の来店対象者"
          desc={`${d.thisMonthTargets}名が来店目安時期です`}
        />
        <QuickLink
          href="/sales"
          icon={<BarChart2Icon />}
          label="売上分析を見る"
          desc="月別グラフと詳細データ"
        />
      </div>
    </div>
  )
}

function buildAiComments(
  d: Awaited<ReturnType<typeof getDashboardData>>,
  totalDiff: number | null,
  productDiff: number | null
) {
  const comments: string[] = []

  if (totalDiff !== null) {
    if (totalDiff >= 0) {
      comments.push(
        `今月の総売上は先月比 +${totalDiff.toFixed(1)}% で順調に推移しています。`
      )
    } else {
      comments.push(
        `今月の総売上は先月比 ${totalDiff.toFixed(1)}% と落ち込んでいます。来店促進の施策を検討してください。`
      )
    }
  }

  if (productDiff !== null) {
    if (productDiff < -10) {
      comments.push(
        `物販売上が先月より ${Math.abs(productDiff).toFixed(1)}% 弱くなっています。施術後の商品提案を意識してみましょう。`
      )
    } else if (productDiff >= 0) {
      comments.push(
        `物販売上は先月比 +${productDiff.toFixed(1)}% と好調です。引き続き商品提案を続けましょう。`
      )
    }
  }

  if (d.thisMonthTargets > 0) {
    comments.push(
      `来店周期から算出した今月の来店対象者が ${d.thisMonthTargets}名います。早めにご案内を検討してください。`
    )
  }

  if (comments.length === 0) {
    comments.push(
      "データが蓄積されるとAI分析コメントが表示されます。まず顧客・来店記録を登録してください。"
    )
  }

  return comments
}

function KpiCard({
  label,
  value,
  sub,
  diff,
  icon,
}: {
  label: string
  value: string
  sub?: string
  diff?: number | null
  icon: React.ReactNode
}) {
  return (
    <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-stone-500">{label}</span>
        {icon}
      </div>
      <p className="text-xl font-bold text-stone-800">{value}</p>
      {sub && <p className="text-xs text-stone-500">{sub}</p>}
      {diff !== undefined && diff !== null && (
        <p className={`text-xs font-medium ${diff >= 0 ? "text-emerald-600" : "text-red-500"}`}>
          {diff >= 0 ? "▲" : "▼"} {Math.abs(diff).toFixed(1)}% 先月比
        </p>
      )}
    </div>
  )
}

function BarChart2Icon() {
  return (
    <svg
      className="w-5 h-5 text-blue-500"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      viewBox="0 0 24 24"
    >
      <rect x="18" y="3" width="3" height="18" rx="1" />
      <rect x="11" y="8" width="3" height="13" rx="1" />
      <rect x="4" y="13" width="3" height="8" rx="1" />
    </svg>
  )
}

function QuickLink({
  href,
  icon,
  label,
  desc,
}: {
  href: string
  icon: React.ReactNode
  label: string
  desc: string
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 bg-white rounded-2xl border border-stone-100 shadow-sm p-5 hover:border-rose-200 hover:shadow-md transition-all group"
    >
      <div className="w-10 h-10 rounded-xl bg-stone-50 flex items-center justify-center">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-stone-800 text-sm">{label}</p>
        <p className="text-xs text-stone-500 mt-0.5">{desc}</p>
      </div>
      <ArrowRight className="w-4 h-4 text-stone-300 group-hover:text-rose-400 transition-colors" />
    </Link>
  )
}
