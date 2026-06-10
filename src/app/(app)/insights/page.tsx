import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import {
  format, startOfMonth, endOfMonth, subMonths,
  parseDate, diffDays,
} from "@/lib/date"
import Link from "next/link"
import { PageHeader } from "@/components/ui/Card"
import { calcChurnRisks } from "@/lib/churn"
import { Sparkles, Gift, AlertTriangle, ShoppingBag, Users } from "lucide-react"

/* ─── 肌タイプ別おすすめ商品マトリックス ─────── */
const SKIN_PRODUCT_MAP: Record<string, { keyword: string; reason: string }[]> = {
  "乾燥肌":  [
    { keyword: "保湿",   reason: "乾燥肌には水分補給・保湿力の高いアイテムが効果的です" },
    { keyword: "美容液",  reason: "角質層への集中保水ケアをおすすめします" },
    { keyword: "クリーム", reason: "夜のバリア機能強化にリッチなクリームが喜ばれます" },
  ],
  "敏感肌":  [
    { keyword: "低刺激",   reason: "刺激の少ないノンアルコール処方が肌に優しいです" },
    { keyword: "鎮静",    reason: "赤みや炎症を抑える成分配合のアイテムが向いています" },
    { keyword: "無香料",   reason: "香料フリーで肌への負担を最小限にできます" },
  ],
  "脂性肌":  [
    { keyword: "さっぱり",  reason: "皮脂バランスを整えるさっぱりタイプがおすすめです" },
    { keyword: "毛穴",    reason: "毛穴の目立ちにくさをケアするアイテムが喜ばれます" },
    { keyword: "化粧水",   reason: "軽めのテクスチャーで水分補給できます" },
  ],
  "混合肌":  [
    { keyword: "バランス",  reason: "Tゾーンと乾燥部位のバランスを整えます" },
    { keyword: "化粧水",   reason: "水分と油分のバランスを整える処方が最適です" },
    { keyword: "ジェル",   reason: "軽いテクスチャーで部分的なケアが可能です" },
  ],
  "普通肌":  [
    { keyword: "UVケア",  reason: "今の肌状態を維持するため紫外線対策が重要です" },
    { keyword: "エイジング", reason: "予防ケアとして早めのエイジング対策がおすすめです" },
    { keyword: "美白",    reason: "透明感アップのためのケアが人気です" },
  ],
}

/* ─── 来店予約の今日リスト（reservations テーブル使用）─── */
async function getTodayReservations(salonId: string, today: string) {
  const supabase = await createSupabaseServer()
  const { data } = await supabase
    .from("reservations")
    .select("customer_name, customer_id, service_name")
    .eq("salon_id", salonId)
    .eq("date", today)
    .eq("status", "reserved")
  return data ?? []
}

