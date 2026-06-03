import { supabase, SALON_ID } from "@/lib/supabase"
import { format, startOfMonth, endOfMonth, subMonths } from "@/lib/date"
import SalesChart from "./SalesChart"

async function getSalesData() {
  const now = new Date()
  const months: Array<{
    label: string
    start: string
    end: string
  }> = []

  for (let i = 5; i >= 0; i--) {
    const d = subMonths(now, i)
    months.push({
      label: `${d.getFullYear()}/${d.getMonth() + 1}`,
      start: format(startOfMonth(d)),
      end: format(endOfMonth(d)),
    })
  }

  const [allVisits, allPurchases, allCustomers] = await Promise.all([
    supabase
      .from("visits")
      .select("visited_at, treatment_price, customer_id")
      .eq("salon_id", SALON_ID)
      .gte("visited_at", months[0].start)
      .lte("visited_at", months[5].end),
    supabase
      .from("purchases")
      .select("purchased_at, unit_price, quantity, customer_id")
      .eq("salon_id", SALON_ID)
      .gte("purchased_at", months[0].start)
      .lte("purchased_at", months[5].end),
    supabase.from("customers").select("id").eq("salon_id", SALON_ID),
  ])

  const visits = allVisits.data ?? []
  const purchases = allPurchases.data ?? []
  const totalCustomers = allCustomers.data?.length ?? 0

  const chartData = months.map((m) => {
    const mv = visits.filter((v) => v.visited_at >= m.start && v.visited_at <= m.end)
    const mp = purchases.filter((p) => p.purchased_at >= m.start && p.purchased_at <= m.end)
    const treatment = mv.reduce((s, v) => s + v.treatment_price, 0)
    const product = mp.reduce((s, p) => s + p.unit_price * p.quantity, 0)
    const visitCustomers = new Set(mv.map((v) => v.customer_id)).size
    const purchaseCustomers = new Set(mp.map((p) => p.customer_id)).size
    return {
      label: m.label,
      treatment,
      product,
      total: treatment + product,
      visitCount: visitCustomers,
      avgSpend: visitCustomers > 0 ? Math.round((treatment + product) / visitCustomers) : 0,
      productRate: visitCustomers > 0 ? Math.round((purchaseCustomers / visitCustomers) * 100) : 0,
    }
  })

  const thisMonth = chartData[chartData.length - 1]
  const lastMonth = chartData[chartData.length - 2]

  return { chartData, thisMonth, lastMonth, totalCustomers }
}

export default async function SalesPage() {
  const { chartData, thisMonth, lastMonth, totalCustomers } = await getSalesData()
  const now = new Date()
  const currentMonth = `${now.getFullYear()}年${now.getMonth() + 1}月`

  function diff(a: number, b: number) {
    if (b === 0) return null
    return ((a - b) / b) * 100
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-stone-800">売上分析</h1>
        <p className="text-sm text-stone-500 mt-1">直近6ヶ月の推移</p>
      </div>

      {/* 今月KPI */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label={`${currentMonth} 総売上`} value={`¥${thisMonth.total.toLocaleString()}`} diff={diff(thisMonth.total, lastMonth.total)} />
        <KpiCard label="施術売上" value={`¥${thisMonth.treatment.toLocaleString()}`} diff={diff(thisMonth.treatment, lastMonth.treatment)} color="pink" />
        <KpiCard label="物販売上" value={`¥${thisMonth.product.toLocaleString()}`} diff={diff(thisMonth.product, lastMonth.product)} color="amber" />
        <KpiCard label="来店人数 / 客単価" value={`${thisMonth.visitCount}名`} sub={`¥${thisMonth.avgSpend.toLocaleString()}`} />
      </div>

      {/* グラフ */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6">
        <h2 className="font-semibold text-stone-700 mb-6">月別売上グラフ（施術 / 物販）</h2>
        <SalesChart data={chartData} />
      </div>

      {/* 月別テーブル */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-50">
          <h2 className="font-semibold text-stone-700">月別詳細</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-stone-50">
                <th className="text-left px-6 py-3 text-stone-500 font-medium">月</th>
                <th className="text-right px-4 py-3 text-stone-500 font-medium">来店数</th>
                <th className="text-right px-4 py-3 text-stone-500 font-medium">施術売上</th>
                <th className="text-right px-4 py-3 text-stone-500 font-medium">物販売上</th>
                <th className="text-right px-4 py-3 text-stone-500 font-medium">合計</th>
                <th className="text-right px-4 py-3 text-stone-500 font-medium">客単価</th>
                <th className="text-right px-4 py-3 text-stone-500 font-medium">物販率</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {[...chartData].reverse().map((row) => (
                <tr key={row.label} className="hover:bg-stone-50">
                  <td className="px-6 py-3 font-medium text-stone-800">{row.label}</td>
                  <td className="text-right px-4 py-3 text-stone-700">{row.visitCount}名</td>
                  <td className="text-right px-4 py-3 text-stone-700">¥{row.treatment.toLocaleString()}</td>
                  <td className="text-right px-4 py-3 text-amber-700">¥{row.product.toLocaleString()}</td>
                  <td className="text-right px-4 py-3 font-semibold text-stone-800">¥{row.total.toLocaleString()}</td>
                  <td className="text-right px-4 py-3 text-stone-700">¥{row.avgSpend.toLocaleString()}</td>
                  <td className="text-right px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${row.productRate >= 50 ? "bg-emerald-50 text-emerald-600" : row.productRate >= 30 ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-500"}`}>
                      {row.productRate}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function KpiCard({
  label,
  value,
  sub,
  diff,
  color = "rose",
}: {
  label: string
  value: string
  sub?: string
  diff?: number | null
  color?: "rose" | "pink" | "amber"
}) {
  return (
    <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4 space-y-2">
      <p className="text-xs text-stone-500">{label}</p>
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
