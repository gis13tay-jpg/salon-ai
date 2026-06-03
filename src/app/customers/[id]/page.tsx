import { supabase, SALON_ID } from "@/lib/supabase"
import { format, parseDate, addDays, diffDays, formatJa } from "@/lib/date"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Plus, Calendar, ShoppingBag, Phone, FileText } from "lucide-react"

async function getCustomer(id: string) {
  const { data } = await supabase
    .from("customers")
    .select("*")
    .eq("id", id)
    .eq("salon_id", SALON_ID)
    .single()
  return data
}

async function getVisits(customerId: string) {
  const { data } = await supabase
    .from("visits")
    .select("*, staff(name)")
    .eq("customer_id", customerId)
    .order("visited_at", { ascending: false })
  return data ?? []
}

async function getPurchases(customerId: string) {
  const { data } = await supabase
    .from("purchases")
    .select("*, staff(name)")
    .eq("customer_id", customerId)
    .order("purchased_at", { ascending: false })
  return data ?? []
}

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [customer, visits, purchases] = await Promise.all([
    getCustomer(id),
    getVisits(id),
    getPurchases(id),
  ])

  if (!customer) notFound()

  const lastVisit = visits[0]?.visited_at ?? null
  const nextDue =
    lastVisit && customer.visit_cycle_days
      ? format(addDays(parseDate(lastVisit), customer.visit_cycle_days))
      : null
  const daysUntil = nextDue ? diffDays(parseDate(nextDue), new Date()) : null

  const totalTreatment = visits.reduce((s, v) => s + v.treatment_price, 0)
  const totalProduct = purchases.reduce((s, p) => s + p.unit_price * p.quantity, 0)

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* ヘッダー */}
      <div className="flex items-center gap-3">
        <Link href="/customers" className="text-stone-400 hover:text-stone-700">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold text-stone-800">{customer.name}</h1>
        {customer.name_kana && (
          <span className="text-sm text-stone-400">{customer.name_kana}</span>
        )}
      </div>

      {/* 基本情報カード */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6">
        <div className="flex items-start justify-between mb-4">
          <h2 className="font-semibold text-stone-700 text-sm">基本情報</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          {customer.phone && (
            <InfoItem icon={<Phone className="w-4 h-4" />} label="電話" value={customer.phone} />
          )}
          {customer.birth_date && (
            <InfoItem label="生年月日" value={formatJa(customer.birth_date)} />
          )}
          {customer.first_visit_date && (
            <InfoItem label="初回来店" value={formatJa(customer.first_visit_date)} />
          )}
          <InfoItem label="来店周期" value={customer.visit_cycle_days ? `${customer.visit_cycle_days}日` : "未設定"} />
          <InfoItem label="施術売上合計" value={`¥${totalTreatment.toLocaleString()}`} />
          <InfoItem label="物販購入合計" value={`¥${totalProduct.toLocaleString()}`} />
        </div>

        {/* 次回来店 */}
        {nextDue && (
          <div
            className={`mt-4 rounded-xl px-4 py-3 flex items-center gap-3 ${
              daysUntil !== null && daysUntil <= 0
                ? "bg-red-50 text-red-700"
                : daysUntil !== null && daysUntil <= 14
                ? "bg-amber-50 text-amber-700"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            <Calendar className="w-4 h-4 flex-shrink-0" />
            <span className="text-sm font-medium">
              次回来店目安：{nextDue.replace(/-/g, "/")}
              {daysUntil !== null &&
                (daysUntil <= 0
                  ? ` — ${Math.abs(daysUntil)}日超過しています`
                  : ` — あと${daysUntil}日`)}
            </span>
          </div>
        )}

        {customer.memo && (
          <div className="mt-4 bg-stone-50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="w-4 h-4 text-stone-400" />
              <span className="text-xs text-stone-500 font-medium">メモ・カルテ</span>
            </div>
            <p className="text-sm text-stone-700 whitespace-pre-wrap">{customer.memo}</p>
          </div>
        )}
      </div>

      {/* 来店記録 */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-stone-700">来店・施術記録</h2>
          <Link
            href={`/customers/${id}/visit/new`}
            className="flex items-center gap-1.5 text-xs bg-rose-50 text-rose-600 px-3 py-1.5 rounded-lg hover:bg-rose-100 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            記録追加
          </Link>
        </div>
        {visits.length === 0 ? (
          <p className="text-sm text-stone-400 text-center py-6">来店記録がありません</p>
        ) : (
          <div className="space-y-2">
            {visits.map((v) => (
              <div key={v.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-stone-50">
                <div className="w-1.5 h-1.5 rounded-full bg-rose-300 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-stone-800 font-medium">{v.treatment_menu}</p>
                  <p className="text-xs text-stone-400 mt-0.5">
                    {v.visited_at.replace(/-/g, "/")}
                    {v.staff && ` ・ ${(v.staff as { name: string }).name}`}
                  </p>
                </div>
                <span className="text-sm font-semibold text-stone-700">
                  ¥{v.treatment_price.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 物販記録 */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-stone-700">物販購入記録</h2>
          <Link
            href={`/customers/${id}/purchase/new`}
            className="flex items-center gap-1.5 text-xs bg-amber-50 text-amber-600 px-3 py-1.5 rounded-lg hover:bg-amber-100 transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            購入記録追加
          </Link>
        </div>
        {purchases.length === 0 ? (
          <p className="text-sm text-stone-400 text-center py-6">購入記録がありません</p>
        ) : (
          <div className="space-y-2">
            {purchases.map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-stone-50">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-300 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-stone-800 font-medium">
                    {p.product_name}
                    {p.quantity > 1 && <span className="text-stone-500"> × {p.quantity}</span>}
                  </p>
                  <p className="text-xs text-stone-400 mt-0.5">
                    {p.purchased_at.replace(/-/g, "/")}
                    {p.staff && ` ・ ${(p.staff as { name: string }).name}`}
                  </p>
                </div>
                <span className="text-sm font-semibold text-stone-700">
                  ¥{(p.unit_price * p.quantity).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function InfoItem({
  label,
  value,
  icon,
}: {
  label: string
  value: string
  icon?: React.ReactNode
}) {
  return (
    <div>
      <p className="text-xs text-stone-400">{label}</p>
      <p className="text-sm font-medium text-stone-800 mt-0.5 flex items-center gap-1">
        {icon}
        {value}
      </p>
    </div>
  )
}
