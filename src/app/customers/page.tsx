import { supabase, SALON_ID } from "@/lib/supabase"
import { format, parseDate, addDays, diffDays } from "@/lib/date"
import Link from "next/link"
import { Plus, Search, ChevronRight } from "lucide-react"

async function getCustomers() {
  const { data: customers } = await supabase
    .from("customers")
    .select("*")
    .eq("salon_id", SALON_ID)
    .order("name_kana", { ascending: true })

  if (!customers) return []

  // 各顧客の最終来店日を取得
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

  const today = new Date()
  return customers.map((c) => {
    const lastVisit = lastVisitMap[c.id] ?? null
    const nextDue =
      lastVisit && c.visit_cycle_days
        ? format(addDays(parseDate(lastVisit), c.visit_cycle_days))
        : null
    const daysUntil = nextDue ? diffDays(parseDate(nextDue), today) : null
    return { ...c, lastVisit, nextDue, daysUntil }
  })
}

export default async function CustomersPage() {
  const customers = await getCustomers()

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">顧客一覧</h1>
          <p className="text-sm text-stone-500 mt-1">{customers.length}名登録</p>
        </div>
        <Link
          href="/customers/new"
          className="flex items-center gap-2 bg-rose-500 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-rose-600 transition-colors"
        >
          <Plus className="w-4 h-4" />
          新規登録
        </Link>
      </div>

      {/* 検索バー（クライアントコンポーネントは後で追加、今は表示のみ） */}
      <div className="flex items-center gap-2 bg-white border border-stone-200 rounded-xl px-4 py-2">
        <Search className="w-4 h-4 text-stone-400" />
        <span className="text-sm text-stone-400">顧客名・カナで検索（準備中）</span>
      </div>

      {customers.length === 0 ? (
        <div className="text-center py-16 text-stone-400">
          <p>顧客がまだ登録されていません</p>
          <Link href="/customers/new" className="text-rose-500 hover:underline text-sm mt-2 inline-block">
            最初の顧客を登録する
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden">
          <div className="divide-y divide-stone-50">
            {customers.map((c) => (
              <Link
                key={c.id}
                href={`/customers/${c.id}`}
                className="flex items-center px-5 py-4 hover:bg-rose-50/50 transition-colors group"
              >
                <div className="w-9 h-9 rounded-full bg-rose-100 text-rose-600 font-bold text-sm flex items-center justify-center flex-shrink-0 mr-4">
                  {c.name.slice(0, 1)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-stone-800">{c.name}</p>
                    {c.name_kana && (
                      <span className="text-xs text-stone-400">{c.name_kana}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 mt-0.5">
                    <span className="text-xs text-stone-500">
                      最終来店：{c.lastVisit ? c.lastVisit.replace(/-/g, "/") : "記録なし"}
                    </span>
                    {c.nextDue && (
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          c.daysUntil !== null && c.daysUntil <= 0
                            ? "bg-red-50 text-red-600"
                            : c.daysUntil !== null && c.daysUntil <= 14
                            ? "bg-amber-50 text-amber-600"
                            : "bg-stone-50 text-stone-500"
                        }`}
                      >
                        次回目安：{c.nextDue.replace(/-/g, "/")}
                        {c.daysUntil !== null &&
                          (c.daysUntil <= 0
                            ? ` (${Math.abs(c.daysUntil)}日超過)`
                            : ` (あと${c.daysUntil}日)`)}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-300 group-hover:text-rose-400 transition-colors ml-2" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
