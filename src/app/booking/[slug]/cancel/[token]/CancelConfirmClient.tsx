"use client"

import { useState } from "react"
import Link from "next/link"

type Props = { token: string; slug: string }

export default function CancelConfirmClient({ token, slug }: Props) {
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState("")

  async function handleCancel() {
    setLoading(true)
    setError("")
    try {
      const res = await fetch(`/api/reservations/cancel/${token}`, { method: "POST" })
      if (!res.ok) throw new Error("キャンセルに失敗しました")
      setDone(true)
    } catch {
      setError("キャンセルの処理に失敗しました。再度お試しください。")
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="bg-white rounded-2xl border border-[rgba(212,175,55,0.20)] p-8 shadow-[0_2px_12px_rgba(0,0,0,0.04)] text-center">
        <div className="w-12 h-12 rounded-full bg-[#F0EDE8] flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-[#888888]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="text-[17px] font-semibold text-[#222222] mb-2">予約をキャンセルしました</p>
        <p className="text-[13px] text-[#888888] mb-6">ご利用をお待ちしております</p>
        <Link
          href={`/booking/${slug}`}
          className="inline-flex items-center gap-2 text-[14px] text-[#B89A20] border border-[rgba(212,175,55,0.35)] px-6 py-3 rounded-xl hover:bg-[#FAF5DF] transition-all"
        >
          予約ページへ戻る
        </Link>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-[rgba(212,175,55,0.20)] p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
      {error && (
        <div className="bg-rose-50 border border-rose-100 rounded-xl px-4 py-3 text-[14px] text-rose-600 mb-5">
          {error}
        </div>
      )}

      <p className="text-[14px] text-[#555555] leading-relaxed mb-6">
        上記の予約をキャンセルします。<br />
        キャンセル後は元に戻すことができません。よろしいですか？
      </p>

      <div className="space-y-3">
        <button
          onClick={handleCancel}
          disabled={loading}
          className="w-full py-3.5 rounded-xl bg-rose-500 text-white text-[15px] font-semibold hover:bg-rose-600 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              処理中...
            </span>
          ) : "キャンセルする"}
        </button>

        <Link
          href={`/booking/${slug}`}
          className="block w-full py-3.5 rounded-xl border border-[#E8E4DE] text-[#888888] text-[15px] font-medium text-center hover:bg-[#FAFAF8] transition-colors"
        >
          戻る
        </Link>
      </div>
    </div>
  )
}
