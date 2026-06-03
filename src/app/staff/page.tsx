import { supabase, SALON_ID } from "@/lib/supabase"
import { format, startOfMonth, endOfMonth, subMonths } from "@/lib/date"
import { UserCog } from "lucide-react"

async function getStaffAnalysis() {
  const now = new Date()
  const start = format(startOfMonth(subMonths(now, 2)))
  const end = format(endOfMonth(now))

  const [staffList, visits, purchases] = await Promise.all([
    supabase.from("staff").select("*").eq("salon_id", SALON_ID).eq("is_active", true),
    supabase
      .from("visits")
      .select("staff_id, treatment_price, customer_id, visited_at")
      .eq("salon_id", SALON_ID)
      .gte("visited_at", start)
      .lte("visited_at", end),
    supabase
      .from("purchases")
      .select("staff_id, unit_price, quantity, customer_id, purchased_at")
      .eq("salon_id", SALON_ID)
      .gte("purchased_at", start)
      .lte("purchased_at", end),
  ])

  const staff = staffList.data ?? []
  const vs = visits.data ?? []
  const ps = purchases.data ?? []

  return staff.map((s) => {
    const myVisits = vs.filter((v) => v.staff_id === s.id)
    const myPurchases = ps.filter((p) => p.staff_id === s.id)

    const treatmentSales = myVisits.reduce((sum, v) => sum + v.treatment_price, 0)
    const productSales = myPurchases.reduce((sum, p) => sum + p.unit_price * p.quantity, 0)
    const visitCount = myVisits.length
    const visitCustomers = new Set(myVisits.map((v) => v.customer_id))
    const purchaseCustomers = new Set(myPurchases.map((p) => p.customer_id))

    // リピート率：同じ顧客が2回以上来店した割合
    const customerVisitCount: Record<string, number> = {}
    for (const v of myVisits) {
      customerVisitCount[v.customer_id] = (customerVisitCount[v.customer_id] ?? 0) + 1
    }
    const repeatCustomers = Object.values(customerVisitCount).filter((c) => c >= 2).length
    const repeatRate =
      visitCustomers.size > 0
        ? Math.round((repeatCustomers / visitCustomers.size) * 100)
        : 0

    const productRate =
      visitCustomers.size > 0
        ? Math.round((purchaseCustomers.size / visitCustomers.size) * 100)
        : 0

    const avgSpend =
      visitCount > 0 ? Math.round((treatmentSales + productSales) / visitCount) : 0

    return {
      id: s.id,
      name: s.name,
      visitCount,
      treatmentSales,
      productSales,
      totalSales: treatmentSales + productSales,
      avgSpend,
      productRate,
      repeatRate,
    }
  })
}

export default async function StaffPage() {
  const staffData = await getStaffAnalysis()
  const now = new Date()
  const period = `${now.getFullYear()}年${now.getMonth() - 1}月〜${now.getMonth() + 1}月（直近3ヶ月）`

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <UserCog className="w-6 h-6 text-purple-500" />
        <div>
          <h1 className="text-2xl font-bold text-stone-800">スタッフ別分析</h1>
          <p className="text-sm text-stone-500">{period}</p>
        </div>
      </div>

      {staffData.length === 0 ? (
        <div className="text-center py-16 text-stone-400">
          <p>スタッフデータがありません</p>
        </div>
      ) : (
        <>
          {/* スタッフカード */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {staffData.map((s) => (
              <div key={s.id} className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-600 font-bold text-sm flex items-center justify-center">
                    {s.name.slice(0, 1)}
                  </div>
                  <div>
                    <p className="font-bold text-stone-800">{s.name}</p>
                    <p className="text-xs text-stone-400">{s.visitCount}件担当</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Metric label="施術売上" value={`¥${s.treatmentSales.toLocaleString()}`} />
                  <Metric label="物販売上" value={`¥${s.productSales.toLocaleString()}`} color="amber" />
                  <Metric label="客単価" value={`¥${s.avgSpend.toLocaleString()}`} />
                  <Metric label="合計売上" value={`¥${s.totalSales.toLocaleString()}`} strong />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-stone-50">
                  <RateBar label="物販率" value={s.productRate} thresholds={[30, 50]} />
                  <RateBar label="リピート率" value={s.repeatRate} thresholds={[50, 70]} />
                </div>
              </div>
            ))}
          </div>

          {/* 比較テーブル */}
          <div className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-50">
              <h2 className="font-semibold text-stone-700">スタッフ比較表</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-stone-50">
                    <th className="text-left px-6 py-3 text-stone-500 font-medium">スタッフ</th>
                    <th className="text-right px-4 py-3 text-stone-500 font-medium">担当件数</th>
                    <th className="text-right px-4 py-3 text-stone-500 font-medium">施術売上</th>
                    <th className="text-right px-4 py-3 text-stone-500 font-medium">物販売上</th>
                    <th className="text-right px-4 py-3 text-stone-500 font-medium">物販率</th>
                    <th className="text-right px-4 py-3 text-stone-500 font-medium">リピート率</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-50">
                  {staffData
                    .sort((a, b) => b.totalSales - a.totalSales)
                    .map((s) => (
                      <tr key={s.id} className="hover:bg-stone-50">
                        <td className="px-6 py-3 font-medium text-stone-800">{s.name}</td>
                        <td className="text-right px-4 py-3 text-stone-700">{s.visitCount}</td>
                        <td className="text-right px-4 py-3 text-stone-700">¥{s.treatmentSales.toLocaleString()}</td>
                        <td className="text-right px-4 py-3 text-amber-700">¥{s.productSales.toLocaleString()}</td>
                        <td className="text-right px-4 py-3">
                          <RateBadge value={s.productRate} thresholds={[30, 50]} />
                        </td>
                        <td className="text-right px-4 py-3">
                          <RateBadge value={s.repeatRate} thresholds={[50, 70]} />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function Metric({
  label,
  value,
  color,
  strong,
}: {
  label: string
  value: string
  color?: "amber"
  strong?: boolean
}) {
  return (
    <div>
      <p className="text-xs text-stone-400">{label}</p>
      <p className={`text-sm mt-0.5 ${strong ? "font-bold text-stone-800" : color === "amber" ? "font-medium text-amber-700" : "font-medium text-stone-700"}`}>
        {value}
      </p>
    </div>
  )
}

function RateBar({
  label,
  value,
  thresholds,
}: {
  label: string
  value: number
  thresholds: [number, number]
}) {
  const color =
    value >= thresholds[1]
      ? "bg-emerald-400"
      : value >= thresholds[0]
      ? "bg-amber-400"
      : "bg-red-300"

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-stone-400">{label}</span>
        <span className="text-xs font-semibold text-stone-700">{value}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-stone-100">
        <div className={`h-1.5 rounded-full ${color} transition-all`} style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
    </div>
  )
}

function RateBadge({ value, thresholds }: { value: number; thresholds: [number, number] }) {
  const cls =
    value >= thresholds[1]
      ? "bg-emerald-50 text-emerald-600"
      : value >= thresholds[0]
      ? "bg-amber-50 text-amber-600"
      : "bg-red-50 text-red-500"
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>{value}%</span>
  )
}
