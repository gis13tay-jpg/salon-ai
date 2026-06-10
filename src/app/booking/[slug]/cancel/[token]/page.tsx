import { createSupabaseServer } from "@/lib/supabase/server"
import { Reservation, toDateStr, toTimeStr } from "@/lib/reservations"
import Link from "next/link"
import CancelConfirmClient from "./CancelConfirmClient"

type Props = {
  params: Promise<{ slug: string; token: string }>
}

export default async function CancelPage({ params }: Props) {
  const { slug, token } = await params
  const supabase = await createSupabaseServer()

  const { data: reservation } = await supabase
    .from("reservations")
    .select("*, service:services(id,name,price,duration_minutes)")
    .eq("cancel_token", token)
    .single<Reservation>()

  if (!reservation || reservation.status !== "reserved") {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#FAFAF8" }}>
        <div className="text-center px-6 max-w-md">
          <div className="w-16 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mb-8 opacity-60" />
          <p className="font-mincho text-[20px] text-[#222222] tracking-wide mb-3">
            キャンセル済みか存在しない予約です
          </p>
          <p className="text-[14px] text-[#888888] leading-relaxed mb-8">
            この予約はすでにキャンセルされているか、見つかりませんでした。
          </p>
          <Link
            href={`/booking/${slug}`}
            className="inline-flex items-center gap-2 text-[14px] text-[#B89A20] border border-[rgba(212,175,55,0.35)] px-6 py-3 rounded-xl hover:bg-[#FAF5DF] transition-all"
          >
            予約ページへ
          </Link>
          <div className="w-16 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mt-8 opacity-40" />
        </div>
      </div>
    )
  }

  const startTime = toTimeStr(reservation.start_at)
  const endTime = toTimeStr(reservation.end_at)
  const dateObj = new Date(reservation.start_at)
  const dateLabel = dateObj.toLocaleDateString("ja-JP", {
    year: "numeric", month: "long", day: "numeric", weekday: "short",
  })

  return (
    <div className="min-h-screen" style={{ background: "#FAFAF8" }}>
      <header className="bg-white border-b border-[rgba(212,175,55,0.20)]">
        <div className="max-w-2xl mx-auto px-5 py-5">
          <div className="w-10 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mb-3 opacity-60" />
          <h1 className="font-mincho text-[22px] text-[#222222] tracking-wide">予約のキャンセル</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-8 space-y-5">
        {/* 予約内容 */}
        <div className="bg-white rounded-2xl border border-[rgba(212,175,55,0.25)] p-6 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
          <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#D4AF37] mb-4">キャンセルする予約</p>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#888888]">お名前</span>
              <span className="text-[14px] font-semibold text-[#222222]">{reservation.customer_name} 様</span>
            </div>
            <div className="flex items-start justify-between gap-4">
              <span className="text-[13px] text-[#888888] flex-shrink-0">メニュー</span>
              <span className="text-[14px] font-semibold text-[#222222] text-right">{reservation.service?.name ?? "—"}</span>
            </div>
            <div className="flex items-start justify-between gap-4">
              <span className="text-[13px] text-[#888888] flex-shrink-0">日時</span>
              <span className="text-[14px] font-semibold text-[#222222] text-right">{dateLabel}<br />{startTime} 〜 {endTime}</span>
            </div>
          </div>
        </div>

        <CancelConfirmClient token={token} slug={slug} />
      </main>

      <footer className="max-w-2xl mx-auto px-5 py-10 text-center">
        <p className="text-[11px] text-[#C8C0B8] tracking-widest uppercase">Powered by Salon Planner</p>
      </footer>
    </div>
  )
}
