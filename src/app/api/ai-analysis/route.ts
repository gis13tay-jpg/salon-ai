import { NextRequest, NextResponse } from "next/server"
import OpenAI from "openai"
import { createSupabaseServer } from "@/lib/supabase/server"
import { format, startOfMonth, endOfMonth, subMonths, diffDays, addDays, parseDate } from "@/lib/date"

// ─── 型 ──────────────────────────────────────────────
type Visit    = { treatment_price: number; customer_id: string; staff_id: string | null; visited_at: string; treatment_menu: string }
type Purchase = { unit_price: number; quantity: number; customer_id: string; staff_id: string | null }
type StaffRow = { id: string; name: string }
type Customer = { id: string; visit_cycle_days: number | null }

// ─── 集計ヘルパー ─────────────────────────────────────
function treatmentTotal(visits: Visit[])  { return visits.reduce((s,v) => s + v.treatment_price, 0) }
function productTotal(purchases: Purchase[]) { return purchases.reduce((s,p) => s + p.unit_price * p.quantity, 0) }
function visitCustomers(visits: Visit[])  { return new Set(visits.map(v => v.customer_id)).size }
function purchaseCustomers(purchases: Purchase[]) { return new Set(purchases.map(p => p.customer_id)).size }

function avgSpend(visits: Visit[], purchases: Purchase[]) {
  const vCust = visitCustomers(visits)
  return vCust > 0 ? Math.round((treatmentTotal(visits) + productTotal(purchases)) / vCust) : 0
}

function productRate(visits: Visit[], purchases: Purchase[]) {
  const vCust = visitCustomers(visits)
  return vCust > 0 ? Math.round((purchaseCustomers(purchases) / vCust) * 100) : 0
}

function repeatRate(visits: Visit[]) {
  const counts: Record<string, number> = {}
  for (const v of visits) counts[v.customer_id] = (counts[v.customer_id] ?? 0) + 1
  const uniq = Object.keys(counts).length
  if (uniq === 0) return 0
  return Math.round((Object.values(counts).filter(c => c >= 2).length / uniq) * 100)
}

function pctChange(cur: number, prev: number) {
  if (prev === 0) return null
  return Math.round(((cur - prev) / prev) * 100)
}

// ─── スタッフ別集計 ───────────────────────────────────
function staffMetrics(
  staff: StaffRow[],
  visits: Visit[],
  purchases: Purchase[]
) {
  return staff.map(s => {
    const sv = visits.filter(v => v.staff_id === s.id)
    const sp = purchases.filter(p => p.staff_id === s.id)
    return {
      name:        s.name,
      visitCount:  sv.length,
      treatSales:  treatmentTotal(sv),
      prodSales:   productTotal(sp),
      avgSpend:    avgSpend(sv, sp),
      prodRate:    productRate(sv, sp),
      repeatRate:  repeatRate(sv),
    }
  })
}

// ─── 月末売上予測 ─────────────────────────────────────
function calcPrediction(curSales: number, today: Date) {
  const daysInMonth  = endOfMonth(today).getDate()
  const daysElapsed  = today.getDate()
  if (daysElapsed === 0) return curSales
  const dailyAvg     = curSales / daysElapsed
  return Math.round(dailyAvg * daysInMonth)
}

