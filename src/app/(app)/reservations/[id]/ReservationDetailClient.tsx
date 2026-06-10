"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Reservation, ReservationStatus, STATUS_LABELS, STATUS_COLORS } from "@/lib/reservations"
import { Card } from "@/components/ui/Card"
import { ChevronDown } from "lucide-react"

const STATUS_OPTIONS: ReservationStatus[] = ["reserved", "visited", "cancelled", "no_show"]

export default function ReservationDetailClient({
  reservation,
  bookingSlug,
}: {
  reservation: Reservation
  bookingSlug: string | null
}) {
  const router = useRouter()
  const [status, setStatus] = useState<ReservationStatus>(reservation.status)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleStatusChange(newStatus: ReservationStatus) {
    if (newStatus === status) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/reservations/${reservation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) throw new Error("ステータスの更新に失敗しました")
      setStatus(newStatus)
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました")
    } finally {
      setSaving(false)
    }
  }

  async function handleCancel() {
    if (!confirm("この予約をキャンセルしますか？この操作は取り消せません。")) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/reservations/${reservation.id}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("キャンセルに失敗しました")
      router.push("/reservations")
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました")
      setSaving(false)
    }
  }

  const cancelUrl =
    bookingSlug && reservation.cancel_token
      ? `${typeof window !== "undefined" ? window.location.origin : ""}/booking/${bookingSlug}/cancel/${reservation.cancel_token}`
      : null

  return (
    <div className="space-y-4">
      {/* ステータスバッジ */}
      <Card>
        <p className="text-[11px] font-semibold text-[#888888] uppercase tracking-wider mb-3">
          ステータス
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <span
            className={`text-[12px] font-bold px-3 py-1.5 rounded-full border ${STATUS_COLORS[status]}`}
          >
            {STATUS_LABELS[status]}
          </span>

          {/* ステータス変更ドロップダウン */}
          <div className="relative">
            <select
              value={status}
              onChange={(e) => handleStatusChange(e.target.value as ReservationStatus)}
              disabled={saving}
              className="appearance-none bg-white border border-[rgba(212,175,55,0.35)] text-[#222222] text-sm rounded-xl px-4 py-2 pr-8 font-medium focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/30 disabled:opacity-50 cursor-pointer"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#888888] pointer-events-none" />
          </div>

          {saving && <span className="text-sm text-[#888888]">保存中...</span>}
        </div>
        {error && (
          <p className="mt-2 text-sm text-rose-500">{error}</p>
        )}
      </Card>

      {/* キャンセルURL */}
      {cancelUrl && (
        <Card variant="gold">
          <p className="text-[11px] font-semibold text-[#888888] uppercase tracking-wider mb-2">
            キャンセルURL
          </p>
          <p className="text-[13px] text-[#B89A20] break-all font-mono">{cancelUrl}</p>
        </Card>
      )}

      {/* キャンセルボタン */}
      {status !== "cancelled" && (
        <button
          onClick={handleCancel}
          disabled={saving}
          className="w-full py-3 rounded-xl border border-rose-200 text-rose-500 text-sm font-semibold hover:bg-rose-50 transition-colors disabled:opacity-50"
        >
          予約をキャンセル
        </button>
      )}
    </div>
  )
}
