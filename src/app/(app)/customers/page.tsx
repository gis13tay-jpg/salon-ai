import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import { format, parseDate, addDays, diffDays } from "@/lib/date"
import Link from "next/link"
import { Plus, ChevronRight, Search } from "lucide-react"
import { Card, PageHeader, EmptyState } from "@/components/ui/Card"

async function getCustomers(SALON_ID: string) {
  const supabase = await createSupabaseServer()
  const { data: customers } = await supabase
    .from("customers")
    .select("*, staff(name)")
    .eq("salon_id", SALON_ID)
    .order("name_kana", { ascending: true })

  const { data: latestVisits } = await supabase
    .from("visits")
    .select("customer_id, visited_at")
    .eq("salon_id", SALON_ID)
    .order("visited_at", { ascending: false })

  const lastVisitMap: Record<string, string> = {}
  for (const v of latestVisits ?? []) {
    if (!lastVisitMap[v.customer_id]) lastVisitMap[v.customer_id] = v.visited_at
  }

  const today = new Date()
  return (customers ?? []).map((c) => {
    const last = lastVisitMap[c.id] ?? null
    const nextDue = last && c.visit_cycle_days
      ? format(addDays(parseDate(last), c.visit_cycle_days))
      : null
    const daysUntil = nextDue ? diffDays(parseDate(nextDue), today) : null
    return { ...c, lastVisit: last, nextDue, daysUntil }
  })
}

function StatusDot({ daysUntil }: { daysUntil: number | null }) {
  if (daysUntil === null) return <span className="w-2 h-2 rounded-full bg-stone-200 flex-shrink-0" />
  if (daysUntil <= 0) return <span className="w-2 h-2 rounded-full bg-red-400 flex-shrink-0" />
  if (daysUntil <= 14) return <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
  return <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0" />
}

export default async function CustomersPage() {
  const SALON_ID = await requireStoreId()
  const customers = await getCustomers(SALON_ID)

  return (
    <div className="space-y-5">
      <PageHeader
        title="顧客管理"
        sub={`${customers.length}名登録`}
        action={
          <Link
            href="/customers/new"
            className="flex items-center gap-1.5 bg-gradient-to-r from-[#f4a7b4] to-[#e8697a] text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            新規登録
          </Link>
        }
      />

      {/* 検索バー */}
      <div className="flex items-center gap-2 bg-white border border-[#f3ede8] rounded-2xl px-4 py-3 shadow-sm">
        <Search className="w-4 h-4 text-stone-300" />
        <span className="text-sm text-stone-300">顧客名・カナで検索（準備中）</span>
      </div>

      {customers.length === 0 ? (
        <Card>
          <EmptyState message="顧客がまだ登録されていません" sub="まず最初の顧客を登録してください" />
        </Card>
      ) : (
        <Card noPad>
          <div className="divide-y divide-[#fdf8f5]">
            {customers.map((c) => (
              <Link
                key={c.id}
                href={`/customers/${c.id}`}
                className="flex items-center px-5 py-4 hover:bg-[#fdf8f5] transition-colors group"
              >
                {/* アバター */}
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#fdf0f2] to-[#f9d5d5] text-[#e8697a] font-bold text-base flex items-center justify-center flex-shrink-0 mr-3.5">
                  {c.name.slice(0, 1)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-stone-800 text-sm">{c.name}</p>
                    {c.name_kana && (
                      <span className="text-[11px] text-stone-400">{c.name_kana}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <StatusDot daysUntil={c.daysUntil} />
                    <span className="text-[11px] text-stone-400">
                      最終来店：{c.lastVisit ? c.lastVisit.replace(/-/g, "/") : "記録なし"}
                    </span>
                    {c.daysUntil !== null && c.daysUntil <= 0 && (
                      <span className="text-[11px] bg-red-50 text-red-400 px-1.5 py-0.5 rounded-full font-medium">
                        {Math.abs(c.daysUntil)}日超過
                      </span>
                    )}
                    {c.daysUntil !== null && c.daysUntil > 0 && c.daysUntil <= 14 && (
                      <span className="text-[11px] bg-amber-50 text-amber-500 px-1.5 py-0.5 rounded-full font-medium">
                        あと{c.daysUntil}日
                      </span>
                    )}
                  </div>
                </div>

                {c.staff && (
                  <span className="text-[11px] text-stone-400 mr-2 hidden sm:block">
                    {(c.staff as { name: string }).name}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-stone-200 group-hover:text-[#e8697a] transition-colors" />
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
