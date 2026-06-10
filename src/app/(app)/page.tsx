import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId, getStore } from "@/lib/auth"
import {
  format, startOfMonth, endOfMonth,
  subMonths, parseDate, addDays, diffDays,
} from "@/lib/date"
import Link from "next/link"
import { Card } from "@/components/ui/Card"
import {
  Users, TrendingUp, ShoppingBag, CalendarX, Calendar,
  Star, Settings, ArrowRight, AlertTriangle, Sparkles,
} from "lucide-react"
import AiAnalysisSection from "./AiAnalysisSection"
import TodayAppointments from "./TodayAppointments"
import { calcChurnRisks } from "@/lib/churn"
import { generateTodayTasks, ActionTask } from "@/lib/tasks"
import { detectAnomalies, buildAnomalyComment, MonthMetrics } from "@/lib/anomaly"

/* ──────────────────────────────────────────────────
   データ取得（全ダッシュボードデータを1回で取得）
────────────────────────────────────────────────── */
async function getDashboard(SALON_ID: string) {
  const supabase = await createSupabaseServer()
  const now = new Date()
  const s0 = format(startOfMonth(now))
  const e0 = format(endOfMonth(now))
  const s1 = format(startOfMonth(subMonths(now, 1)))
  const e1 = format(endOfMonth(subMonths(now, 1)))

  const threeMonthsAgo = new Date()
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)
  const cutoff3m = threeMonthsAgo.toISOString().slice(0, 10)

  const [
    vThis, pThis, vLast, pLast,
    customers, allVisits, topProducts, purchases3m,
  ] = await Promise.all([
    supabase.from("visits").select("treatment_price,customer_id").eq("salon_id", SALON_ID).gte("visited_at", s0).lte("visited_at", e0),
    supabase.from("purchases").select("unit_price,quantity,customer_id").eq("salon_id", SALON_ID).gte("purchased_at", s0).lte("purchased_at", e0),
    supabase.from("visits").select("treatment_price,customer_id").eq("salon_id", SALON_ID).gte("visited_at", s1).lte("visited_at", e1),
    supabase.from("purchases").select("unit_price,quantity,customer_id").eq("salon_id", SALON_ID).gte("purchased_at", s1).lte("purchased_at", e1),
    supabase.from("customers").select("id,name,birth_date,visit_cycle_days").eq("salon_id", SALON_ID),
    supabase.from("visits").select("customer_id,visited_at").eq("salon_id", SALON_ID).order("visited_at", { ascending: false }),
    supabase.from("purchases").select("product_name,unit_price,quantity").eq("salon_id", SALON_ID).gte("purchased_at", s0).lte("purchased_at", e0),
    supabase.from("purchases").select("customer_id,purchased_at").eq("salon_id", SALON_ID).gte("purchased_at", cutoff3m),
  ])

  // ── 今月 KPI ──
  const treatThis  = (vThis.data ?? []).reduce((s, v) => s + v.treatment_price, 0)
  const prodThis   = (pThis.data ?? []).reduce((s, p) => s + p.unit_price * p.quantity, 0)
  const treatLast  = (vLast.data ?? []).reduce((s, v) => s + v.treatment_price, 0)
  const prodLast   = (pLast.data ?? []).reduce((s, p) => s + p.unit_price * p.quantity, 0)

  const visitCustThis = new Set((vThis.data ?? []).map(v => v.customer_id))
  const purchCustThis = new Set((pThis.data ?? []).map(p => p.customer_id))
  const visitCntThis  = visitCustThis.size
  const visitCntLast  = new Set((vLast.data ?? []).map(v => v.customer_id)).size
  const purchCntLast  = new Set((pLast.data ?? []).map(p => p.customer_id)).size

  const totalThis = treatThis + prodThis
  const totalLast = treatLast + prodLast
  const avgSpendThis = visitCntThis > 0 ? Math.round(totalThis / visitCntThis) : 0
  const avgSpendLast = visitCntLast > 0 ? Math.round(totalLast / visitCntLast) : 0
  const prodRateThis = visitCntThis > 0 ? Math.round((purchCustThis.size / visitCntThis) * 100) : 0
  const prodRateLast = visitCntLast > 0 ? Math.round((purchCntLast / visitCntLast) * 100) : 0

  const pct = (a: number, b: number) => b === 0 ? null : Math.round(((a - b) / b) * 100 * 10) / 10

  // ── 顧客アラート ──
  const lastVisitMap: Record<string, string> = {}
  for (const v of allVisits.data ?? []) {
    if (!lastVisitMap[v.customer_id]) lastVisitMap[v.customer_id] = v.visited_at
  }
  const allCust = customers.data ?? []
  const today   = new Date()
  const mStart  = startOfMonth(today)
  const mEnd    = endOfMonth(today)
  let overdueCount = 0, thisMonthTargets = 0
  const birthdaySoon: { id: string; name: string; birth_date: string }[] = []
  const recentlyLost: { id: string; name: string; days: number }[] = []

  for (const c of allCust) {
    const last = lastVisitMap[c.id] ?? null
    if (c.visit_cycle_days && last) {
      const due = addDays(parseDate(last), c.visit_cycle_days)
      if (due < today) overdueCount++
      if (due >= mStart && due <= mEnd) thisMonthTargets++
    }
    if (c.birth_date) {
      const bd = new Date(c.birth_date)
      const thisYear = new Date(today.getFullYear(), bd.getMonth(), bd.getDate())
      const d = diffDays(thisYear, today)
      if (d >= 0 && d <= 14) birthdaySoon.push({ id: c.id, name: c.name, birth_date: c.birth_date })
    }
    if (last) {
      const days = diffDays(today, parseDate(last))
      if (days >= 90) recentlyLost.push({ id: c.id, name: c.name, days })
    }
  }

  // ── 売れ筋 ──
  const productMap: Record<string, number> = {}
  for (const p of topProducts.data ?? []) {
    productMap[p.product_name] = (productMap[p.product_name] ?? 0) + p.unit_price * p.quantity
  }
  const topProductList = Object.entries(productMap).sort((a, b) => b[1] - a[1]).slice(0, 3)

  // ── 離脱危険 ──
  const churnRisks = calcChurnRisks(allCust, allVisits.data ?? [])
  const churnCount = churnRisks.length

  // ── 今日やること ──
  const tasks = generateTodayTasks({
    customers: allCust,
    allVisits: allVisits.data ?? [],
    recentPurchases: purchases3m.data ?? [],
    churnRisks,
    maxTasks: 5,
  })

  // ── 売上異常検知 ──
  const curMetrics: MonthMetrics = {
    totalSales:  totalThis,
    treatSales:  treatThis,
    prodSales:   prodThis,
    visitCount:  visitCntThis,
    avgSpend:    avgSpendThis,
    productRate: prodRateThis,
  }
  const prvMetrics: MonthMetrics = {
    totalSales:  totalLast,
    treatSales:  treatLast,
    prodSales:   prodLast,
    visitCount:  visitCntLast,
    avgSpend:    avgSpendLast,
    productRate: prodRateLast,
  }
  const anomalies   = detectAnomalies(curMetrics, prvMetrics)
  const anomalyMsg  = buildAnomalyComment(anomalies)

  return {
    treatThis, prodThis, totalThis, totalLast, visitCntThis,
    avgSpendThis, prodRateThis,
    totalDiff: pct(totalThis, totalLast),
    treatDiff: pct(treatThis, treatLast),
    prodDiff:  pct(prodThis, prodLast),
    overdueCount, thisMonthTargets,
    birthdaySoon, recentlyLost, topProductList,
    churnCount, churnRisks,
    tasks, anomalies, anomalyMsg,
  }
}

