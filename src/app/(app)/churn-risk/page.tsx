import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import { PageHeader } from "@/components/ui/Card"
import { calcChurnRisks } from "@/lib/churn"
import ChurnRiskClient from "./ChurnRiskClient"

export default async function ChurnRiskPage() {
  const SALON_ID = await requireStoreId()
  const supabase = await createSupabaseServer()

  const [customersRes, visitsRes] = await Promise.all([
    supabase
      .from("customers")
      .select("id, name, visit_cycle_days")
      .eq("salon_id", SALON_ID),
    supabase
      .from("visits")
      .select("customer_id, visited_at")
      .eq("salon_id", SALON_ID)
      .order("visited_at", { ascending: false }),
  ])

  const risks = calcChurnRisks(
    customersRes.data ?? [],
    visitsRes.data ?? [],
  )

  const urgentCount  = risks.filter(r => r.level === "high_danger").length
  const followCount  = risks.filter(r => r.level === "danger").length
  const watchCount   = risks.filter(r => r.level === "caution").length

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        title="フォロー推奨顧客"
        sub={`緊急フォロー ${urgentCount}名 ・ フォロー推奨 ${followCount}名 ・ 要観察 ${watchCount}名`}
      />

      {/* サマリーバー */}
      {risks.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "緊急フォロー", count: urgentCount,  color: "text-rose-600",   bg: "bg-rose-50",   border: "border-rose-100" },
            { label: "フォロー推奨", count: followCount,  color: "text-orange-600", bg: "bg-orange-50", border: "border-orange-100" },
            { label: "要観察",       count: watchCount,   color: "text-amber-600",  bg: "bg-amber-50",  border: "border-amber-100" },
          ].map(item => (
            <div key={item.label}
              className={`${item.bg} border ${item.border} rounded-2xl p-4 text-center`}>
              <p className="text-[12px] font-semibold tracking-wide text-[#888888] mb-1">{item.label}</p>
              <p className={`text-[32px] font-bold leading-none ${item.color}`}>
                {item.count}<span className="text-[16px] font-normal ml-1">名</span>
              </p>
            </div>
          ))}
        </div>
      )}

      <ChurnRiskClient risks={risks} />
    </div>
  )
}
