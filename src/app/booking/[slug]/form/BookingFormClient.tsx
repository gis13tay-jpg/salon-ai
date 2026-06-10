"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

type Props = {
  slug: string
  salonId: string
  serviceId: string
  date: string
  start: string
  end: string
}

export default function BookingFormClient({ slug, salonId, serviceId, date, start, end }: Props) {
  const router = useRouter()
  const [form, setForm] = useState({
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    note: "",
  })
  const [loading, setLoading] = useState(false)
  const [conflictError, setConflictError] = useState(false)
  const [error, setError] = useState("")

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setConflictError(false)
    setError("")

    const start_at = new Date(`${date}T${start}:00`).toISOString()
    const end_at = new Date(`${date}T${end}:00`).toISOString()

    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          salon_id: salonId,
          service_id: serviceId,
          customer_name: form.customer_name,
          customer_phone: form.customer_phone,
          customer_email: form.customer_email,
          start_at,
          end_at,
          note: form.note || null,
        }),
      })

      if (res.status === 409) {
        setConflictError(true)
        setLoading(false)
        return
      }

      if (!res.ok) {
        setError("予約の送信に失敗しました。再度お試しください。")
        setLoading(false)
        return
      }

      const data = await res.json()
      router.push(
        `/booking/${slug}/complete?reservation_id=${data.id}&cancel_token=${data.cancel_token}`
      )
    } catch {
      setError("ネットワークエラーが発生しました。再度お試しください。")
      setLoading(false)
    }
  }

  if (conflictError) {
    return (
      <div className="bg-white rounded-2xl border border-rose-100 p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-full bg-rose-50 flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <p className="text-[16px] font-semibold text-[#222222] mb-2">
            申し訳ありません
          </p>
          <p className="text-[14px] text-[#888888] leading-relaxed">
            選択された時間帯はすでに予約が入りました。<br />
            別の日時を選択してください。
          </p>
        </div>
        <a
          href={`/booking/${slug}/datetime?service_id=${serviceId}`}
          className="block w-full text-center py-3 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white text-[14px] font-semibold shadow-[0_2px_8px_rgba(212,175,55,0.30)] hover:-translate-y-0.5 transition-all"
        >
          日時選択に戻る
        </a>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-[rgba(212,175,55,0.20)] p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
      <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#D4AF37] mb-5">お客様情報</p>

      {error && (
        <div className="bg-rose-50 border border-rose-100 rounded-xl px-4 py-3 text-[14px] text-rose-600 mb-5">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <label className="text-[12px] font-semibold tracking-[0.12em] uppercase text-[#555555]">
            お名前 <span className="text-rose-400">*</span>
          </label>
          <input
            className="w-full rounded-xl border border-[#E8E4DE] bg-[#FAFAF8] px-4 py-3 text-[15px] text-[#222222] placeholder-[#C8C0B8] focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[rgba(212,175,55,0.30)] transition-colors"
            type="text"
            value={form.customer_name}
            onChange={e => set("customer_name", e.target.value)}
            placeholder="山田 花子"
            required
            autoComplete="name"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[12px] font-semibold tracking-[0.12em] uppercase text-[#555555]">
            電話番号 <span className="text-rose-400">*</span>
          </label>
          <input
            className="w-full rounded-xl border border-[#E8E4DE] bg-[#FAFAF8] px-4 py-3 text-[15px] text-[#222222] placeholder-[#C8C0B8] focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[rgba(212,175,55,0.30)] transition-colors"
            type="tel"
            value={form.customer_phone}
            onChange={e => set("customer_phone", e.target.value)}
            placeholder="090-0000-0000"
            required
            autoComplete="tel"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[12px] font-semibold tracking-[0.12em] uppercase text-[#555555]">
            メールアドレス <span className="text-rose-400">*</span>
          </label>
          <input
            className="w-full rounded-xl border border-[#E8E4DE] bg-[#FAFAF8] px-4 py-3 text-[15px] text-[#222222] placeholder-[#C8C0B8] focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[rgba(212,175,55,0.30)] transition-colors"
            type="email"
            value={form.customer_email}
            onChange={e => set("customer_email", e.target.value)}
            placeholder="hanako@example.com"
            required
            autoComplete="email"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[12px] font-semibold tracking-[0.12em] uppercase text-[#555555]">
            ご要望・メモ（任意）
          </label>
          <textarea
            className="w-full rounded-xl border border-[#E8E4DE] bg-[#FAFAF8] px-4 py-3 text-[15px] text-[#222222] placeholder-[#C8C0B8] focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[rgba(212,175,55,0.30)] transition-colors resize-none"
            rows={3}
            value={form.note}
            onChange={e => set("note", e.target.value)}
            placeholder="アレルギーや特別なご要望があればご記入ください"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white text-[15px] font-semibold shadow-[0_2px_12px_rgba(212,175,55,0.35)] hover:-translate-y-0.5 hover:shadow-[0_4px_20px_rgba(212,175,55,0.45)] transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                送信中...
              </span>
            ) : "予約を確定する"}
          </button>
        </div>

        <p className="text-[12px] text-[#AAAAAA] text-center leading-relaxed">
          予約確定後にキャンセル用URLをお伝えします。<br />
          予約内容は変更できない場合があります。
        </p>
      </form>
    </div>
  )
}
