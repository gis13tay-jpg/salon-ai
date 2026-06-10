"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Sparkles, RefreshCw, Target, TrendingUp, TrendingDown,
  Users, ShoppingBag, AlertCircle, ChevronDown, ChevronUp,
  Lightbulb, BarChart2, Clock,
} from "lucide-react"

/* ─── 型 ─────────────────────────────────────────── */
type StaffMetric = {
  name: string; visitCount: number; treatSales: number
  prodSales: number; avgSpend: number; prodRate: number; repeatRate: number
}
type Metrics = {
  totalThis: number; totalLast: number; totalDiff: number | null
  treatThis: number; prodSalesThis: number; visitCntThis: number
  avgSpendThis: number; prodRateThis: number; repeatThis: number
  overdueCount: number; predictedSales: number; daysElapsed: number
  daysInMonth: number; daysRemaining: number; monthlyGoal: number
  goalGap: number | null; visitsNeeded: number | null
  staffMetrics: StaffMetric[]
}
type Analysis = {
  sales_summary: string; decline_reasons: string; improvements: string[]
  staff_comments: Record<string, string>; prediction_comment: string; goal_comment: string
}
type ApiResult = { metrics: Metrics; analysis: Analysis }

const yen = (n: number) => `¥${n.toLocaleString()}`
const GOAL_KEY = "salon_monthly_goal"

/* ─── メインコンポーネント ──────────────────────── */
export default function AiAnalysisSection() {
  const [result, setResult]   = useState<ApiResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState("")
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [goalInput, setGoalInput] = useState(() =>
    typeof window !== "undefined" ? (localStorage.getItem(GOAL_KEY) ?? "") : ""
  )
  const [goal, setGoal] = useState(() => {
    if (typeof window === "undefined") return 0
    const saved = localStorage.getItem(GOAL_KEY)
    return saved ? parseInt(saved) : 0
  })
  const [goalEditing, setGoalEditing] = useState(false)

  const fetchAnalysis = useCallback(async (g?: number) => {
    setLoading(true); setError("")
    try {
      const res = await fetch("/api/ai-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ monthlyGoal: g ?? goal }),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error ?? "API エラー") }
      setResult(await res.json())
      setLastUpdated(new Date())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "不明なエラー")
    } finally {
      setLoading(false)
    }
  }, [goal])

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchAnalysis() }, [fetchAnalysis])

  function saveGoal() {
    const n = parseInt(goalInput.replace(/,/g, "")) || 0
    setGoal(n); localStorage.setItem(GOAL_KEY, String(n))
    setGoalEditing(false); fetchAnalysis(n)
  }

  if (error) return (
    <div className="bg-rose-50 border border-rose-100 rounded-2xl p-6 flex items-start gap-4">
      <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
      <div>
        <p className="text-[16px] font-semibold text-rose-600">AI分析エラー</p>
        <p className="text-[14px] text-rose-400 mt-1">{error}</p>
        <button onClick={() => fetchAnalysis()}
          className="mt-3 text-[14px] text-rose-500 border border-rose-200 rounded-xl px-4 py-2 hover:bg-rose-100 transition-colors">
          再試行
        </button>
      </div>
    </div>
  )

  return (
    <div className="space-y-5">
      {/* 更新ボタン */}
      <div className="flex items-center justify-end gap-3">
        {lastUpdated && (
          <span className="text-[12px] text-[#C8C0B8] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            {lastUpdated.getHours()}:{String(lastUpdated.getMinutes()).padStart(2, "0")} 更新
          </span>
        )}
        <button onClick={() => fetchAnalysis()} disabled={loading}
          className="flex items-center gap-2 text-[14px] text-[#555555] bg-white border border-[#E8E4DE] px-4 py-2.5 rounded-xl hover:border-[#D4AF37] hover:text-[#B89A20] transition-all disabled:opacity-50 min-h-[42px]">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          {loading ? "分析中..." : "更新"}
        </button>
      </div>

      {loading && !result ? <SkeletonCards /> : result ? (
        <>
          <GoalBar {...{ goal, goalInput, setGoalInput, goalEditing, setGoalEditing, saveGoal, metrics: result.metrics }} />
          <SalesSummaryCard metrics={result.metrics} analysis={result.analysis} />
          <ImprovementsCard  analysis={result.analysis} metrics={result.metrics} />
          <PredictionCard    metrics={result.metrics} analysis={result.analysis} />
          {result.metrics.staffMetrics.length > 0 && (
            <StaffAnalysisCard metrics={result.metrics} analysis={result.analysis} />
          )}
        </>
      ) : null}
    </div>
  )
}

