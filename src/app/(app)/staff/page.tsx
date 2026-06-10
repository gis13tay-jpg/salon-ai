import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import { format, startOfMonth, endOfMonth, subMonths } from "@/lib/date"
import { Card, PageHeader } from "@/components/ui/Card"

async function getStaffData(SALON_ID: string) {
  const supabase = await createSupabaseServer()
  const now = new Date()
  const start = format(startOfMonth(subMonths(now, 2)))
  const end = format(endOfMonth(now))

  const [staffList, visits, purchases] = await Promise.all([
    supabase.from("staff").select("*").eq("salon_id", SALON_ID).eq("is_active", true),
    supabase.from("visits").select("staff_id,treatment_price,customer_id,visited_at").eq("salon_id", SALON_ID).gte("visited_at", start).lte("visited_at", end),
    supabase.from("purchases").select("staff_id,unit_price,quantity,customer_id").eq("salon_id", SALON_ID).gte("purchased_at", start).lte("purchased_at", end),
  ])

  return (staffList.data ?? []).map(s => {
    const vs = (visits.data ?? []).filter(v => v.staff_id === s.id)
    const ps = (purchases.data ?? []).filter(p => p.staff_id === s.id)
    const treatSales = vs.reduce((sum, v) => sum + v.treatment_price, 0)
    const prodSales = ps.reduce((sum, p) => sum + p.unit_price * p.quantity, 0)
    return {
      id: s.id,
      name: s.name,
      visitCount: vs.length,
      treatSales,
      prodSales,
      totalSales: treatSales + prodSales,
    }
  })
}

export default async function StaffPage() {
  const SALON_ID = await requireStoreId()
  const staffData = await getStaffData(SALON_ID)
  const now = new Date()

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader
        title="スタッフ"
        sub={`直近3ヶ月 (${now.getFullYear()}年${now.getMonth() - 1 < 1 ? 12 : now.getMonth() - 1}〜${now.getMonth() + 1}月)`}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {staffData.map(s => (
          <Card key={s.id} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#FAF5DF] border border-[rgba(212,175,55,0.30)] text-[#B89A20] font-bold text-base flex items-center justify-center flex-shrink-0">
                {s.name.slice(0, 1)}
              </div>
              <div>
                <p className="font-bold text-[#222222] text-[16px]">{s.name}</p>
                <p className="text-[12px] text-[#888888]">{s.visitCount}件担当</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <MetricBox label="施術売上" value={`¥${s.treatSales.toLocaleString()}`} />
              <MetricBox label="物販売上" value={`¥${s.prodSales.toLocaleString()}`} />
              <MetricBox label="合計売上" value={`¥${s.totalSales.toLocaleString()}`} bold />
            </div>
          </Card>
        ))}
      </div>

      {staffData.length === 0 && (
        <Card>
          <p className="text-[14px] text-center text-[#888888] py-8">スタッフデータがありません</p>
        </Card>
      )}
    </div>
  )
}

function MetricBox({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="bg-[#FAFAF8] rounded-xl p-3">
      <p className="text-[10px] text-[#888888]">{label}</p>
      <p className={`text-[13px] mt-0.5 ${bold ? "font-bold text-[#222222]" : "font-medium text-[#555555]"}`}>
        {value}
      </p>
    </div>
  )
}
