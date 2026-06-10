/**
 * 売上異常検知ロジック
 * 前月比 10% 以上の変化を検知してコメントを生成する
 */

export type AnomalySeverity = "warning" | "alert" | "good"

export type Anomaly = {
  key: string
  label: string
  current: number
  previous: number
  changePct: number           // 変化率（負 = 下落）
  severity: AnomalySeverity
}

export type MonthMetrics = {
  totalSales: number
  treatSales: number
  prodSales: number
  visitCount: number
  avgSpend: number
  productRate: number
}

const METRIC_LABELS: Record<keyof MonthMetrics, string> = {
  totalSales:  "総売上",
  treatSales:  "施術売上",
  prodSales:   "物販売上",
  visitCount:  "来店人数",
  avgSpend:    "客単価",
  productRate: "物販率",
}

/**
 * 今月と先月の指標を比較して異常を検知する
 *
 * @returns 変化率 10% 以上の指標のみ返す（正常範囲は空配列）
 */
export function detectAnomalies(
  current: MonthMetrics,
  previous: MonthMetrics,
): Anomaly[] {
  const results: Anomaly[] = []

  for (const key of Object.keys(METRIC_LABELS) as (keyof MonthMetrics)[]) {
    const cur = current[key]
    const prv = previous[key]
    if (prv === 0) continue

    const changePct = Math.round(((cur - prv) / prv) * 100)
    const absChange = Math.abs(changePct)
    if (absChange < 10) continue    // 10% 未満は無視

    const severity: AnomalySeverity =
      changePct <= -20 ? "alert" :
      changePct <= -10 ? "warning" : "good"

    results.push({
      key,
      label: METRIC_LABELS[key],
      current: cur,
      previous: prv,
      changePct,
      severity,
    })
  }

  // 下落が大きい順 → 好調が大きい順
  return results.sort((a, b) => a.changePct - b.changePct)
}

/**
 * 異常リストから人間が読みやすいコメントを生成する（テンプレートベース）
 */
export function buildAnomalyComment(anomalies: Anomaly[]): string | null {
  const alerts  = anomalies.filter(a => a.severity === "alert")
  const warns   = anomalies.filter(a => a.severity === "warning")
  const goods   = anomalies.filter(a => a.severity === "good")

  if (anomalies.length === 0) return null

  const parts: string[] = []

  // 下落系のコメント
  const declined = [...alerts, ...warns]
  if (declined.length > 0) {
    const main = declined[0]
    const changePctAbs = Math.abs(main.changePct)
    parts.push(
      `今月は${main.label}が前月比 ${changePctAbs}% 低下しています。`
    )

    // コンテキストに合わせた補足
    if (main.key === "prodSales" && Math.abs(anomalies.find(a => a.key === "visitCount")?.changePct ?? 0) < 5) {
      parts.push("来店人数は大きく変わっていないため、施術中の商品提案が減っている可能性があります。")
    } else if (main.key === "visitCount") {
      parts.push("新規集客またはリピーター維持の強化をご検討ください。")
    } else if (main.key === "avgSpend") {
      parts.push("物販提案やオプションメニューの追加提案を意識してみましょう。")
    } else if (main.key === "productRate") {
      parts.push("施術後に適切なホームケア商品を提案する機会を増やしましょう。")
    }

    if (declined.length > 1) {
      const others = declined.slice(1).map(a => a.label).join("・")
      parts.push(`${others}も前月比で低下しています。`)
    }
  }

  // 好調系のコメント
  if (goods.length > 0 && declined.length === 0) {
    const main = goods[0]
    parts.push(`今月は${main.label}が前月比 +${main.changePct}% と好調です。このペースを維持しましょう。`)
  }

  return parts.join(" ")
}
