"use client"

import { useState, useEffect } from "react"
import { createSupabaseClient } from "@/lib/supabase/client"
import { BookingSettings } from "@/lib/reservations"
import { Card } from "@/components/ui/Card"
import { Copy, Check, ExternalLink } from "lucide-react"

const supabase = createSupabaseClient()

const DAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"]

export default function BookingSettingsClient({ salonId }: { salonId: string }) {
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const [form, setForm] = useState<{
    booking_slug: string
    is_public_booking_enabled: boolean
    slot_minutes: number
    booking_deadline_hours: number
    max_booking_days_ahead: number
    closed_days: number[]
  }>({
    booking_slug: "",
    is_public_booking_enabled: false,
    slot_minutes: 60,
    booking_deadline_hours: 24,
    max_booking_days_ahead: 30,
    closed_days: [],
  })

  useEffect(() => {
    supabase
      .from("salon_booking_settings")
      .select("*")
      .eq("salon_id", salonId)
      .single()
      .then(({ data }) => {
        if (data) {
          setForm({
            booking_slug: data.booking_slug ?? "",
            is_public_booking_enabled: data.is_public_booking_enabled ?? false,
            slot_minutes: data.slot_minutes ?? 60,
            booking_deadline_hours: data.booking_deadline_hours ?? 24,
            max_booking_days_ahead: data.max_booking_days_ahead ?? 30,
            closed_days: (data.closed_days as number[]) ?? [],
          })
        }
        setFetching(false)
      })
  }, [salonId])

  const set = <K extends keyof typeof form>(k: K, v: typeof form[K]) =>
    setForm((f) => ({ ...f, [k]: v }))

  function toggleClosedDay(day: number) {
    setForm((f) => ({
      ...f,
      closed_days: f.closed_days.includes(day)
        ? f.closed_days.filter((d) => d !== day)
        : [...f.closed_days, day].sort(),
    }))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSaved(false)

    const { error: upsertError } = await supabase
      .from("salon_booking_settings")
      .upsert(
        {
          salon_id: salonId,
          booking_slug: form.booking_slug,
          is_public_booking_enabled: form.is_public_booking_enabled,
          slot_minutes: form.slot_minutes,
          booking_deadline_hours: form.booking_deadline_hours,
          max_booking_days_ahead: form.max_booking_days_ahead,
          closed_days: form.closed_days,
        },
        { onConflict: "salon_id" }
      )

    setLoading(false)
    if (upsertError) {
      setError(upsertError.message)
    } else {
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    }
  }

  function copyBookingUrl() {
    const url = `${window.location.origin}/booking/${form.booking_slug}`
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const bookingUrl =
    typeof window !== "undefined" && form.booking_slug
      ? `${window.location.origin}/booking/${form.booking_slug}`
      : null

  if (fetching) {
    return (
      <div className="py-8 text-center text-[#888888] text-sm">読み込み中...</div>
    )
  }

  return (
    <form onSubmit={handleSave} className="space-y-4">
      {/* 予約ページURL表示 */}
      {bookingUrl && (
        <Card variant="gold">
          <p className="text-[11px] font-semibold text-[#888888] uppercase tracking-wider mb-2">
            予約ページURL
          </p>
          <div className="flex items-center gap-2">
            <a
              href={bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-[13px] text-[#B89A20] break-all font-mono hover:underline flex items-center gap-1 min-w-0"
            >
              <span className="truncate">{bookingUrl}</span>
              <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
            </a>
            <button
              type="button"
              onClick={copyBookingUrl}
              className="flex items-center gap-1 text-[12px] text-[#B89A20] bg-white border border-[rgba(212,175,55,0.35)] px-3 py-1.5 rounded-lg hover:bg-[#FAF5DF] transition-colors flex-shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "コピー済み" : "コピー"}
            </button>
          </div>
        </Card>
      )}

      <Card>
        <p className="text-[11px] font-semibold text-[#888888] uppercase tracking-wider mb-4">
          予約ページ設定
        </p>
        <div className="space-y-4">
          {/* Slug */}
          <F label="予約ページURL（スラッグ）">
            <div className="flex items-center gap-2">
              <span className="text-[13px] text-[#888888] flex-shrink-0">/booking/</span>
              <input
                className="salon-input flex-1"
                value={form.booking_slug}
                onChange={(e) =>
                  set("booking_slug", e.target.value.replace(/[^a-z0-9-]/g, "").toLowerCase())
                }
                placeholder="my-salon"
                pattern="[a-z0-9-]+"
                required
              />
            </div>
            <p className="text-[11px] text-[#C8C0B8] mt-1">英小文字・数字・ハイフンのみ</p>
          </F>

          {/* 公開/非公開トグル */}
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <p className="text-[14px] font-medium text-[#222222]">予約受付を公開する</p>
              <p className="text-[12px] text-[#888888] mt-0.5">オンにすると予約ページが一般公開されます</p>
            </div>
            <div className="relative flex-shrink-0">
              <input
                type="checkbox"
                className="sr-only"
                checked={form.is_public_booking_enabled}
                onChange={(e) => set("is_public_booking_enabled", e.target.checked)}
              />
              <div
                className={`w-12 h-7 rounded-full transition-colors ${
                  form.is_public_booking_enabled
                    ? "bg-gradient-to-br from-[#D4AF37] to-[#B89A20]"
                    : "bg-[#E8E4DE]"
                }`}
              >
                <div
                  className={`absolute top-1.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    form.is_public_booking_enabled ? "translate-x-7" : "translate-x-1.5"
                  }`}
                />
              </div>
            </div>
          </label>
        </div>
      </Card>

      <Card>
        <p className="text-[11px] font-semibold text-[#888888] uppercase tracking-wider mb-4">
          予約ルール
        </p>
        <div className="space-y-4">
          {/* スロット間隔 */}
          <F label="予約枠の間隔">
            <div className="flex gap-2">
              {[30, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => set("slot_minutes", m)}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-colors ${
                    form.slot_minutes === m
                      ? "bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white border-transparent"
                      : "bg-white border-[rgba(212,175,55,0.35)] text-[#555555] hover:border-[#D4AF37]"
                  }`}
                >
                  {m}分
                </button>
              ))}
            </div>
          </F>

          {/* 締切時間 */}
          <F label="予約受付締切（何時間前まで）">
            <div className="flex items-center gap-2">
              <input
                className="salon-input w-24"
                type="number"
                min="0"
                max="168"
                value={form.booking_deadline_hours}
                onChange={(e) => set("booking_deadline_hours", parseInt(e.target.value) || 0)}
              />
              <span className="text-[14px] text-[#555555]">時間前</span>
            </div>
          </F>

          {/* 何日先まで */}
          <F label="何日先まで受付">
            <div className="flex items-center gap-2">
              <input
                className="salon-input w-24"
                type="number"
                min="1"
                max="365"
                value={form.max_booking_days_ahead}
                onChange={(e) => set("max_booking_days_ahead", parseInt(e.target.value) || 1)}
              />
              <span className="text-[14px] text-[#555555]">日先まで</span>
            </div>
          </F>
        </div>
      </Card>

      {/* 定休日 */}
      <Card>
        <p className="text-[11px] font-semibold text-[#888888] uppercase tracking-wider mb-4">
          定休日
        </p>
        <div className="flex gap-2 flex-wrap">
          {DAY_LABELS.map((label, day) => (
            <button
              key={day}
              type="button"
              onClick={() => toggleClosedDay(day)}
              className={`w-10 h-10 rounded-xl text-sm font-bold border transition-colors ${
                form.closed_days.includes(day)
                  ? "bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white border-transparent"
                  : "bg-white border-[rgba(212,175,55,0.35)] text-[#555555] hover:border-[#D4AF37]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-[#C8C0B8] mt-2">選択した曜日は予約を受け付けません</p>
      </Card>

      {error && (
        <p className="text-sm text-rose-500 bg-rose-50 rounded-xl px-4 py-3">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white px-4 py-2.5 rounded-xl font-semibold text-sm shadow-sm disabled:opacity-50 transition-opacity flex items-center justify-center gap-2"
      >
        {loading ? (
          "保存中..."
        ) : saved ? (
          <>
            <Check className="w-4 h-4" />
            保存しました
          </>
        ) : (
          "予約設定を保存する"
        )}
      </button>
    </form>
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
