import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import { PageHeader } from "@/components/ui/Card"
import { calcChurnRisks } from "@/lib/churn"
import { generateTodayTasks } from "@/lib/tasks"
import ActionClient from "./ActionClient"

export default async function ActionPage() {
  const SALON_ID = await requireStoreId()
  const supabase = await createSupabaseServer()

  const threeMonthsAgo = new Date()
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)
  const cutoff = threeMonthsAgo.toISOString().slice(0, 10)

  const [customersRes, visitsRes, purchasesRes] = await Promise.all([
    supabase.from("customers").select("id, name, visit_cycle_days").eq("salon_id", SALON_ID),
    supabase.from("visits").select("customer_id, visited_at").eq("salon_id", SALON_ID).order("visited_at", { ascending: false }),
    supabase.from("purchases").select("customer_id, purchased_at").eq("salon_id", SALON_ID).gte("purchased_at", cutoff),
  ])

  const customers    = customersRes.data ?? []
  const allVisits    = visitsRes.data ?? []
  const purchases    = purchasesRes.data ?? []

  const churnRisks = calcChurnRisks(customers, allVisits)
  const tasks = generateTodayTasks({
    customers,
    allVisits,
    recentPurchases: purchases,
    churnRisks,
    maxTasks: 15,
  })

  const today = new Date()
  const dayLabel = `${today.getMonth() + 1}月${today.getDate()}日のアクション`

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        title="今日やること"
        sub={`${dayLabel} — ${tasks.length}件のアクション`}
      />
      <ActionClient tasks={tasks} />
    </div>
  )
}
