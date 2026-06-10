"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { createSupabaseClient } from "@/lib/supabase/client"
import { PageHeader } from "@/components/ui/Card"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

type ServiceOption = { id: string; name: string; duration_minutes: number; price: number }
type StaffOption = { id: string; name: string }

const supabase = createSupabaseClient()

export default function NewReservationPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [fetchingData, setFetchingData] = useState(true)
  const [services, setServices] = useState<ServiceOption[]>([])
  const [staffList, setStaffList] = useState<StaffOption[]>([])
  const [salonId, setSalonId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    service_id: "",
    date: "",
    time: "",
    staff_id: "",
    note: "",
  })

  useEffect(() => {
    async function load() {
      setFetchingData(true)
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { data: memberData } = await supabase
          .from("store_members")
          .select("store_id")
          .eq("user_id", user.id)
          .single()

        const sid = memberData?.store_id ?? null
        setSalonId(sid)
        if (!sid) return

        const [servicesRes, staffRes] = await Promise.all([
          supabase
            .from("services")
            .select("id,name,duration_minutes,price")
            .eq("salon_id", sid)
            .eq("is_active", true)
            .order("sort_order"),
          supabase
            .from("staff")
            .select("id,name")
            .eq("salon_id", sid)
            .eq("is_active", true),
        ])

        setServices(servicesRes.data ?? [])
        setStaffList(staffRes.data ?? [])
      } finally {
        setFetchingData(false)
      }
    }
    load()
  }, [])

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!salonId) return
    setLoading(true)
    setError(null)

    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          salon_id: salonId,
          customer_name: form.customer_name,
          customer_phone: form.customer_phone,
          customer_email: form.customer_email,
          service_id: form.service_id,
          start_at: form.date && form.time ? new Date(`${form.date}T${form.time}:00`).toISOString() : undefined,
          staff_id: form.staff_id || undefined,
          note: form.note || undefined,
        }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body?.error ?? "予約の作成に失敗しました")
      }

      const created = await res.json()
      router.push(`/reservations/${created.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました")
      setLoading(false)
    }
  }

  if (fetchingData) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-[#888888] text-sm">読み込み中...</p>
      </div>
    )
  }

  return (
    <div className="space-y-5 max-w-lg">
      <PageHeader
        title="新規予約"
        sub="管理者による直接予約登録"
        back={
          <Link
            href="/reservations"
            className="w-8 h-8 rounded-full bg-white border border-[rgba(212,175,55,0.22)] flex items-center justify-center text-[#888888] hover:text-[#222222] transition-colors shadow-sm flex-shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 顧客情報 */}
        <section className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl shadow-[0_2px_16px_rgba(0,0,0,0.05)] p-5 space-y-4">
          <p className="text-[11px] font-semibold text-[#888888] uppercase tracking-wider">顧客情報</p>
          <F label="顧客名 *">
            <input
              className="salon-input"
              value={form.customer_name}
              onChange={(e) => set("customer_name", e.target.value)}
              placeholder="山田 花子"
              required
            />
          </F>
          <F label="電話番号 *">
            <input
              className="salon-input"
              type="tel"
              value={form.customer_phone}
              onChange={(e) => set("customer_phone", e.target.value)}
              placeholder="090-1234-5678"
              required
            />
          </F>
          <F label="メールアドレス *">
            <input
              className="salon-input"
              type="email"
              value={form.customer_email}
              onChange={(e) => set("customer_email", e.target.value)}
              placeholder="example@email.com"
              required
            />
          </F>
        </section>

        {/* 予約内容 */}
        <section className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl shadow-[0_2px_16px_rgba(0,0,0,0.05)] p-5 space-y-4">
          <p className="text-[11px] font-semibold text-[#888888] uppercase tracking-wider">予約内容</p>
          <F label="サービス *">
            <select
              className="salon-input"
              value={form.service_id}
              onChange={(e) => set("service_id", e.target.value)}
              required
            >
              <option value="">サービスを選択</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}（{s.duration_minutes}分 · ¥{s.price.toLocaleString()}）
                </option>
              ))}
            </select>
          </F>
          <div className="grid grid-cols-2 gap-3">
            <F label="予約日">
              <input
                className="salon-input"
                type="date"
                value={form.date}
                onChange={(e) => set("date", e.target.value)}
              />
            </F>
            <F label="開始時刻">
              <input
                className="salon-input"
                type="time"
                value={form.time}
                onChange={(e) => set("time", e.target.value)}
              />
            </F>
          </div>
          <F label="担当スタッフ（任意）">
            <select
              className="salon-input"
              value={form.staff_id}
              onChange={(e) => set("staff_id", e.target.value)}
            >
              <option value="">未選択</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </F>
        </section>

        {/* メモ */}
        <section className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl shadow-[0_2px_16px_rgba(0,0,0,0.05)] p-5 space-y-4">
          <p className="text-[11px] font-semibold text-[#888888] uppercase tracking-wider">メモ（任意）</p>
          <textarea
            className="salon-input min-h-[80px] resize-none"
            value={form.note}
            onChange={(e) => set("note", e.target.value)}
            placeholder="ご要望・注意事項など"
          />
        </section>

        {error && (
          <p className="text-sm text-rose-500 bg-rose-50 rounded-xl px-4 py-3">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white px-4 py-2.5 rounded-xl font-semibold text-sm shadow-sm disabled:opacity-50 transition-opacity"
        >
          {loading ? "登録中..." : "予約を登録する"}
        </button>
      </form>
    </div>
  )
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[12px] font-medium text-[#555555]">{label}</label>
      {children}
    </div>
  )
}
