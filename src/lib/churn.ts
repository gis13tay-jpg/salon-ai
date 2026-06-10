/**
 * 離脱危険度計算ロジック
 * DB は触らず、渡されたデータから TypeScript で計算する
 */
import { diffDays, parseDate } from "./date"

export type ChurnLevel = "caution" | "danger" | "high_danger"

export type ChurnRisk = {
  customerId: string
  customerName: string
  lastVisitDate: string       // YYYY-MM-DD
  daysSince: number           // 前回来店からの日数
  avgCycleDays: number        // 平均来店周期（日）
  overdueDays: number         // 超過日数
  riskPct: number             // 危険度%
  level: ChurnLevel
  visitCount: number          // 総来店回数
}

export const CHURN_LEVEL_LABELS: Record<ChurnLevel, string> = {
  caution:      "要観察",
  danger:       "フォロー推奨",
  high_danger:  "緊急フォロー",
}

export const CHURN_LEVEL_COLORS: Record<ChurnLevel, string> = {
  caution:     "bg-amber-50 text-amber-700 border-amber-200",
  danger:      "bg-orange-50 text-orange-700 border-orange-200",
  high_danger: "bg-rose-50 text-rose-700 border-rose-200",
}

export const CHURN_LEVEL_DOT: Record<ChurnLevel, string> = {
  caution:     "bg-amber-400",
  danger:      "bg-orange-500",
  high_danger: "bg-rose-500",
}

/**
 * 顧客リストと来店履歴から離脱危険度を計算する
 *
 * @param customers  customers テーブルのデータ
 * @param allVisits  visits テーブルの全件（customer_id, visited_at のみでOK）
 */
export function calcChurnRisks(
  customers: Array<{
    id: string
    name: string
    visit_cycle_days: number | null
  }>,
  allVisits: Array<{
    customer_id: string
    visited_at: string
  }>,
): ChurnRisk[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // 顧客IDごとに来店日一覧を作成（降順）
  const visitMap = new Map<string, string[]>()
  for (const v of allVisits) {
    const arr = visitMap.get(v.customer_id) ?? []
    arr.push(v.visited_at)
    visitMap.set(v.customer_id, arr)
  }

  const results: ChurnRisk[] = []

  for (const c of customers) {
    const dates = (visitMap.get(c.id) ?? []).sort((a, b) => b.localeCompare(a))
    if (dates.length === 0) continue

    const lastDate = dates[0]
    const daysSince = diffDays(today, parseDate(lastDate))
    if (daysSince < 0) continue   // 未来日は除外

    // 平均来店周期の計算（最大直近6回分の間隔の平均）
    let avgCycleDays: number | null = null

    if (dates.length >= 2) {
      const intervals: number[] = []
      const limit = Math.min(dates.length - 1, 6)
      for (let i = 0; i < limit; i++) {
        const interval = diffDays(parseDate(dates[i]), parseDate(dates[i + 1]))
        if (interval > 0) intervals.push(interval)
      }
      if (intervals.length > 0) {
        avgCycleDays = Math.round(
          intervals.reduce((s, d) => s + d, 0) / intervals.length
        )
      }
    }

    // visit_cycle_days 設定値にフォールバック
    if (!avgCycleDays && c.visit_cycle_days && c.visit_cycle_days > 0) {
      avgCycleDays = c.visit_cycle_days
    }

    // 周期が計算できない顧客はスキップ
    if (!avgCycleDays || avgCycleDays <= 0) continue

    const riskPct = Math.round((daysSince / avgCycleDays) * 100)
    if (riskPct < 100) continue   // 正常範囲はスキップ

    const overdueDays = Math.max(0, daysSince - avgCycleDays)
    const level: ChurnLevel =
      riskPct >= 160 ? "high_danger" :
      riskPct >= 130 ? "danger" : "caution"

    results.push({
      customerId:    c.id,
      customerName:  c.name,
      lastVisitDate: lastDate,
      daysSince,
      avgCycleDays,
      overdueDays,
      riskPct,
      level,
      visitCount: dates.length,
    })
  }

  // 危険度が高い順にソート
  return results.sort((a, b) => b.riskPct - a.riskPct)
}