const TASK_ICONS = {
  follow_up:       <AlertTriangle className="w-3.5 h-3.5" />,
  next_visit:      <Calendar className="w-3.5 h-3.5" />,
  product_suggest: <ShoppingBag className="w-3.5 h-3.5" />,
} as const

const TASK_COLORS = {
  follow_up:       "text-rose-600",
  next_visit:      "text-amber-600",
  product_suggest: "text-[#6050A0]",
} as const

/* ──────────────────────────────────────────────────
   ページ
────────────────────────────────────────────────── */
export default async function DashboardPage() {
  const SALON_ID = await requireStoreId()
  const store = await getStore()
  const d = await getDashboard(SALON_ID)
  const now = new Date()
  const monthLabel = `${now.getFullYear()}年${now.getMonth() + 1}月`
  const daysJa = ["日","月","火","水","木","金","土"]
  const dateLabel = `${now.getMonth() + 1}月${now.getDate()}日（${daysJa[now.getDay()]}）`

  return (
    <div className="max-w-2xl space-y-8">

      {/* ══════════════════════════════════
          ① ヘッダー
      ══════════════════════════════════ */}
      <div className="flex items-start justify-between">
        <div>
          <p className="section-label mb-2">{dateLabel}</p>
          <h1 className="font-mincho text-[28px] text-[#222222] tracking-[0.08em] leading-tight">
            {monthLabel}
          </h1>
          <p className="text-[14px] text-[#888888] mt-1.5">{store?.name ?? "サロン"} のレポート</p>
        </div>
        <Link href="/sales/new"
          className="flex items-center gap-2 bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white px-5 py-3 rounded-xl text-[15px] font-semibold tracking-wide shadow-[0_2px_12px_rgba(212,175,55,0.32)] hover:-translate-y-0.5 transition-all min-h-[48px]">
          + 来店記録
        </Link>
      </div>

      <div className="w-full h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-30" />

      {/* ══════════════════════════════════
          ② 今日やること（最最重要）
          「今日何をすれば売上が上がるか」
      ══════════════════════════════════ */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <div>
            <span className="gold-bar" />
            <div className="flex items-center gap-3">
              <h2 className="font-mincho text-[22px] text-[#222222] tracking-wide">今日やること</h2>
            </div>
            {d.tasks.length > 0 && (
              <p className="text-[13px] text-[#888888] mt-1 ml-8">
                {d.tasks.length}件のアクションが待っています
              </p>
            )}
          </div>
          <Link href="/action"
            className="text-[13px] text-[#B89A20] border border-[rgba(212,175,55,0.40)] px-3 py-2 rounded-xl hover:bg-[#FAF5DF] transition-all">
            すべて見る →
          </Link>
        </div>

        {d.tasks.length === 0 ? (
          <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-8 text-center shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
            <p className="text-[15px] text-[#888888]">今日のアクションはありません</p>
            <p className="text-[13px] text-[#C8C0B8] mt-1">データが蓄積されると自動でアクションが生成されます</p>
          </div>
        ) : (
          <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl overflow-hidden shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
            {d.tasks.map((task, i) => (
              <Link key={task.id} href={`/action`}
                className={`flex items-center gap-4 px-5 py-4 hover:bg-[#FAFAF8] transition-colors group ${
                  i < d.tasks.length - 1 ? "border-b border-[#F0EDE8]" : ""
                }`}>
                {/* 番号 */}
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white text-[12px] font-bold flex items-center justify-center flex-shrink-0">
                  {i + 1}
                </div>
                {/* 内容 */}
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold text-[#222222] truncate">{task.label}</p>
                  <p className="text-[12px] text-[#888888] truncate">{task.description}</p>
                </div>
                {/* タイプアイコン */}
                <span className={`flex-shrink-0 ${TASK_COLORS[task.type]}`}>
                  {TASK_ICONS[task.type]}
                </span>
                <ArrowRight className="w-4 h-4 text-[#C8C0B8] group-hover:text-[#D4AF37] transition-colors flex-shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ══════════════════════════════════
          ③ 売上異常検知 アラート
      ══════════════════════════════════ */}
      {d.anomalyMsg && (
        <div className={`rounded-2xl border p-5 flex items-start gap-3 ${
          d.anomalies.some(a => a.severity === "alert")
            ? "bg-rose-50 border-rose-100"
            : d.anomalies.some(a => a.severity === "warning")
              ? "bg-amber-50 border-amber-100"
              : "bg-emerald-50 border-emerald-100"
        }`}>
          <AlertTriangle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
            d.anomalies.some(a => a.severity === "alert") ? "text-rose-500" :
            d.anomalies.some(a => a.severity === "warning") ? "text-amber-500" :
            "text-emerald-500"
          }`} />
          <div className="flex-1">
            <p className="text-[13px] font-semibold tracking-[0.12em] uppercase text-[#888888] mb-1">
              AI 店長コメント
            </p>
            <p className="text-[15px] text-[#222222] leading-relaxed">{d.anomalyMsg}</p>
            {/* 変化が大きい指標をコンパクト表示 */}
            <div className="flex flex-wrap gap-2 mt-3">
              {d.anomalies.slice(0, 3).map(a => (
                <span key={a.key} className={`text-[12px] font-semibold px-2.5 py-1 rounded-full ${
                  a.severity === "alert"   ? "bg-rose-100 text-rose-700" :
                  a.severity === "warning" ? "bg-amber-100 text-amber-700" :
                  "bg-emerald-100 text-emerald-700"
                }`}>
                  {a.label} {a.changePct > 0 ? "+" : ""}{a.changePct}%
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="w-full h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-30" />

      {/* ══════════════════════════════════
          ④ 今月のKPI（離脱危険数を追加）
      ══════════════════════════════════ */}
      <section>
        <p className="section-label mb-5">今月の実績</p>

        {/* 総売上ヒーロー */}
        <div className="bg-white border border-[rgba(212,175,55,0.25)] rounded-2xl p-7 mb-4 shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
          <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#888888] mb-3">今月の総売上</p>
          <div className="flex items-end gap-4">
            <p className="text-[44px] font-bold text-[#222222] leading-none tracking-tight">
              ¥{d.totalThis.toLocaleString()}
            </p>
            {d.totalDiff !== null && (
              <span className={`text-[13px] font-semibold px-2.5 py-1 rounded-full mb-1 ${
                d.totalDiff >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
              }`}>
                {d.totalDiff >= 0 ? "▲" : "▼"} {Math.abs(d.totalDiff).toFixed(1)}% 先月比
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-5 mt-4 pt-4 border-t border-[#E8E4DE]">
            {[
              { label: "施術売上", value: `¥${d.treatThis.toLocaleString()}` },
              { label: "物販売上", value: `¥${d.prodThis.toLocaleString()}` },
              { label: "来店数",   value: `${d.visitCntThis}名` },
              { label: "客単価",   value: `¥${d.avgSpendThis.toLocaleString()}` },
            ].map(item => (
              <div key={item.label}>
                <p className="text-[11px] text-[#888888] mb-0.5">{item.label}</p>
                <p className="text-[17px] font-semibold text-[#222222]">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 3列 KPI */}
        <div className="grid grid-cols-3 gap-3">
          {/* 物販率 */}
          <div className="bg-[#FDF0F3] border border-[rgba(212,175,55,0.18)] rounded-2xl p-4 text-center shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
            <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#888888] mb-2">物販率</p>
            <p className="text-[30px] font-bold text-[#222222] leading-none">
              {d.prodRateThis}<span className="text-[16px] font-normal">%</span>
            </p>
          </div>
          {/* 離脱危険 */}
          <Link href="/churn-risk">
            <div className={`rounded-2xl p-4 text-center shadow-[0_2px_12px_rgba(0,0,0,0.04)] border cursor-pointer hover:-translate-y-0.5 transition-all ${
              d.churnCount > 0
                ? "bg-rose-50 border-rose-100"
                : "bg-[#FAF5DF] border-[rgba(212,175,55,0.22)]"
            }`}>
              <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#888888] mb-2">フォロー推奨</p>
              <p className={`text-[30px] font-bold leading-none ${d.churnCount > 0 ? "text-rose-600" : "text-[#222222]"}`}>
                {d.churnCount}<span className="text-[16px] font-normal text-[#888888] ml-1">名</span>
              </p>
            </div>
          </Link>
          {/* 未来店アラート */}
          <Link href="/churn-risk">
            <div className="bg-white border border-[rgba(212,175,55,0.18)] rounded-2xl p-4 text-center shadow-[0_2px_12px_rgba(0,0,0,0.04)] cursor-pointer hover:-translate-y-0.5 transition-all">
              <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#888888] mb-2">未来店アラート</p>
              <p className="text-[30px] font-bold text-[#222222] leading-none">
                {d.overdueCount}<span className="text-[16px] font-normal text-[#888888] ml-1">名</span>
              </p>
            </div>
          </Link>
        </div>
      </section>

      <div className="w-full h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-30" />

      {/* ══════════════════════════════════
          ⑤ 今日のお客様（予約）
      ══════════════════════════════════ */}
      <TodayAppointments salonId={SALON_ID} />

      <div className="w-full h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-30" />

      {/* ══════════════════════════════════
          ⑥ AI 経営分析
      ══════════════════════════════════ */}
      <section>
        <div className="mb-6">
          <span className="gold-bar" />
          <h2 className="font-mincho text-[22px] text-[#222222] tracking-[0.06em]">AIマネージャーからの提案</h2>
          <p className="text-[14px] text-[#888888] mt-1">データに基づいた改善提案</p>
        </div>
        <AiAnalysisSection />
      </section>

      <div className="w-full h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-30" />

      {/* ══════════════════════════════════
          ⑦ 顧客フォローアップ
      ══════════════════════════════════ */}
      {(d.birthdaySoon.length > 0 || d.recentlyLost.length > 0) && (
        <section>
          <p className="section-label mb-5">顧客フォローアップ</p>
          <div className="space-y-4">
            {d.birthdaySoon.length > 0 && (
              <Card>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-8 h-8 rounded-full bg-[#FAF5DF] flex items-center justify-center">
                    <Star className="w-4 h-4 text-[#D4AF37]" />
                  </div>
                  <div>
                    <p className="text-[16px] font-semibold text-[#222222]">誕生日が近い顧客</p>
                    <p className="text-[13px] text-[#888888]">今後14日以内</p>
                  </div>
                </div>
                {d.birthdaySoon.map((c, i) => {
                  const bd = new Date(c.birth_date)
                  return (
                    <Link key={c.id} href={`/customers/${c.id}`}
                      className={`flex items-center justify-between py-3.5 hover:opacity-70 ${i < d.birthdaySoon.length - 1 ? "border-b border-[#E8E4DE]" : ""}`}>
                      <span className="text-[16px] text-[#222222]">{c.name}</span>
                      <span className="text-[14px] text-[#D4AF37] font-medium">
                        {bd.getMonth() + 1}/{bd.getDate()}
                      </span>
                    </Link>
                  )
                })}
              </Card>
            )}
            {d.recentlyLost.length > 0 && (
              <Card>
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center">
                      <CalendarX className="w-4 h-4 text-[#C0506A]" />
                    </div>
                    <div>
                      <p className="text-[16px] font-semibold text-[#222222]">90日以上未来店</p>
                    </div>
                  </div>
                  <Link href="/churn-risk" className="text-[13px] text-[#B89A20] hover:opacity-70">すべて →</Link>
                </div>
                {d.recentlyLost.slice(0, 3).map((c, i) => (
                  <Link key={c.id} href={`/customers/${c.id}`}
                    className={`flex items-center justify-between py-3.5 hover:opacity-70 ${i < Math.min(2, d.recentlyLost.length - 1) ? "border-b border-[#E8E4DE]" : ""}`}>
                    <span className="text-[16px] text-[#222222]">{c.name}</span>
                    <span className="text-[14px] text-[#C0506A] font-medium">{c.days}日経過</span>
                  </Link>
                ))}
              </Card>
            )}
          </div>
        </section>
      )}

      {/* ══════════════════════════════════
          ⑧ 売れ筋商品
      ══════════════════════════════════ */}
      {d.topProductList.length > 0 && (
        <section>
          <p className="section-label mb-4">今月の売れ筋商品</p>
          <Card>
            {d.topProductList.map(([name, total], i) => (
              <div key={name} className={`flex items-center gap-4 py-4 ${i < d.topProductList.length - 1 ? "border-b border-[#E8E4DE]" : ""}`}>
                <span className="font-mincho text-[16px] text-[#D4AF37] w-6 text-center flex-shrink-0">
                  {["Ⅰ","Ⅱ","Ⅲ"][i]}
                </span>
                <span className="text-[16px] text-[#222222] flex-1 truncate">{name}</span>
                <span className="text-[16px] font-semibold text-[#222222]">¥{total.toLocaleString()}</span>
              </div>
            ))}
          </Card>
        </section>
      )}

      {/* ══════════════════════════════════
          ⑨ クイックアクセス
      ══════════════════════════════════ */}
      <section>
        <p className="section-label mb-4">クイックアクセス</p>
        <div className="grid grid-cols-2 gap-3">
          {[
            { href: "/action",      label: "今日やること",       icon: AlertTriangle, accent: true },
            { href: "/churn-risk",  label: "フォロー推奨顧客",   icon: AlertTriangle, accent: false },
            { href: "/insights",    label: "AIマネージャー",    icon: Sparkles },
            { href: "/customers/new", label: "顧客を登録",     icon: Users },
            { href: "/sales/new",   label: "来店を記録",       icon: TrendingUp },
            { href: "/settings",    label: "店舗設定",         icon: Settings },
          ].map(({ href, label, icon: Icon, accent }) => (
            <Link key={href} href={href}
              className={`flex items-center gap-3 rounded-2xl border p-4 hover:-translate-y-0.5 transition-all duration-200 group shadow-[0_2px_12px_rgba(0,0,0,0.04)] min-h-[64px] ${
                accent
                  ? "bg-[#FAF5DF] border-[rgba(212,175,55,0.35)] hover:border-[#D4AF37]"
                  : "bg-white border-[rgba(212,175,55,0.20)] hover:border-[#D4AF37]"
              }`}>
              <Icon className="w-5 h-5 text-[#D4AF37] flex-shrink-0 stroke-[1.5]" />
              <span className="text-[15px] font-medium text-[#222222] tracking-wide">{label}</span>
              <ArrowRight className="w-4 h-4 text-[#C8C0B8] group-hover:text-[#D4AF37] ml-auto transition-colors" />
            </Link>
          ))}
        </div>
      </section>

    </div>
  )
}
