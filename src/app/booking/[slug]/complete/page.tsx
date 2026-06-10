import { createSupabaseServer } from "@/lib/supabase/server"
import { Reservation, toDateStr, toTimeStr } from "@/lib/reservations"
import { notFound } from "next/navigation"
import CancelUrlCopy from "./CancelUrlCopy"
import Link from "next/link"

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ reservation_id?: string; cancel_token?: string }>
}

export default async function CompletePage({ params, searchParams }: Props) {
  const { slug } = await params
  const { reservation_id, cancel_token } = await searchParams

  if (!reservation_id || !cancel_token) notFound()

  const supabase = await createSupabaseServer()

  const { data: reservation } = await supabase
    .from("reservations")
    .select("*, service:services(id,name,price,duration_minutes)")
    .eq("id", reservation_id)
    .eq("cancel_token", cancel_token)
    .single<Reservation>()

  if (!reservation) notFound()

  const dateStr = toDateStr(reservation.start_at)
  const startTime = toTimeStr(reservation.start_at)
  const endTime = toTimeStr(reservation.end_at)

  const dateObj = new Date(reservation.start_at)
  const dateLabel = dateObj.toLocaleDateString("ja-JP", {
    year: "numeric", month: "long", day: "numeric", weekday: "short",
  })

  return (
    <div className="min-h-screen" style={{ background: "#FAFAF8" }}>
      <main className="max-w-2xl mx-auto px-5 py-12">
        {/* 完了ヘッダー */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-[#FAF5DF] border-2 border-[rgba(212,175,55,0.40)] flex items-center justify-center mx-auto mb-5">
            <svg className="w-8 h-8 text-[#D4AF37]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div className="w-16 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mb-5 opacity-60" />
          <h1 className="font-mincho text-[26px] text-[#222222] tracking-[0.12em]">予約が確定しました</h1>
          <p className="text-[14px] text-[#888888] mt-2">ご予約ありがとうございます</p>
          <div className="w-16 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mt-5 opacity-40" />
        </div>

        {/* 予約詳細 */}
        <div className="bg-white rounded-2xl border border-[rgba(212,175,55,0.25)] p-6 shadow-[0_2px_20px_rgba(0,0,0,0.05)] space-y-4 mb-5">
          <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#D4AF37]">予約内容</p>
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-4">
              <span className="text-[13px] text-[#888888] flex-shrink-0">メニュー</span>
              <span className="text-[14px] font-semibold text-[#222222] text-right">{reservation.service?.name ?? "—"}</span>
            </div>
            <div className="flex items-start justify-between gap-4">
              <span className="text-[13px] text-[#888888] flex-shrink-0">日時</span>
              <span className="text-[14px] font-semibold text-[#222222] text-right">{dateLabel}<br />{startTime} 〜 {endTime}</span>
            </div>
            {reservation.service?.price != null && (
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-[#888888]">料金</span>
                <span className="text-[15px] font-bold text-[#B89A20]">¥{reservation.service.price.toLocaleString()}</span>
              </div>
            )}
            <div className="h-px bg-[#F0EDE8]" />
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#888888]">お名前</span>
              <span className="text-[14px] font-semibold text-[#222222]">{reservation.customer_name} 様</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#888888]">電話番号</span>
              <span className="text-[14px] text-[#555555]">{reservation.customer_phone}</span>
            </div>
          </div>
        </div>

        {/* キャンセルURL */}
        <div className="bg-white rounded-2xl border border-[rgba(212,175,55,0.20)] p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] mb-5">
          <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#888888] mb-2">キャンセルについて</p>
          <p className="text-[13px] text-[#888888] leading-relaxed mb-4">
            予約のキャンセルは下記のURLから行えます。<br />
            URLは大切に保管してください。
          </p>
          <CancelUrlCopy slug={slug} cancelToken={cancel_token} />
        </div>

        {/* 別の予約 */}
        <div className="text-center">
          <Link
            href={`/booking/${slug}`}
            className="inline-flex items-center gap-2 text-[14px] text-[#B89A20] border border-[rgba(212,175,55,0.35)] px-6 py-3 rounded-xl hover:bg-[#FAF5DF] transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            別の予約をする
          </Link>
        </div>
      </main>

      <footer className="max-w-2xl mx-auto px-5 py-8 text-center">
        <p className="text-[11px] text-[#C8C0B8] tracking-widest uppercase">Powered by Salon Planner</p>
      </footer>
    </div>
  )
}
