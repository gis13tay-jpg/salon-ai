import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import { format, parseDate, addDays, diffDays, formatJa } from "@/lib/date"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Plus, Phone, Mail, Calendar, ShoppingBag, FileText, Edit3, ChevronRight, CalendarDays } from "lucide-react"
import { Card, Badge } from "@/components/ui/Card"

async function getData(id: string, SALON_ID: string) {
  const supabase = await createSupabaseServer()
  const [customer, visits, purchases, customFields, customValues, appointments] = await Promise.all([
    supabase.from("customers").select("*, staff(name)").eq("id", id).eq("salon_id", SALON_ID).single(),
    supabase.from("visits").select("*, staff(name)").eq("customer_id", id).order("visited_at", { ascending: false }),
    supabase.from("purchases").select("*, staff(name)").eq("customer_id", id).order("purchased_at", { ascending: false }),
    supabase.from("custom_fields").select("*").eq("salon_id", SALON_ID).order("sort_order"),
    supabase.from("customer_custom_values").select("*").eq("customer_id", id),
    supabase.from("appointments").select("*, staff:staff(name)").eq("customer_id", id).order("appointment_date", { ascending: false }).order("start_time", { ascending: false }),
  ])
  return {
    customer: customer.data,
    visits: visits.data ?? [],
    purchases: purchases.data ?? [],
    customFields: customFields.data ?? [],
    customValues: customValues.data ?? [],
    appointments: appointments.data ?? [],
  }
}

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const SALON_ID = await requireStoreId()
  const { customer, visits, purchases, customFields, customValues, appointments } = await getData(id, SALON_ID)
  if (!customer) notFound()

  const lastVisit = visits[0]?.visited_at ?? null
  const nextDue = lastVisit && customer.visit_cycle_days
    ? format(addDays(parseDate(lastVisit), customer.visit_cycle_days))
    : null
  const daysUntil = nextDue ? diffDays(parseDate(nextDue), new Date()) : null
  const totalTreatment = visits.reduce((s, v) => s + v.treatment_price, 0)
  const totalProduct = purchases.reduce((s, p) => s + p.unit_price * p.quantity, 0)

  const valueMap: Record<string, string> = {}
  for (const v of customValues) {
    if (v.field_id) valueMap[v.field_id] = v.value ?? ""
  }

  return (
    <div className="space-y-4 max-w-2xl">
      {/* ヘッダー */}
      <div className="flex items-start gap-3">
        <Link href="/customers" className="mt-1 w-8 h-8 rounded-full bg-white border border-[#f3ede8] flex items-center justify-center text-stone-400 hover:text-stone-700 transition-colors shadow-sm flex-shrink-0">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-stone-800">{customer.name}</h1>
            {customer.name_kana && <span className="text-sm text-stone-400">{customer.name_kana}</span>}
          </div>
          {customer.staff && (
            <p className="text-xs text-stone-400 mt-0.5">担当：{(customer.staff as { name: string }).name}</p>
          )}
        </div>
        <Link href={`/customers/${id}/edit`} className="flex items-center gap-1 text-xs text-stone-400 bg-white border border-[#f3ede8] px-3 py-1.5 rounded-lg shadow-sm hover:text-stone-600 transition-colors">
          <Edit3 className="w-3.5 h-3.5" />
          編集
        </Link>
      </div>

      {/* 次回来店アラート */}
      {nextDue && (
        <div className={`rounded-2xl px-4 py-3 flex items-center gap-2.5 ${
          daysUntil !== null && daysUntil <= 0
            ? "bg-red-50 border border-red-100"
            : daysUntil !== null && daysUntil <= 14
            ? "bg-amber-50 border border-amber-100"
            : "bg-emerald-50 border border-emerald-100"
        }`}>
          <Calendar className={`w-4 h-4 flex-shrink-0 ${daysUntil !== null && daysUntil <= 0 ? "text-red-400" : daysUntil !== null && daysUntil <= 14 ? "text-amber-400" : "text-emerald-400"}`} />
          <div>
            <p className="text-xs font-semibold text-stone-600">次回来店目安</p>
            <p className={`text-sm font-bold ${daysUntil !== null && daysUntil <= 0 ? "text-red-500" : "text-stone-700"}`}>
              {nextDue.replace(/-/g, "/")}
              {daysUntil !== null && (
                <span className="ml-2 font-normal text-xs">
                  {daysUntil <= 0 ? `（${Math.abs(daysUntil)}日超過中）` : `（あと${daysUntil}日）`}
                </span>
              )}
            </p>
          </div>
        </div>
      )}

      {/* 基本情報 */}
      <Card>
        <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-3">基本情報</p>
        <div className="grid grid-cols-2 gap-3">
          {customer.phone && (
            <a href={`tel:${customer.phone}`} className="flex items-center gap-2 text-sm text-stone-700 hover:text-[#e8697a]">
              <Phone className="w-3.5 h-3.5 text-stone-400" />
              {customer.phone}
            </a>
          )}
          {customer.email && (
            <a href={`mailto:${customer.email}`} className="flex items-center gap-2 text-sm text-stone-700 hover:text-[#e8697a] truncate">
              <Mail className="w-3.5 h-3.5 text-stone-400" />
              <span className="truncate">{customer.email}</span>
            </a>
          )}
          {customer.birth_date && (
            <InfoItem label="誕生日" value={formatJa(customer.birth_date)} />
          )}
          {customer.first_visit_date && (
            <InfoItem label="初回来店" value={formatJa(customer.first_visit_date)} />
          )}
          <InfoItem label="来店周期" value={customer.visit_cycle_days ? `${customer.visit_cycle_days}日` : "未設定"} />
          <InfoItem label="最終来店" value={lastVisit ? lastVisit.replace(/-/g, "/") : "記録なし"} />
        </div>

        {/* 売上サマリー */}
        <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-[#f3ede8]">
          <SalesBadge label="施術累計" value={`¥${totalTreatment.toLocaleString()}`} color="rose" />
          <SalesBadge label="物販累計" value={`¥${totalProduct.toLocaleString()}`} color="gold" />
          <SalesBadge label="来店回数" value={`${visits.length}回`} color="neutral" />
        </div>

        {/* メモ */}
        {customer.memo && (
          <div className="mt-4 bg-[#fdf8f5] rounded-xl p-3">
            <div className="flex items-center gap-1.5 mb-1.5">
              <FileText className="w-3.5 h-3.5 text-stone-400" />
              <span className="text-[11px] font-medium text-stone-400">メモ・カルテ</span>
            </div>
            <p className="text-sm text-stone-700 whitespace-pre-wrap leading-relaxed">{customer.memo}</p>
          </div>
        )}
      </Card>

      {/* パーソナルカルテ */}
      {(customer.skin_type || customer.skin_concerns || customer.constitution || customer.allergies ||
        customer.used_products || customer.family_info || customer.hobbies || customer.likes ||
        customer.dislikes || customer.conversation_notes || customer.caution_notes) && (
        <Card>
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-3">パーソナルカルテ</p>
          <div className="space-y-3">
            {/* 肌・体質 */}
            {(customer.skin_type || customer.skin_concerns || customer.constitution || customer.allergies || customer.used_products) && (
              <div>
                <p className="text-[11px] font-semibold text-[#D4AF37] uppercase tracking-wider mb-2">肌・体質</p>
                <div className="grid grid-cols-2 gap-3">
                  {customer.skin_type && <InfoItem label="肌タイプ" value={customer.skin_type} />}
                  {customer.skin_concerns && <InfoItem label="肌の悩み" value={customer.skin_concerns} />}
                  {customer.constitution && <InfoItem label="体質" value={customer.constitution} />}
                  {customer.allergies && <InfoItem label="アレルギー" value={customer.allergies} />}
                  {customer.used_products && <InfoItem label="使用中の商品" value={customer.used_products} />}
                </div>
              </div>
            )}
            {/* ライフスタイル */}
            {(customer.family_info || customer.hobbies || customer.likes || customer.dislikes) && (
              <div className="pt-2 border-t border-[#f3ede8]">
                <p className="text-[11px] font-semibold text-[#D4AF37] uppercase tracking-wider mb-2">ライフスタイル</p>
                <div className="grid grid-cols-2 gap-3">
                  {customer.family_info && <InfoItem label="家族構成" value={customer.family_info} />}
                  {customer.hobbies && <InfoItem label="趣味・興味" value={customer.hobbies} />}
                  {customer.likes && <InfoItem label="好き・お気に入り" value={customer.likes} />}
                  {customer.dislikes && <InfoItem label="苦手なこと" value={customer.dislikes} />}
                </div>
              </div>
            )}
            {/* 会話メモ・注意事項 */}
            {customer.conversation_notes && (
              <div className="pt-2 border-t border-[#f3ede8]">
                <p className="text-[11px] text-stone-400 mb-1">会話メモ</p>
                <p className="text-sm text-stone-700 whitespace-pre-wrap leading-relaxed">{customer.conversation_notes}</p>
              </div>
            )}
            {customer.caution_notes && (
              <div className="pt-2 border-t border-[#f3ede8]">
                <p className="text-[11px] text-rose-500 mb-1 font-semibold">⚠ 注意事項</p>
                <p className="text-sm text-rose-700 whitespace-pre-wrap leading-relaxed">{customer.caution_notes}</p>
              </div>
            )}
          </div>
          <Link href={`/customers/${id}/edit`} className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[#B89A20] border border-[rgba(212,175,55,0.35)] rounded-xl py-2 hover:bg-[#FAF5DF] transition-colors">
            <Edit3 className="w-3 h-3" />
            カルテを編集
          </Link>
        </Card>
      )}

      {/* カスタム項目 */}
      {customFields.length > 0 && (
        <Card>
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-3">カルテ項目</p>
          <div className="grid grid-cols-2 gap-3">
            {customFields.map((f) => (
              <div key={f.id}>
                <p className="text-[11px] text-stone-400">{f.name}</p>
                <p className="text-sm text-stone-700 mt-0.5 font-medium">
                  {valueMap[f.id] || <span className="text-stone-300">未入力</span>}
                </p>
              </div>
            ))}
          </div>
          <Link href={`/customers/${id}/edit`} className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[#e8697a] border border-[#f9d5d5] rounded-xl py-2 hover:bg-[#fdf0f2] transition-colors">
            <Edit3 className="w-3 h-3" />
            カルテ項目を編集
          </Link>
        </Card>
      )}

      {/* 来店記録 */}
      <Card noPad>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#fdf8f5]">
          <h2 className="text-sm font-semibold text-stone-700">来店・施術記録</h2>
          <Link href={`/customers/${id}/visit/new`} className="flex items-center gap-1 text-xs bg-[#fdf0f2] text-[#e8697a] px-3 py-1.5 rounded-lg hover:bg-[#f9d5d5] transition-colors font-medium">
            <Plus className="w-3 h-3" />
            記録追加
          </Link>
        </div>
        {visits.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-stone-300">来店記録がありません</div>
        ) : (
          <div className="divide-y divide-[#fdf8f5]">
            {visits.map((v) => (
              <div key={v.id} className="flex items-center gap-3 px-5 py-3.5">
                <div className="w-1 h-full min-h-[36px] rounded-full bg-gradient-to-b from-[#f4a7b4] to-[#e8697a] flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-stone-800">{v.treatment_menu}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] text-stone-400">{v.visited_at.replace(/-/g, "/")}</span>
                    {v.staff && <span className="text-[11px] text-stone-400">· {(v.staff as { name: string }).name}</span>}
                    {v.next_visit_date && <span className="text-[11px] text-emerald-500">次回：{v.next_visit_date.replace(/-/g, "/")}</span>}
                  </div>
                  {v.memo && <p className="text-[11px] text-stone-400 mt-0.5 truncate">{v.memo}</p>}
                </div>
                <span className="text-sm font-bold text-stone-700 flex-shrink-0">¥{v.treatment_price.toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* 物販記録 */}
      <Card noPad>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#fdf8f5]">
          <h2 className="text-sm font-semibold text-stone-700">物販購入履歴</h2>
          <Link href={`/customers/${id}/purchase/new`} className="flex items-center gap-1 text-xs bg-[#fdf6ec] text-[#c9a96e] px-3 py-1.5 rounded-lg hover:bg-amber-100 transition-colors font-medium">
            <ShoppingBag className="w-3 h-3" />
            購入追加
          </Link>
        </div>
        {purchases.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-stone-300">購入記録がありません</div>
        ) : (
          <div className="divide-y divide-[#fdf8f5]">
            {purchases.map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-5 py-3.5">
                <div className="w-1 h-full min-h-[36px] rounded-full bg-gradient-to-b from-amber-300 to-amber-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-stone-800">
                    {p.product_name}{p.quantity > 1 && <span className="text-stone-400 font-normal"> × {p.quantity}</span>}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] text-stone-400">{p.purchased_at.replace(/-/g, "/")}</span>
                    {p.staff && <span className="text-[11px] text-stone-400">· {(p.staff as { name: string }).name}</span>}
                  </div>
                </div>
                <span className="text-sm font-bold text-stone-700 flex-shrink-0">¥{(p.unit_price * p.quantity).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* ── 予約履歴 ── */}
      <Card noPad>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E4DE]">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#D4AF37]" />
            <h3 className="text-[16px] font-semibold text-[#222222]">予約履歴</h3>
          </div>
          <span className="text-[13px] text-[#888888]">{appointments.length}件</span>
        </div>
        {appointments.length === 0 ? (
          <div className="px-5 py-8 text-center text-[14px] text-[#C8C0B8]">予約履歴がありません</div>
        ) : (
          <div className="divide-y divide-[#F0EDE8]">
            {appointments.map(a => {
              const s = a.status as import("@/lib/availability").AppointmentStatus
              const colors: Record<string, string> = {
                reserved: "text-[#B89A20] bg-[#FAF5DF]",
                visited: "text-emerald-700 bg-emerald-50",
                cancelled: "text-[#888888] bg-[#F0EDE8]",
                no_show: "text-rose-600 bg-rose-50",
              }
              const labels: Record<string, string> = {
                reserved: "予約済み", visited: "来店済み",
                cancelled: "キャンセル", no_show: "無断キャンセル",
              }
              return (
                <Link key={a.id} href={`/calendar/${a.id}`}
                  className="flex items-center gap-4 px-6 py-4 hover:bg-[#FAFAF8] transition-colors">
                  <div className="min-w-[72px]">
                    <p className="text-[14px] font-semibold text-[#222222]">
                      {a.appointment_date.replace(/-/g, "/")}
                    </p>
                    <p className="text-[12px] text-[#888888]">
                      {a.start_time?.slice(0,5)} 〜 {a.end_time?.slice(0,5)}
                    </p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] text-[#222222] truncate">{a.menu ?? "—"}</p>
                    {a.staff && <p className="text-[12px] text-[#888888]">{(a.staff as { name: string }).name}</p>}
                  </div>
                  <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${colors[s] ?? "text-[#888888] bg-[#F0EDE8]"}`}>
                    {labels[s] ?? s}
                  </span>
                </Link>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] text-stone-400">{label}</p>
      <p className="text-sm font-medium text-stone-700 mt-0.5">{value}</p>
    </div>
  )
}

function SalesBadge({ label, value, color }: { label: string; value: string; color: "rose" | "gold" | "neutral" }) {
  const cls = {
    rose: "bg-[#fdf0f2] text-[#e8697a]",
    gold: "bg-[#fdf6ec] text-[#c9a96e]",
    neutral: "bg-stone-50 text-stone-600",
  }[color]
  return (
    <div className={`rounded-xl p-2.5 text-center ${cls}`}>
      <p className="text-[10px] opacity-70">{label}</p>
      <p className="text-sm font-bold mt-0.5">{value}</p>
    </div>
  )
}