// ─── メインAPIハンドラ ────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    // 認証チェック
    const supabase = await createSupabaseServer()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { data: member } = await supabase
      .from("store_members").select("store_id").eq("user_id", user.id).single()
    if (!member) return NextResponse.json({ error: "No store" }, { status: 403 })

    const storeId = member.store_id
    const { monthlyGoal = 0 } = await req.json().catch(() => ({}))

    // 期間設定
    const today         = new Date()
    const thisMonthStart = format(startOfMonth(today))
    const thisMonthEnd   = format(endOfMonth(today))
    const lastMonthStart = format(startOfMonth(subMonths(today, 1)))
    const lastMonthEnd   = format(endOfMonth(subMonths(today, 1)))

    // データ一括取得
    const [
      { data: visitsThis   },
      { data: purchasesThis},
      { data: visitsLast   },
      { data: purchasesLast},
      { data: staffData    },
      { data: customers    },
      { data: allVisits    },
    ] = await Promise.all([
      supabase.from("visits").select("treatment_price,customer_id,staff_id,visited_at,treatment_menu")
        .eq("salon_id", storeId).gte("visited_at", thisMonthStart).lte("visited_at", thisMonthEnd),
      supabase.from("purchases").select("unit_price,quantity,customer_id,staff_id")
        .eq("salon_id", storeId).gte("purchased_at", thisMonthStart).lte("purchased_at", thisMonthEnd),
      supabase.from("visits").select("treatment_price,customer_id,staff_id,visited_at,treatment_menu")
        .eq("salon_id", storeId).gte("visited_at", lastMonthStart).lte("visited_at", lastMonthEnd),
      supabase.from("purchases").select("unit_price,quantity,customer_id,staff_id")
        .eq("salon_id", storeId).gte("purchased_at", lastMonthStart).lte("purchased_at", lastMonthEnd),
      supabase.from("staff").select("id,name").eq("salon_id", storeId).eq("is_active", true),
      supabase.from("customers").select("id,visit_cycle_days").eq("salon_id", storeId),
      supabase.from("visits").select("customer_id,visited_at")
        .eq("salon_id", storeId).order("visited_at", { ascending: false }),
    ])

    const vThis = (visitsThis    ?? []) as Visit[]
    const pThis = (purchasesThis ?? []) as Purchase[]
    const vLast = (visitsLast    ?? []) as Visit[]
    const pLast = (purchasesLast ?? []) as Purchase[]
    const staff = (staffData     ?? []) as StaffRow[]
    const custs = (customers     ?? []) as Customer[]

    // ── 今月指標 ──
    const totalThis  = treatmentTotal(vThis) + productTotal(pThis)
    const totalLast  = treatmentTotal(vLast) + productTotal(pLast)
    const visitCntThis  = visitCustomers(vThis)
    const visitCntLast  = visitCustomers(vLast)
    const avgSpendThis  = avgSpend(vThis, pThis)
    const avgSpendLast  = avgSpend(vLast, pLast)
    const prodRateThis  = productRate(vThis, pThis)
    const prodRateLast  = productRate(vLast, pLast)
    const treatThis     = treatmentTotal(vThis)
    const treatLast     = treatmentTotal(vLast)
    const prodSalesThis = productTotal(pThis)
    const prodSalesLast = productTotal(pLast)
    const repeatThis    = repeatRate(vThis)
    const repeatLast    = repeatRate(vLast)

    // 来店周期超過顧客数
    const lastVisitMap: Record<string, string> = {}
    for (const v of (allVisits ?? [])) {
      if (!lastVisitMap[v.customer_id]) lastVisitMap[v.customer_id] = v.visited_at
    }
    const overdueCount = custs.filter(c => {
      if (!c.visit_cycle_days) return false
      const last = lastVisitMap[c.id]
      if (!last) return false
      return addDays(parseDate(last), c.visit_cycle_days) < today
    }).length

    // ── 月末売上予測 ──
    const predictedSales = calcPrediction(totalThis, today)
    const daysInMonth    = endOfMonth(today).getDate()
    const daysElapsed    = today.getDate()
    const daysRemaining  = daysInMonth - daysElapsed

    // ── 目標差分 ──
    const goalGap         = monthlyGoal > 0 ? monthlyGoal - predictedSales : null
    const visitsNeeded    = monthlyGoal > 0 && avgSpendThis > 0
      ? Math.ceil(Math.max(0, monthlyGoal - totalThis) / avgSpendThis)
      : null
    const productNeeded   = monthlyGoal > 0
      ? Math.max(0, monthlyGoal - predictedSales)
      : null

    // ── スタッフ別指標 ──
    const sMetrics = staffMetrics(staff, vThis, pThis)

    // ── データサマリー文字列（AIへの入力） ──
    const pct = (a: number | null) => a === null ? "データなし" : (a >= 0 ? `+${a}%` : `${a}%`)
    const yen = (n: number) => `¥${n.toLocaleString()}`

    const dataStr = `
# ${today.getFullYear()}年${today.getMonth()+1}月 サロン経営データ（${daysElapsed}日経過 / ${daysInMonth}日）

## 売上サマリー
| 項目 | 今月 | 先月 | 変化 |
|------|------|------|------|
| 総売上 | ${yen(totalThis)} | ${yen(totalLast)} | ${pct(pctChange(totalThis, totalLast))} |
| 施術売上 | ${yen(treatThis)} | ${yen(treatLast)} | ${pct(pctChange(treatThis, treatLast))} |
| 物販売上 | ${yen(prodSalesThis)} | ${yen(prodSalesLast)} | ${pct(pctChange(prodSalesThis, prodSalesLast))} |
| 来店人数 | ${visitCntThis}名 | ${visitCntLast}名 | ${pct(pctChange(visitCntThis, visitCntLast))} |
| 客単価 | ${yen(avgSpendThis)} | ${yen(avgSpendLast)} | ${pct(pctChange(avgSpendThis, avgSpendLast))} |
| 物販購入率 | ${prodRateThis}% | ${prodRateLast}% | ${pct(pctChange(prodRateThis, prodRateLast))} |
| 再来率 | ${repeatThis}% | ${repeatLast}% | - |
| 来店周期超過顧客 | ${overdueCount}名 | - | - |

## 月末売上予測
- 現在売上: ${yen(totalThis)}
- 日次ペース: ${yen(Math.round(totalThis / Math.max(1,daysElapsed)))}
- 月末予測: ${yen(predictedSales)}
- 残り日数: ${daysRemaining}日
${monthlyGoal > 0 ? `- 月間目標: ${yen(monthlyGoal)}\n- 予測と目標の差: ${goalGap && goalGap > 0 ? `-${yen(goalGap)}（不足）` : '達成見込み'}` : '- 月間目標: 未設定'}

## スタッフ別データ
${sMetrics.map(s =>
`- ${s.name}: 来店${s.visitCount}件 / 施術${yen(s.treatSales)} / 物販${yen(s.prodSales)} / 客単価${yen(s.avgSpend)} / 物販率${s.prodRate}% / 再来率${s.repeatRate}%`
).join("\n") || "スタッフデータなし"}
`.trim()

    // ── OpenAI呼び出し ──────────────────────────────
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey || apiKey === "your_openai_api_key_here") {
      // APIキー未設定時はモックデータを返す
      return NextResponse.json({ metrics: buildMetrics(
        totalThis, totalLast, treatThis, prodSalesThis,
        visitCntThis, avgSpendThis, prodRateThis, repeatThis, overdueCount,
        predictedSales, daysElapsed, daysInMonth, monthlyGoal, goalGap, visitsNeeded, sMetrics
      ), analysis: mockAnalysis(totalThis, totalLast, overdueCount, prodRateThis, sMetrics, predictedSales, monthlyGoal) })
    }

    const openai = new OpenAI({ apiKey })

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.7,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `あなたはエステサロン専門の経営分析AIです。
オーナーやスタッフが毎朝ダッシュボードで見る分析コメントを生成します。
・簡潔で実用的な日本語にしてください
・数字の根拠を示しながら具体的に書いてください
・上から目線にならず、伴走するパートナーとしての口調にしてください
・必ず以下のJSONキーのみで回答してください`
        },
        {
          role: "user",
          content: `以下のデータを分析し、JSONで回答してください。

${dataStr}

## 回答形式（JSON）
{
  "sales_summary": "今月の売上状況を2〜3文で説明（好調/低調の理由を含む）",
  "decline_reasons": "売上が下がっている場合はその主要因、上がっている場合は好調の要因を2文で",
  "improvements": [
    "今月優先すべき改善施策1（具体的な行動を含む）",
    "今月優先すべき改善施策2（具体的な行動を含む）",
    "今月優先すべき改善施策3（具体的な行動を含む）"
  ],
  "staff_comments": {
    ${sMetrics.map(s => `"${s.name}": "強みと改善点を1文で"`).join(",\n    ")}
  },
  "prediction_comment": "月末売上予測について1〜2文でコメント",
  "goal_comment": "${monthlyGoal > 0 ? '目標達成のために今からできることを1〜2文で' : '目標未設定のため、来月の目標設定を勧める一言'}"
}`
        }
      ]
    })

    const raw = completion.choices[0]?.message?.content ?? "{}"
    const analysis = JSON.parse(raw)

    return NextResponse.json({
      metrics: buildMetrics(
        totalThis, totalLast, treatThis, prodSalesThis,
        visitCntThis, avgSpendThis, prodRateThis, repeatThis, overdueCount,
        predictedSales, daysElapsed, daysInMonth, monthlyGoal, goalGap, visitsNeeded, sMetrics
      ),
      analysis,
    })

  } catch (err: unknown) {
    console.error("AI analysis error:", err)
    const message = err instanceof Error ? err.message : "Unknown error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// ── 計算済み指標をまとめる ────────────────────────────
function buildMetrics(
  totalThis: number, totalLast: number,
  treatThis: number, prodSalesThis: number,
  visitCntThis: number, avgSpendThis: number,
  prodRateThis: number, repeatThis: number, overdueCount: number,
  predictedSales: number, daysElapsed: number, daysInMonth: number,
  monthlyGoal: number, goalGap: number | null, visitsNeeded: number | null,
  sMetrics: ReturnType<typeof staffMetrics>
) {
  const pct = (a: number, b: number) => b === 0 ? null : Math.round(((a - b) / b) * 100)
  return {
    totalThis, totalLast, totalDiff: pct(totalThis, totalLast),
    treatThis, prodSalesThis,
    visitCntThis, avgSpendThis, prodRateThis, repeatThis, overdueCount,
    predictedSales, daysElapsed, daysInMonth, daysRemaining: daysInMonth - daysElapsed,
    monthlyGoal, goalGap, visitsNeeded,
    staffMetrics: sMetrics,
  }
}

// ── APIキー未設定時のモックコメント ──────────────────
function mockAnalysis(
  totalThis: number, totalLast: number, overdue: number,
  prodRate: number, staff: ReturnType<typeof staffMetrics>,
  predicted: number, goal: number
) {
  const diff = totalLast > 0 ? Math.round(((totalThis - totalLast) / totalLast) * 100) : 0
  return {
    sales_summary: `今月の売上は¥${totalThis.toLocaleString()}です。${diff >= 0 ? `先月比+${diff}%と順調に推移しています。` : `先月比${diff}%と落ち込んでいます。早めの対策が必要です。`}`,
    decline_reasons: diff < 0
      ? `来店人数または客単価の低下が主な要因と考えられます。物販提案の強化や未来店顧客への声がけを優先してください。`
      : `来店ペースは安定しています。物販提案をさらに強化することで売上を伸ばせる余地があります。`,
    improvements: [
      `来店周期超過の${overdue}名に今週中にフォローアップ連絡を入れましょう`,
      `物販購入率${prodRate}%を高めるため、施術後に必ず1商品おすすめしましょう`,
      `高単価メニューへのアップセル案内を積極的に行いましょう`,
    ],
    staff_comments: Object.fromEntries(
      staff.map(s => [
        s.name,
        `施術売上¥${s.treatSales.toLocaleString()}、物販率${s.prodRate}%。${s.prodRate < 30 ? '物販提案の強化が課題です。' : '物販提案が得意です。'}`
      ])
    ),
    prediction_comment: `現在のペースで行くと月末売上は¥${predicted.toLocaleString()}になる見込みです。`,
    goal_comment: goal > 0
      ? `目標まで残り¥${Math.max(0, goal - predicted).toLocaleString()}です。残り日数での挽回を意識しましょう。`
      : `月間目標を設定すると、達成までに必要な行動が明確になります。まず目標を入力してみましょう。`,
  }
}