async function getInsightsData(SALON_ID: string) {
  const supabase = await createSupabaseServer()
  const now = new Date()
  const todayStr = format(now)
  const s0 = format(startOfMonth(now))
  const e0 = format(endOfMonth(now))
  const s1 = format(startOfMonth(subMonths(now, 1)))
  const e1 = format(endOfMonth(subMonths(now, 1)))
  const sixMonthsAgo = format(subMonths(now, 6))

  const [customersRes, allVisitsRes, purchasesThisRes, purchasesLastRes, purchasesSixRes] = await Promise.all([
    supabase.from("customers").select(
      "id,name,birth_date,visit_cycle_days,first_visit_date,skin_type,skin_concerns,family_info,hobbies,conversation_notes,caution_notes"
    ).eq("salon_id", SALON_ID),
    supabase.from("visits").select("customer_id,visited_at").eq("salon_id", SALON_ID).order("visited_at", { ascending: false }),
    supabase.from("purchases").select("customer_id,unit_price,quantity").eq("salon_id", SALON_ID).gte("purchased_at", s0).lte("purchased_at", e0),
    supabase.from("purchases").select("customer_id,unit_price,quantity").eq("salon_id", SALON_ID).gte("purchased_at", s1).lte("purchased_at", e1),
    supabase.from("purchases").select("customer_id,purchased_at").eq("salon_id", SALON_ID).gte("purchased_at", sixMonthsAgo),
  ])

  const custList = customersRes.data ?? []
  const visits = allVisitsRes.data ?? []

  const visitCountMap: Record<string, number> = {}
  const lastVisitMap: Record<string, string> = {}
  for (const v of visits) {
    visitCountMap[v.customer_id] = (visitCountMap[v.customer_id] ?? 0) + 1
    if (!lastVisitMap[v.customer_id]) lastVisitMap[v.customer_id] = v.visited_at
  }

  const buyerIds = new Set((purchasesSixRes.data ?? []).map(p => p.customer_id))

  // ── 誕生日14日以内の顧客 ──
  const birthdaySoon = custList.filter(c => {
    if (!c.birth_date) return false
    const bd = new Date(c.birth_date)
    const thisYear = new Date(now.getFullYear(), bd.getMonth(), bd.getDate())
    const d = diffDays(thisYear, now)
    return d >= 0 && d <= 14
  }).map(c => {
    const bd = new Date(c.birth_date!)
    const thisYear = new Date(now.getFullYear(), bd.getMonth(), bd.getDate())
    const daysUntil = diffDays(thisYear, now)
    return {
      ...c,
      daysUntil,
      visitCount: visitCountMap[c.id] ?? 0,
    }
  }).sort((a, b) => a.daysUntil - b.daysUntil)

  // ── フォロー推奨顧客（churn）──
  const churnRisks = calcChurnRisks(custList, visits)
  const followRisks = churnRisks.filter(r => r.level === "danger" || r.level === "high_danger").slice(0, 5)

  // ── 物販率 ──
  const visitorsThis = new Set(visits.filter(v => v.visited_at >= s0 && v.visited_at <= e0).map(v => v.customer_id)).size
  const buyersThis = new Set((purchasesThisRes.data ?? []).map(p => p.customer_id)).size
  const visitorsLast = new Set(visits.filter(v => v.visited_at >= s1 && v.visited_at <= e1).map(v => v.customer_id)).size
  const buyersLast = new Set((purchasesLastRes.data ?? []).map(p => p.customer_id)).size
  const prodRateThis = visitorsThis > 0 ? Math.round((buyersThis / visitorsThis) * 100) : 0
  const prodRateLast = visitorsLast > 0 ? Math.round((buyersLast / visitorsLast) * 100) : 0

  // ── 肌タイプ別おすすめ候補（来月来店予定の顧客から）──
  const skinSuggest = custList.filter(c => {
    if (!c.skin_type) return false
    const last = lastVisitMap[c.id]
    if (!last) return false
    // 30日以内に来店した顧客で、商品提案のチャンスがある人
    const days = diffDays(now, parseDate(last))
    return days <= 60 && !buyerIds.has(c.id) // 直近購入なし
  }).slice(0, 4)

  return {
    birthdaySoon,
    followRisks,
    churnHighCount: churnRisks.filter(r => r.level === "high_danger" || r.level === "danger").length,
    churnCautionCount: churnRisks.filter(r => r.level === "caution").length,
    prodRateThis,
    prodRateLast,
    skinSuggest,
    custList,
    visitCountMap,
    lastVisitMap,
    todayStr,
  }
}

