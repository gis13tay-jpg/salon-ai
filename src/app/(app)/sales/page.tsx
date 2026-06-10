import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import { format, startOfMonth, endOfMonth, subMonths } from "@/lib/date"
import Link from "next/link"
import { Plus } from "lucide-react"
import { Card, KpiCard, PageHeader } from "@/components/ui/Card"
import SalesChart from "./SalesChart"

async function getSalesData(SALON_ID: string) {
  const supabase = await createSupabaseServer()
  const now = new Date()
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = subMonths(now, 5 - i)
    return { label: `${d.getMonth() + 1}月`, start: format(startOfMonth(d)), end: format(endOfMonth(d)) }
  })

  const [allVisits, allPurchases] = await Promise.all([
    supabase.from("visits").select("visited_at,treatment_price,customer_id,staff_id").eq("salon_id", SALON_ID).gte("visited_at", months[0].start).lte("visited_at", months[5].end),
    supabase.from("purchases").select("purchased_at,unit_price,quantity,customer_id").eq("salon_id", SALON_ID).gte("purchased_at", months[0].start).lte("purchased_at", months[5].end),
  ])

  const vs = allVisits.data ?? []
  const ps = allPurchases.data ?? []

  const chartData = months.map(m => {
    const mv = vs.filter(v => v.visited_at >= m.start && v.visited_at <= m.end)
    const mp = ps.filter(p => p.purchased_at >= m.start && p.purchased_at <= m.end)
    const treatment = mv.reduce((s, v) => s + v.treatment_price, 0)
    const product = mp.reduce((s, p) => s + p.unit_price * p.quantity, 0)
    const visitCusts = new Set(mv.map(v => v.customer_id)).size
    const purchCusts = new Set(mp.map(p => p.customer_id)).size
    return {
      label: m.label,
      treatment,
      product,
      total: treatment + product,
      visitCount: visitCusts,
      avgSpend: visitCusts > 0 ? Math.round((treatment + product) / visitCusts) : 0,
      productRate: visitCusts > 0 ? Math.round((purchCusts / visitCusts) * 100) : 0,
    }
  })

  const cur = chartData[5]
  const prv = chartData[4]
  const diff = (a: number, b: number) => (b === 0 ? null : ((a - b) / b) * 100)

  return { chartData, cur, prv, diff }
}

export default async function SalesPage() {
  const SALON_ID = await requireStoreId()
  const { chartData, cur, prv, diff } = await getSalesData(SALON_ID)
  const now = new Date()

  return (
    <div className="space-y-5">
      <PageHeader
        title="売上分析"
        sub="直近6ヶ月の推移"
        action={
          <Link href="/sales/new" className="flex items-center gap-1.5 bg-gradient-to-r from-[#f4a7b4] to-[#e8697a] text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm">
            <Plus className="w-4 h-4" />
            来店記録
          </Link>
        }
      />

      {/* KPI */}
      <div className="grid grid-cols-2 gap-3">
        <KpiCard label={`${now.getMonth() + 1}月 総売上`} value={`¥${cur.total.toLocaleString()}`} diff={diff(cur.total, prv.total)} accent="pink" />
        <KpiCard label="施術売上" value={`¥${cur.treatment.toLocaleString()}`} diff={diff(cur.treatment, prv.treatment)} accent="pink" />
        <KpiCard label="物販売上" value={`¥${cur.product.toLocaleString()}`} diff={diff(cur.product, prv.product)} accent="gold" />
        <KpiCard label="来店人数 / 物販率" value={`${cur.visitCount}名`} sub={`物販率 ${cur.productRate}% / 客単価 ¥${cur.avgSpend.toLocaleString()}`} accent="lavender" />
      </div>

      {/* グラフ */}
      <Card>
        <h2 className="text-sm font-semibold text-stone-700 mb-5">月別売上グラフ</h2>
        <SalesChart data={chartData} />
      </Card>

      {/* テーブル */}
      <Card noPad>
        <div className="px-5 py-4 border-b border-[#fdf8f5]">
          <h2 className="text-sm font-semibold text-stone-700">月別詳細</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#fdf8f5]">
                <th className="text-left px-5 py-3 text-[11px] text-stone-400 font-semibold">月</th>
                <th className="text-right px-3 py-3 text-[11px] text-stone-400 font-semibold">来店</th>
                <th className="text-right px-3 py-3 text-[11px] text-stone-400 font-semibold">施術</th>
                <th className="text-right px-3 py-3 text-[11px] text-stone-400 font-semibold">物販</th>
                <th className="text-right px-3 py-3 text-[11px] text-stone-400 font-semibold">合計</th>
                <th className="text-right px-3 py-3 text-[11px] text-stone-400 font-semibold">物販率</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#fdf8f5]">
              {[...chartData].reverse().map(row => (
                <tr key={row.label} className="hover:bg-[#fdf8f5] transition-colors">
                  <td className="px-5 py-3 font-semibold text-stone-700">{row.label}</td>
                  <td className="text-right px-3 py-3 text-stone-600">{row.visitCount}名</td>
                  <td className="text-right px-3 py-3 text-stone-600">¥{row.treatment.toLocaleString()}</td>
                  <td className="text-right px-3 py-3 text-[#c9a96e]">¥{row.product.toLocaleString()}</td>
                  <td className="text-right px-3 py-3 font-bold text-stone-800">¥{row.total.toLocaleString()}</td>
                  <td className="text-right px-3 py-3">
                    <span className={`badge ${row.productRate >= 50 ? "bg-emerald-50 text-emerald-600" : row.productRate >= 30 ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-400"}`}>
                      {row.productRate}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
