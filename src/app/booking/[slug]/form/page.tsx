import { createSupabaseServer } from "@/lib/supabase/server"
import { Service, BookingSettings } from "@/lib/reservations"
import { notFound, redirect } from "next/navigation"
import BookingFormClient from "./BookingFormClient"

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ service_id?: string; date?: string; start?: string; end?: string }>
}

export default async function BookingFormPage({ params, searchParams }: Props) {
  const { slug } = await params
  const { service_id, date, start, end } = await searchParams

  if (!service_id || !date || !start || !end) redirect(`/booking/${slug}`)

  const supabase = await createSupabaseServer()

  const { data: settings } = await supabase
    .from("salon_booking_settings")
    .select("*")
    .eq("booking_slug", slug)
    .single<BookingSettings>()

  if (!settings || !settings.is_public_booking_enabled) notFound()

  const { data: service } = await supabase
    .from("services")
    .select("*")
    .eq("id", service_id)
    .eq("salon_id", settings.salon_id)
    .eq("is_active", true)
    .single<Service>()

  if (!service) notFound()

  // 日時フォーマット
  const dateObj = new Date(`${date}T${start}:00`)
  const dateLabel = dateObj.toLocaleDateString("ja-JP", {
    year: "numeric", month: "long", day: "numeric", weekday: "short",
  })

  return (
    <div className="min-h-screen" style={{ background: "#FAFAF8" }}>
      {/* ヘッダー */}
      <header className="bg-white border-b border-[rgba(212,175,55,0.20)]">
        <div className="max-w-2xl mx-auto px-5 py-5">
          <a
            href={`/booking/${slug}/datetime?service_id=${service_id}`}
            className="text-[13px] text-[#B89A20] hover:opacity-70 transition-opacity flex items-center gap-1.5 mb-4"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            日時選択に戻る
          </a>
          <div className="w-10 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mb-3 opacity-60" />
          <h1 className="font-mincho text-[22px] text-[#222222] tracking-wide">お客様情報の入力</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-6 space-y-5">
        {/* 予約サマリー */}
        <div className="bg-white rounded-2xl border border-[rgba(212,175,55,0.25)] p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
          <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#D4AF37] mb-3">予約内容</p>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#888888]">メニュー</span>
              <span className="text-[14px] font-semibold text-[#222222]">{service.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#888888]">日時</span>
              <span className="text-[14px] font-semibold text-[#222222]">{dateLabel} {start}〜{end}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#888888]">所要時間</span>
              <span className="text-[14px] text-[#555555]">{service.duration_minutes}分</span>
            </div>
            <div className="h-px bg-[#F0EDE8] my-1" />
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#888888]">料金</span>
              <span className="text-[16px] font-bold text-[#B89A20]">¥{service.price.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* フォーム */}
        <BookingFormClient
          slug={slug}
          salonId={settings.salon_id}
          serviceId={service_id}
          date={date}
          start={start}
          end={end}
        />
      </main>

      <footer className="max-w-2xl mx-auto px-5 py-10 text-center">
        <p className="text-[11px] text-[#C8C0B8] tracking-widest uppercase">Powered by Salon Planner</p>
      </footer>
    </div>
  )
}
