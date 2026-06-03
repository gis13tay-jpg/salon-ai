import { supabase, SALON_ID } from "@/lib/supabase"
import { format, parseDate, addDays, diffDays, startOfMonth, endOfMonth } from "@/lib/date"
import Link from "next/link"
import { ChevronRight, CalendarCheck } from "lucide-react"

async function getThisMonthTargets() {
  const today = new Date()
  const monthStart = startOfMonth(today)
  const monthEnd = endOfMonth(today)

  const { data: customers } = await supabase
    .from("customers")
    .select("*")
    .eq("salon_id", SALON_ID)

  if (!customers) return []

  // 全顧客の最終来店日を取得
  const { data: latestVisits } = await supabase
    .from("visits")
    .select("customer_id, visited_at")
    .eq("salon_id", SALON_ID)
    .order("visited_at", { ascending: false })

  const lastVisitMap: Record<string, string> = {}
  for (const v of latestVisits ?? []) {
    if (!lastVisitMap[v.customer_id]) {
      lastVisitMap[v.customer_id] = v.visited_at
    }
  }

  // 今月来店済み顧客のID
  const thisMonthStart = format(monthStart)
  const thisMonthEnd = format(monthEnd)
  const { data: visitedThisMonth } = await supabase
    .from("visits")
    .select("customer_id")
    .eq("salon_id", SALON_ID)
    .gte("visited_at", thisMonthStart)
    .lte("visited_at", thisMonthEnd)

  const visitedSet = new Set((visitedThisMonth ?? []).map((v) => v.customer_id))

  const results: Array<{
    id: string
    name: string
    name_kana: string | null
    phone: string | null
    visit_cycle_days: number | null
    lastVisit: string | null
    nextDue: string
    daysUntil: number
    isOverdue: boolean
    alreadyVisited: boolean
  }> = []

  for (const c of customers) {
    if (!c.visit_cycle_days) continue
    const lastVisit = lastVisitMap[c.id] ?? c.first_visit_date ?? null
    if (!lastVisit) continue

    const nextDueDate = addDays(parseDate(lastVisit), c.visit_cycle_days)
    const nextDue = format(nextDueDate)
    const daysUntil = diffDays(nextDueDate, today)

    // 今月中に来店目安の人 または 超過している人
    const isDueThisMonth = nextDueDate >= monthStart && nextDueDate <= monthEnd
    const isOverdue = nextDueDate < today

    if (isDueThisMonth || isOverdue) {
      results.push({
        id: c.id,
        name: c.name,
        name_kana: c.name_kana,
        phone: c.phone,
        visit_cycle_days: c.visit_cycle_days,
        lastVisit,
        nextDue,
        daysUntil,
        isOverdue,
        alreadyVisited: visitedSet.has(c.id),
      })
    }
  }

  // 超過→今月目安の順、さらに超過日数が多い順
  results.sort((a, b) => a.daysUntil - b.daysUntil)

  return results
}

export default async function ThisMonthPage() {
  const targets = await getThisMonthTargets()
  const pending = targets.filter((t) => !t.alreadyVisited)
  const done = targets.filter((t) => t.alreadyVisited)

  const currentMonth = `${new Date().getFullYear()}年${new Date().getMonth() + 1}月`

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <CalendarCheck className="w-6 h-6 text-emerald-500" />
        <div>
          <h1 className="text-2xl font-bold text-stone-800">今月の来店対象者</h1>
          <p className="text-sm text-stone-500">{currentMonth} — 来店周期から算出</p>
        </div>
      </div>

      {/* サマリー */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4 text-center">
          <p className="text-2xl font-bold text-stone-800">{targets.length}</p>
          <p className="text-xs text-stone-500 mt-1">対象者合計</p>
        </div>
        <div className="bg-red-50 rounded-2xl border border-red-100 shadow-sm p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{pending.filter((t) => t.isOverdue).length}</p>
          <p className="text-xs text-red-400 mt-1">超過中（未来店）</p>
        </div>
        <div className="bg-emerald-50 rounded-2xl border border-emerald-100 shadow-sm p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{done.length}</p>
          <p className="text-xs text-emerald-500 mt-1">今月来店済み</p>
        </div>
      </div>

      {/* 未来店リスト */}
      {pending.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-stone-50">
            <h2 className="font-semibold text-stone-700 text-sm">未来店（{pending.length}名）</h2>
          </div>
          <div className="divide-y divide-stone-50">
            {pending.map((c) => (
              <Link
                key={c.id}
                href={`/customers/${c.id}`}
                className="flex items-center px-5 py-4 hover:bg-stone-50 transition-colors group"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-stone-800">{c.name}</p>
                    {c.name_kana && (
                      <span className="text-xs text-stone-400">{c.name_kana}</span>
                    )}
                  </div>
                  <p className="text-xs text-stone-400 mt-0.5">
                    最終来店：{c.lastVisit?.replace(/-/g, "/")} ・ 周期：{c.visit_cycle_days}日
                  </p>
                </div>
                <div className="text-right mr-3">
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                      c.isOverdue
                        ? "bg-red-50 text-red-600"
                        : c.daysUntil <= 7
                        ? "bg-amber-50 text-amber-600"
                        : "bg-emerald-50 text-emerald-600"
                    }`}
                  >
                    {c.isOverdue
                      ? `${Math.abs(c.daysUntil)}日超過`
                      : `あと${c.daysUntil}日`}
                  </span>
                  <p className="text-xs text-stone-400 mt-1">{c.nextDue.replace(/-/g, "/")}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-300 group-hover:text-rose-400 transition-colors" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 来店済みリスト */}
      {done.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-stone-50">
            <h2 className="font-semibold text-stone-700 text-sm">今月来店済み（{done.length}名）</h2>
          </div>
          <div className="divide-y divide-stone-50">
            {done.map((c) => (
              <Link
                key={c.id}
                href={`/customers/${c.id}`}
                className="flex items-center px-5 py-4 hover:bg-stone-50 transition-colors group opacity-60"
              >
                <div className="w-4 h-4 rounded-full bg-emerald-100 flex items-center justify-center mr-3 flex-shrink-0">
                  <div className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-stone-700 text-sm">{c.name}</p>
                </div>
                <span className="text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">来店済</span>
                <ChevronRight className="w-4 h-4 text-stone-300 ml-2" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {targets.length === 0 && (
        <div className="text-center py-16 text-stone-400">
          <p>今月の来店対象者はいません</p>
          <p className="text-xs mt-1">顧客の来店周期と来店記録を登録すると自動で計算されます</p>
        </div>
      )}
    </div>
  )
}
