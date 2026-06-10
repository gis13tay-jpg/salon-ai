import { createSupabaseServer } from "@/lib/supabase/server"
import { Service, BookingSettings } from "@/lib/reservations"
import { notFound, redirect } from "next/navigation"
import CalendarSelectClient from "./CalendarSelectClient"

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ service_id?: string }>
}

export default async function DatetimePage({ params, searchParams }: Props) {
  const { slug } = await params
  const { service_id } = await searchParams

  if (!service_id) redirect(`/booking/${slug}`)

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

  return (
    <div className="min-h-screen" style={{ background: "#FAFAF8" }}>
      {/* ヘッダー */}
      <header className="bg-white border-b border-[rgba(212,175,55,0.20)]">
        <div className="max-w-2xl mx-auto px-5 py-5">
          <a href={`/booking/${slug}`} className="text-[13px] text-[#B89A20] hover:opacity-70 transition-opacity flex items-center gap-1.5 mb-4">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            メニューに戻る
          </a>
          <div className="w-10 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mb-3 opacity-60" />
          <h1 className="font-mincho text-[22px] text-[#222222] tracking-wide">日時を選択</h1>
        </div>
      </header>

      {/* サービスサマリー */}
      <div className="max-w-2xl mx-auto px-5 pt-6">
        <div className="bg-white rounded-2xl border border-[rgba(212,175,55,0.25)] p-4 flex items-center gap-4 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
          <div className="w-10 h-10 rounded-xl bg-[#FAF5DF] flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-[#D4AF37]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-semibold text-[#222222]">{service.name}</p>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="text-[13px] text-[#888888]">{service.duration_minutes}分</span>
              <span className="w-px h-3 bg-[#E0DDD8]" />
              <span className="text-[13px] font-semibold text-[#B89A20]">¥{service.price.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* カレンダー（Client Component） */}
      <div className="max-w-2xl mx-auto px-5 py-6">
        <CalendarSelectClient
          slug={slug}
          serviceId={service_id}
          maxDaysAhead={settings.max_booking_days_ahead}
          closedDays={settings.closed_days}
        />
      </div>

      <footer className="max-w-2xl mx-auto px-5 py-10 text-center">
        <p className="text-[11px] text-[#C8C0B8] tracking-widest uppercase">Powered by Salon Planner</p>
      </footer>
    </div>
  )
}
