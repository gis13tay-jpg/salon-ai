/**
 * 今日やることリスト生成ロジック
 */
import { ChurnRisk } from "./churn"

export type TaskType = "follow_up" | "next_visit" | "product_suggest"

export type ActionTask = {
  id: string
  type: TaskType
  priority: number            // 小さい方が優先
  customerId: string
  customerName: string
  label: string               // 「佐藤様に再来店フォロー」
  description: string         // 「最終来店52日前・周期35日を17日超過」
  actionLabel: string         // ボタンラベル
  meta: {
    daysSince?: number
    avgCycleDays?: number
    overdueDays?: number
    riskPct?: number
    scenario: "long_absence" | "regular_follow" | "product_suggest"
  }
}

/**
 * 今日やることリストを自動生成する
 *
 * 優先度:
 *   1 = 高危険フォロー
 *   2 = 危険フォロー
 *   3 = 注意（次回来店確認）
 *   4 = 物販未購入顧客への提案
 */
export function generateTodayTasks(params: {
  customers: Array<{ id: string; name: string }>
  allVisits: Array<{ customer_id: string; visited_at: string }>
  recentPurchases: Array<{ customer_id: string; purchased_at: string }>  // 直近3ヶ月
  churnRisks: ChurnRisk[]
  maxTasks?: number
}): ActionTask[] {
  const {
    customers, allVisits, recentPurchases,
    churnRisks, maxTasks = 7,
  } = params

  const tasks: ActionTask[] = []
  const addedIds = new Set<string>()

  // ── Priority 1/2: 高危険・危険 → フォロー ──
  for (const risk of churnRisks) {
    if (risk.level === "high_danger" || risk.level === "danger") {
      if (!addedIds.has(risk.customerId)) {
        tasks.push({
          id:           `follow-${risk.customerId}`,
          type:         "follow_up",
          priority:     risk.level === "high_danger" ? 1 : 2,
          customerId:   risk.customerId,
          customerName: risk.customerName,
          label:        `${risk.customerName}様に再来店フォロー`,
          description:  `最終来店${risk.daysSince}日前・平均周期${risk.avgCycleDays}日を${risk.overdueDays}日超過`,
          actionLabel:  "フォローメッセージ作成",
          meta: {
            daysSince:    risk.daysSince,
            avgCycleDays: risk.avgCycleDays,
            overdueDays:  risk.overdueDays,
            riskPct:      risk.riskPct,
            scenario:     "long_absence",
          },
        })
        addedIds.add(risk.customerId)
      }
    }
  }

  // ── Priority 3: 注意 → 次回来店確認 ──
  for (const risk of churnRisks) {
    if (risk.level === "caution" && !addedIds.has(risk.customerId)) {
      tasks.push({
        id:           `nextvisit-${risk.customerId}`,
        type:         "next_visit",
        priority:     3,
        customerId:   risk.customerId,
        customerName: risk.customerName,
        label:        `${risk.customerName}様に次回来店の確認`,
        description:  `最終来店${risk.daysSince}日前・平均周期${risk.avgCycleDays}日`,
        actionLabel:  "フォローメッセージ作成",
        meta: {
          daysSince:    risk.daysSince,
          avgCycleDays: risk.avgCycleDays,
          scenario:     "regular_follow",
        },
      })
      addedIds.add(risk.customerId)
    }
  }

  // ── Priority 4: 直近3ヶ月に来店あり・物販購入なし → 提案 ──
  const threeMonthsAgo = new Date()
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)
  const cutoff = threeMonthsAgo.toISOString().slice(0, 10)

  const recentVisitorIds = new Set(
    allVisits
      .filter(v => v.visited_at >= cutoff)
      .map(v => v.customer_id)
  )
  const recentBuyerIds = new Set(
    recentPurchases
      .filter(p => p.purchased_at >= cutoff)
      .map(p => p.customer_id)
  )

  for (const customerId of recentVisitorIds) {
    if (!recentBuyerIds.has(customerId) && !addedIds.has(customerId)) {
      const customer = customers.find(c => c.id === customerId)
      if (customer) {
        tasks.push({
          id:           `product-${customerId}`,
          type:         "product_suggest",
          priority:     4,
          customerId,
          customerName: customer.name,
          label:        `${customer.name}様にホームケア商品の提案`,
          description:  "直近3ヶ月で物販購入がありません",
          actionLabel:  "提案メッセージ作成",
          meta: { scenario: "product_suggest" },
        })
        addedIds.add(customerId)
      }
    }
  }

  return tasks
    .sort((a, b) => a.priority - b.priority)
    .slice(0, maxTasks)
}