/* ─── ページ ──────────────────────────────────── */
export default async function InsightsPage() {
  const SALON_ID = await requireStoreId()
  const d = await getInsightsData(SALON_ID)
  const now = new Date()
  const monthLabel = `${now.getMonth() + 1}月`

  const prodRateDiff = d.prodRateLast > 0 ? d.prodRateThis - d.prodRateLast : null

  return (
    <div className="space-y-8 max-w-2xl">
      <PageHeader
        title="AIマネージャーからの提案"
        sub="カルテデータをもとにした今日の提案"
      />

      {/* ══════════════════════
          ① 誕生日フォロー提案
      ══════════════════════ */}
      {d.birthdaySoon.length > 0 && (
        <ProposalSection
          icon={<Gift className="w-4 h-4 text-[#D4AF37]" />}
          iconBg="bg-[#FAF5DF]"
          title="誕生日フォロー提案"
          badge={`${d.birthdaySoon.length}名`}
          badgeColor="text-[#B89A20] bg-[#FAF5DF] border-[rgba(212,175,55,0.35)]"
          sub={`今後14日以内に誕生日を迎えるお客様です`}
        >
          <div className="space-y-3">
            {d.birthdaySoon.map(c => {
              const bd = new Date(c.birth_date!)
              const age = now.getFullYear() - bd.getFullYear()
              // パーソナライズされたメッセージ提案
              const hints: string[] = []
              if (c.family_info) hints.push(`家族：${c.family_info}`)
              if (c.hobbies) hints.push(`趣味：${c.hobbies}`)
              if (c.skin_type) hints.push(`肌：${c.skin_type}`)

              return (
                <Link key={c.id} href={`/customers/${c.id}`}>
                  <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-4 hover:shadow-md transition-all hover:-translate-y-0.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#FAF5DF] border border-[rgba(212,175,55,0.30)] flex items-center justify-center flex-shrink-0">
                          <span className="font-mincho text-[15px] text-[#B89A20] font-semibold">
                            {c.name.slice(0, 1)}
                          </span>
                        </div>
                        <div>
                          <p className="text-[16px] font-semibold text-[#222222]">{c.name} 様</p>
                          <p className="text-[12px] text-[#888888]">
                            {bd.getMonth() + 1}/{bd.getDate()} お誕生日
                            {c.daysUntil === 0 ? "（今日！）" : `（あと${c.daysUntil}日）`}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FAF5DF] text-[#D4AF37] border border-[rgba(212,175,55,0.35)] flex-shrink-0">
                        {c.daysUntil === 0 ? "今日" : `${c.daysUntil}日後`}
                      </span>
                    </div>
                    {hints.length > 0 && (
                      <div className="mt-3 p-3 bg-[#FAFAF8] rounded-xl">
                        <p className="text-[11px] font-semibold text-[#D4AF37] mb-1">カルテ情報（提案のヒント）</p>
                        <p className="text-[12px] text-[#555555]">{hints.join(" · ")}</p>
                        {c.conversation_notes && (
                          <p className="text-[12px] text-[#888888] mt-1 line-clamp-2">「{c.conversation_notes}」</p>
                        )}
                      </div>
                    )}
                    <p className="text-[12px] text-[#B89A20] mt-2 font-medium">
                      → カルテを確認してバースデーメッセージを送りましょう
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        </ProposalSection>
      )}

      {/* ══════════════════════
          ② フォロー推奨顧客
      ══════════════════════ */}
      {d.followRisks.length > 0 && (
        <ProposalSection
          icon={<AlertTriangle className="w-4 h-4 text-rose-500" />}
          iconBg="bg-rose-50"
          title="フォロー推奨顧客への提案"
          badge={`${d.followRisks.length}名`}
          badgeColor="text-rose-600 bg-rose-50 border-rose-100"
          sub="来店周期を超過しています。カルテ情報を活かしてアプローチしましょう"
        >
          <div className="space-y-3">
            {d.followRisks.map(r => {
              // 顧客のカルテ情報を取得
              const cust = d.custList.find(c => c.id === r.customerId)
              const hints: string[] = []
              if (cust?.skin_type) hints.push(cust.skin_type)
              if (cust?.hobbies) hints.push(cust.hobbies)

              return (
                <Link key={r.customerId} href={`/customers/${r.customerId}`}>
                  <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-4 hover:shadow-md transition-all hover:-translate-y-0.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[16px] font-semibold text-[#222222]">{r.customerName} 様</p>
                        <p className="text-[12px] text-[#888888] mt-0.5">
                          最終来店 {r.daysSince}日前 · {r.overdueDays}日超過
                        </p>
                      </div>
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border flex-shrink-0 ${
                        r.level === "high_danger"
                          ? "bg-rose-50 text-rose-600 border-rose-100"
                          : "bg-orange-50 text-orange-600 border-orange-100"
                      }`}>
                        {r.level === "high_danger" ? "緊急フォロー" : "フォロー推奨"}
                      </span>
                    </div>
                    {(hints.length > 0 || cust?.conversation_notes) && (
                      <div className="mt-3 p-3 bg-[#FAFAF8] rounded-xl">
                        {hints.length > 0 && (
                          <p className="text-[12px] text-[#555555] mb-1">{hints.join(" · ")}</p>
                        )}
                        {cust?.conversation_notes && (
                          <p className="text-[12px] text-[#888888] line-clamp-2">
                            会話メモ：「{cust.conversation_notes}」
                          </p>
                        )}
                      </div>
                    )}
                    <p className="text-[12px] text-[#B89A20] mt-2 font-medium">
                      → カルテを見てパーソナルなフォローメッセージを送りましょう
                    </p>
                  </div>
                </Link>
              )
            })}
            {d.churnHighCount > d.followRisks.length && (
              <Link href="/churn-risk"
                className="flex items-center justify-center gap-2 py-3 text-[13px] text-[#B89A20] font-medium hover:opacity-80 transition-opacity">
                残り {d.churnHighCount - d.followRisks.length}名を見る →
              </Link>
            )}
          </div>
        </ProposalSection>
      )}

      {/* ══════════════════════
          ③ 肌タイプ別物販提案
      ══════════════════════ */}
      {d.skinSuggest.length > 0 && (
        <ProposalSection
          icon={<ShoppingBag className="w-4 h-4 text-[#6050A0]" />}
          iconBg="bg-[#F3F0FB]"
          title="物販提案候補"
          badge={`${d.skinSuggest.length}名`}
          badgeColor="text-[#6050A0] bg-[#F3F0FB] border-[rgba(96,80,160,0.20)]"
          sub="カルテの肌タイプ情報をもとにした物販提案候補です"
        >
          <div className="space-y-3">
            {d.skinSuggest.map(c => {
              const suggestions = SKIN_PRODUCT_MAP[c.skin_type!] ?? []
              return (
                <Link key={c.id} href={`/customers/${c.id}`}>
                  <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-4 hover:shadow-md transition-all hover:-translate-y-0.5">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-[#FAF5DF] border border-[rgba(212,175,55,0.30)] flex items-center justify-center flex-shrink-0">
                        <span className="font-mincho text-[15px] text-[#B89A20] font-semibold">
                          {c.name.slice(0, 1)}
                        </span>
                      </div>
                      <div>
                        <p className="text-[16px] font-semibold text-[#222222]">{c.name} 様</p>
                        <p className="text-[12px] text-[#888888]">
                          肌タイプ：{c.skin_type}
                          {c.skin_concerns && ` · ${c.skin_concerns}`}
                        </p>
                      </div>
                    </div>
                    {suggestions.slice(0, 2).map(s => (
                      <div key={s.keyword} className="bg-[#F3F0FB] rounded-xl px-3 py-2 mb-2">
                        <p className="text-[12px] font-semibold text-[#6050A0]">「{s.keyword}」系をおすすめ</p>
                        <p className="text-[11px] text-[#888888] mt-0.5">{s.reason}</p>
                      </div>
                    ))}
                  </div>
                </Link>
              )
            })}
          </div>
        </ProposalSection>
      )}

      {/* ══════════════════════
          ④ 物販率サマリー
      ══════════════════════ */}
      <ProposalSection
        icon={<Users className="w-4 h-4 text-emerald-600" />}
        iconBg="bg-emerald-50"
        title="今月の物販・来店状況"
        sub={`${monthLabel}の数値サマリー`}
      >
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-4 text-center">
            <p className="text-[11px] text-[#888888] tracking-wide mb-2">{monthLabel}物販率</p>
            <p className="text-[30px] font-bold text-[#222222] leading-none">
              {d.prodRateThis}<span className="text-[15px] font-normal">%</span>
            </p>
            {prodRateDiff !== null && (
              <p className={`text-[11px] font-semibold mt-1.5 ${prodRateDiff >= 0 ? "text-emerald-600" : "text-rose-500"}`}>
                {prodRateDiff >= 0 ? "▲" : "▼"}{Math.abs(prodRateDiff)}pt 先月比
              </p>
            )}
          </div>
          <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-4 text-center">
            <p className="text-[11px] text-[#888888] tracking-wide mb-2">フォロー推奨</p>
            <p className={`text-[30px] font-bold leading-none ${d.churnHighCount > 0 ? "text-rose-600" : "text-[#222222]"}`}>
              {d.churnHighCount}<span className="text-[15px] font-normal text-[#888888] ml-1">名</span>
            </p>
          </div>
          <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-4 text-center">
            <p className="text-[11px] text-[#888888] tracking-wide mb-2">要観察</p>
            <p className="text-[30px] font-bold leading-none text-amber-600">
              {d.churnCautionCount}<span className="text-[15px] font-normal text-[#888888] ml-1">名</span>
            </p>
          </div>
        </div>
        <div className="mt-3 flex gap-2 flex-wrap">
          <Link href="/churn-risk"
            className="text-[13px] text-[#B89A20] border border-[rgba(212,175,55,0.40)] px-4 py-2 rounded-xl hover:bg-[#FAF5DF] transition-all">
            フォロー推奨顧客を見る →
          </Link>
          <Link href="/products"
            className="text-[13px] text-[#6050A0] border border-[rgba(96,80,160,0.30)] px-4 py-2 rounded-xl hover:bg-[#F3F0FB] transition-all">
            商品管理へ →
          </Link>
        </div>
      </ProposalSection>

      {/* データが少ない場合のメッセージ */}
      {d.birthdaySoon.length === 0 && d.followRisks.length === 0 && d.skinSuggest.length === 0 && (
        <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-10 text-center shadow-[0_2px_16px_rgba(0,0,0,0.05)]">
          <Sparkles className="w-8 h-8 text-[#D4AF37] mx-auto mb-3" />
          <p className="text-[16px] font-mincho text-[#222222]">現在の提案はありません</p>
          <p className="text-[13px] text-[#888888] mt-2 leading-relaxed">
            顧客カルテに肌タイプや趣味・会話メモを記録すると<br />
            AIマネージャーが個別の提案を生成します
          </p>
          <Link href="/customers"
            className="inline-block mt-4 text-[13px] text-[#B89A20] border border-[rgba(212,175,55,0.40)] px-5 py-2.5 rounded-xl hover:bg-[#FAF5DF] transition-all">
            顧客カルテを充実させる →
          </Link>
        </div>
      )}
    </div>
  )
}

/* ─── セクションコンポーネント ─────────────────── */
function ProposalSection({
  icon, iconBg, title, badge, badgeColor, sub, children
}: {
  icon: React.ReactNode
  iconBg: string
  title: string
  badge?: string
  badgeColor?: string
  sub?: string
  children: React.ReactNode
}) {
  return (
    <section>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-full ${iconBg} flex items-center justify-center flex-shrink-0`}>
            {icon}
          </div>
          <div>
            <h2 className="text-[18px] font-semibold text-[#222222]">{title}</h2>
            {sub && <p className="text-[12px] text-[#888888] mt-0.5">{sub}</p>}
          </div>
        </div>
        {badge && (
          <span className={`text-[12px] font-bold px-3 py-1 rounded-full border flex-shrink-0 ${badgeColor}`}>
            {badge}
          </span>
        )}
      </div>
      {children}
    </section>
  )
}