/* ─── 月間目標バー ──────────────────────────────── */
function GoalBar({ goal, goalInput, setGoalInput, goalEditing, setGoalEditing, saveGoal, metrics }: {
  goal: number; goalInput: string; setGoalInput: (v: string) => void
  goalEditing: boolean; setGoalEditing: (v: boolean) => void
  saveGoal: () => void; metrics: Metrics
}) {
  const pct = goal > 0 ? Math.min(100, Math.round((metrics.predictedSales / goal) * 100)) : 0
  const achieved = goal > 0 && metrics.predictedSales >= goal

  return (
    <div className="bg-[#FAF5DF] border border-[rgba(212,175,55,0.35)] rounded-2xl p-6 shadow-[0_2px_16px_rgba(212,175,55,0.08)]">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <Target className="w-5 h-5 text-[#D4AF37]" />
          <p className="text-[18px] font-semibold text-[#222222] tracking-wide">月間売上目標</p>
        </div>
        {!goalEditing ? (
          <button onClick={() => setGoalEditing(true)}
            className="text-[14px] text-[#B89A20] hover:opacity-70 transition-opacity min-h-[36px] px-2">
            {goal > 0 ? "変更" : "+ 目標を設定"}
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-[14px] text-[#888888]">¥</span>
            <input className="w-36 text-[15px] border border-[#E8E4DE] rounded-xl px-3 py-2 text-right bg-white focus:outline-none focus:border-[#D4AF37] text-[#222222]"
              value={goalInput} onChange={e => setGoalInput(e.target.value)}
              placeholder="500000" onKeyDown={e => e.key === "Enter" && saveGoal()} autoFocus />
            <button onClick={saveGoal}
              className="text-[14px] bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white px-4 py-2 rounded-xl hover:-translate-y-0.5 transition-all min-h-[40px]">
              設定
            </button>
            <button onClick={() => setGoalEditing(false)} className="text-[14px] text-[#888888] px-2">✕</button>
          </div>
        )}
      </div>

      {goal > 0 ? (
        <>
          <div className="flex justify-between text-[14px] text-[#555555] mb-2.5">
            <span>月末予測達成率 <strong className={`text-[16px] ${achieved ? "text-emerald-600" : "text-[#D4AF37]"}`}>{pct}%</strong></span>
            <span>目標 <strong className="text-[#222222]">{yen(goal)}</strong></span>
          </div>
          <div className="h-2.5 bg-white rounded-full overflow-hidden border border-[rgba(212,175,55,0.20)]">
            <div className={`h-full rounded-full transition-all duration-700 ${achieved ? "bg-emerald-400" : "bg-gradient-to-r from-[#D4AF37] to-[#B89A20]"}`}
              style={{ width: `${pct}%` }} />
          </div>
          <div className="flex justify-between mt-3 text-[13px] text-[#888888]">
            <span>現在 {yen(metrics.totalThis)}</span>
            <span>月末予測 {yen(metrics.predictedSales)}</span>
          </div>
          {!achieved && metrics.goalGap && metrics.goalGap > 0 && (
            <p className="mt-3 text-[14px] text-[#B89A20] bg-white border border-[rgba(212,175,55,0.30)] rounded-xl px-4 py-3 leading-relaxed">
              目標まであと <strong>{yen(metrics.goalGap)}</strong>（残{metrics.daysRemaining}日）
              {metrics.visitsNeeded && ` — 来店あと約${metrics.visitsNeeded}名`}
            </p>
          )}
          {achieved && (
            <p className="mt-3 text-[14px] text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3">
              月末予測が目標を上回っています。このペースを維持しましょう。
            </p>
          )}
        </>
      ) : (
        <p className="text-[14px] text-[#C8C0B8] text-center py-3">
          目標を設定すると達成率・必要来店数が表示されます
        </p>
      )}
    </div>
  )
}

/* ─── 売上状況カード ─────────────────────────────── */
function SalesSummaryCard({ metrics: m, analysis: a }: { metrics: Metrics; analysis: Analysis }) {
  const isDown = m.totalDiff !== null && m.totalDiff < 0

  return (
    <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-6 shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
      <div className="flex items-center gap-3 mb-5">
        {isDown
          ? <TrendingDown className="w-5 h-5 text-[#C0506A]" />
          : <TrendingUp className="w-5 h-5 text-emerald-600" />}
        <p className="text-[18px] font-semibold text-[#222222] tracking-wide">今月の売上状況</p>
        {m.totalDiff !== null && (
          <span className={`ml-auto text-[12px] font-semibold px-3 py-1 rounded-full ${
            isDown ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600"
          }`}>
            {m.totalDiff >= 0 ? "▲" : "▼"} {Math.abs(m.totalDiff).toFixed(1)}% 先月比
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2.5 mb-5">
        {[
          { label: "総売上", value: yen(m.totalThis), sub: `先月 ${yen(m.totalLast)}` },
          { label: "施術売上", value: yen(m.treatThis), sub: "" },
          { label: "物販売上", value: yen(m.prodSalesThis), sub: "" },
          { label: "来店人数", value: `${m.visitCntThis}名`, sub: "" },
          { label: "客単価", value: yen(m.avgSpendThis), sub: "" },
          { label: "物販率", value: `${m.prodRateThis}%`, sub: "" },
        ].map(item => (
          <div key={item.label} className="bg-[#FAFAF8] rounded-xl px-3 py-3 text-center">
            <p className="text-[11px] text-[#888888] tracking-wide">{item.label}</p>
            <p className="text-[15px] font-bold text-[#222222] mt-1">{item.value}</p>
            {item.sub && <p className="text-[11px] text-[#C8C0B8] mt-0.5">{item.sub}</p>}
          </div>
        ))}
      </div>

      <AiComment text={a.sales_summary} />
      {a.decline_reasons && (
        <div className="mt-3"><AiComment text={a.decline_reasons} secondary /></div>
      )}
    </div>
  )
}

/* ─── 改善施策カード ─────────────────────────────── */
function ImprovementsCard({ analysis: a, metrics: m }: { analysis: Analysis; metrics: Metrics }) {
  const colors = [
    { bg: "bg-[#FDF0F3]", border: "border-[#EAC8D0]", text: "text-[#C0506A]" },
    { bg: "bg-[#FAF5DF]", border: "border-[rgba(212,175,55,0.40)]", text: "text-[#B89A20]" },
    { bg: "bg-[#F3F0FB]", border: "border-[#D0C8EC]", text: "text-[#6050A0]" },
  ]
  const icons = [
    <Users key={0} className="w-4 h-4" />,
    <ShoppingBag key={1} className="w-4 h-4" />,
    <TrendingUp key={2} className="w-4 h-4" />,
  ]

  return (
    <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-6 shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
      <div className="flex items-center gap-3 mb-5">
        <Lightbulb className="w-5 h-5 text-[#D4AF37]" />
        <p className="text-[18px] font-semibold text-[#222222] tracking-wide">今月の改善施策</p>
        {m.overdueCount > 0 && (
          <span className="ml-auto text-[12px] font-semibold px-3 py-1 rounded-full bg-rose-50 text-rose-600">
            未来店 {m.overdueCount}名
          </span>
        )}
      </div>
      <div className="space-y-3">
        {(a.improvements ?? []).map((item, i) => {
          const c = colors[i] ?? { bg: "bg-[#FAFAF8]", border: "border-[#E8E4DE]", text: "text-[#555555]" }
          return (
            <div key={i}
              className={`flex items-start gap-3.5 ${c.bg} border ${c.border} rounded-xl px-4 py-4`}>
              <span className={`mt-0.5 flex-shrink-0 ${c.text}`}>{icons[i]}</span>
              <p className="text-[15px] text-[#222222] leading-relaxed tracking-wide">{item}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ─── 月末予測カード ──────────────────────────────── */
function PredictionCard({ metrics: m, analysis: a }: { metrics: Metrics; analysis: Analysis }) {
  const daysPct   = Math.round((m.daysElapsed / m.daysInMonth) * 100)
  const salesPct  = m.monthlyGoal > 0
    ? Math.min(100, Math.round((m.totalThis / m.monthlyGoal) * 100))
    : Math.min(100, Math.round((m.totalThis / Math.max(1, m.predictedSales)) * 100))

  return (
    <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-6 shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
      <div className="flex items-center gap-3 mb-5">
        <BarChart2 className="w-5 h-5 text-[#D4AF37]" />
        <p className="text-[18px] font-semibold text-[#222222] tracking-wide">月末売上予測</p>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { label: "現在売上", value: yen(m.totalThis), sub: `${m.daysElapsed}日経過`, hi: false },
          { label: "月末予測", value: yen(m.predictedSales), sub: "",                  hi: true  },
          { label: "残り日数", value: `${m.daysRemaining}日`, sub: `全${m.daysInMonth}日`, hi: false },
        ].map(item => (
          <div key={item.label}
            className={`rounded-xl p-4 text-center ${item.hi ? "bg-[#FAF5DF] border border-[rgba(212,175,55,0.35)]" : "bg-[#FAFAF8]"}`}>
            <p className="text-[11px] text-[#888888] tracking-wide">{item.label}</p>
            <p className={`text-[15px] font-bold mt-1 ${item.hi ? "text-[#B89A20]" : "text-[#222222]"}`}>{item.value}</p>
            {item.sub && <p className="text-[11px] text-[#C8C0B8] mt-0.5">{item.sub}</p>}
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <ProgressRow label="月日進捗" pct={daysPct} color="bg-[#C8C0B8]" />
        <ProgressRow label="売上進捗" pct={salesPct} color="bg-gradient-to-r from-[#D4AF37] to-[#B89A20]" />
      </div>

      <AiComment text={a.prediction_comment} className="mt-5" />
      {a.goal_comment && <AiComment text={a.goal_comment} secondary className="mt-3" />}
    </div>
  )
}

function ProgressRow({ label, pct, color }: { label: string; pct: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-[13px] text-[#888888] mb-1.5">
        <span className="tracking-wide">{label}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2 bg-[#F0EDE8] rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/* ─── スタッフ分析カード ──────────────────────────── */
function StaffAnalysisCard({ metrics: m, analysis: a }: { metrics: Metrics; analysis: Analysis }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl shadow-[0_2px_20px_rgba(0,0,0,0.05)] overflow-hidden">
      <button onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center gap-3.5 px-6 py-5 hover:bg-[#FAFAF8] transition-colors min-h-[64px]">
        <Users className="w-5 h-5 text-[#D4AF37]" />
        <span className="text-[18px] font-semibold text-[#222222] flex-1 text-left tracking-wide">スタッフ別AIマネージャー提案</span>
        <span className="text-[14px] text-[#888888] mr-2">{m.staffMetrics.length}名</span>
        {expanded
          ? <ChevronUp className="w-5 h-5 text-[#C8C0B8]" />
          : <ChevronDown className="w-5 h-5 text-[#C8C0B8]" />}
      </button>

      {expanded && (
        <div className="px-6 pb-6 space-y-6 border-t border-[#E8E4DE]">
          {m.staffMetrics.map(s => (
            <div key={s.name} className="pt-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-[#FAF5DF] border border-[rgba(212,175,55,0.30)] text-[#B89A20] font-bold text-[16px] flex items-center justify-center flex-shrink-0">
                  {s.name.slice(0, 1)}
                </div>
                <span className="text-[16px] font-semibold text-[#222222] tracking-wide">{s.name}</span>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-4">
                {[
                  { label: "担当", value: `${s.visitCount}件` },
                  { label: "施術", value: yen(s.treatSales) },
                  { label: "物販", value: yen(s.prodSales) },
                  { label: "客単価", value: yen(s.avgSpend) },
                  { label: "物販率", value: `${s.prodRate}%`, warn: s.prodRate < 30 },
                  { label: "再来率", value: `${s.repeatRate}%`, warn: s.repeatRate < 50 },
                ].map(item => (
                  <div key={item.label}
                    className={`rounded-xl px-3 py-2.5 text-center ${item.warn ? "bg-[#FAF5DF] border border-[rgba(212,175,55,0.30)]" : "bg-[#FAFAF8]"}`}>
                    <p className="text-[11px] text-[#888888] tracking-wide">{item.label}</p>
                    <p className={`text-[14px] font-bold mt-0.5 ${item.warn ? "text-[#B89A20]" : "text-[#222222]"}`}>{item.value}</p>
                  </div>
                ))}
              </div>

              {a.staff_comments?.[s.name] && <AiComment text={a.staff_comments[s.name]} />}

              <div className="mt-3 space-y-2">
                <RateBar label="物販率" value={s.prodRate} low={30} high={50} />
                <RateBar label="再来率" value={s.repeatRate} low={50} high={70} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── 共通パーツ ─────────────────────────────────── */
function AiComment({ text, secondary, className }: {
  text: string; secondary?: boolean; className?: string
}) {
  return (
    <div className={`flex items-start gap-2.5 ${className ?? ""}`}>
      <Sparkles className={`w-4 h-4 flex-shrink-0 mt-0.5 ${secondary ? "text-[#C8C0B8]" : "text-[#D4AF37]"}`} />
      <p className={`text-[15px] leading-relaxed tracking-wide ${secondary ? "text-[#888888]" : "text-[#222222]"}`}>
        {text}
      </p>
    </div>
  )
}

function RateBar({ label, value, low, high }: {
  label: string; value: number; low: number; high: number
}) {
  const color = value >= high ? "bg-emerald-400" : value >= low ? "bg-[#D4AF37]" : "bg-[#C0506A]"
  return (
    <div className="flex items-center gap-3">
      <span className="text-[12px] text-[#888888] w-14 flex-shrink-0 tracking-wide">{label}</span>
      <div className="flex-1 h-1.5 bg-[#F0EDE8] rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${Math.min(100, value)}%` }} />
      </div>
      <span className="text-[13px] font-medium text-[#555555] w-9 text-right">{value}%</span>
    </div>
  )
}

function SkeletonCards() {
  return (
    <div className="space-y-5">
      {[140, 220, 200, 160].map((h, i) => (
        <div key={i} className="skeleton rounded-2xl" style={{ height: h }} />
      ))}
    </div>
  )
}
