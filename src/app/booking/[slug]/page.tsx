import { createSupabaseServer } from "@/lib/supabase/server"
import { Service, BookingSettings } from "@/lib/reservations"
import Link from "next/link"

type Props = { params: Promise<{ slug: string }> }

export default async function BookingTopPage({ params }: Props) {
  const { slug } = await params
  const supabase = await createSupabaseServer()

  // booking_settings を slug で検索
  const { data: settings } = await supabase
    .from("salon_booking_settings")
    .select("*")
    .eq("booking_slug", slug)
    .single<BookingSettings>()

  if (!settings) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#FAFAF8" }}>
        <div className="text-center px-6">
          <p className="text-[#888888] text-[16px]">予約ページが見つかりません。</p>
        </div>
      </div>
    )
  }

  if (!settings.is_public_booking_enabled) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#FAFAF8" }}>
        <div className="text-center px-6 max-w-md">
          <div className="w-16 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mb-8 opacity-60" />
          <p className="font-mincho text-[20px] text-[#222222] tracking-wide mb-3">
            現在オンライン予約を受け付けていません
          </p>
          <p className="text-[14px] text-[#888888] leading-relaxed">
            詳しくはサロンへ直接お問い合わせください。
          </p>
          <div className="w-16 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mt-8 opacity-40" />
        </div>
      </div>
    )
  }

  // サービス一覧
  const { data: services } = await supabase
    .from("services")
    .select("*")
    .eq("salon_id", settings.salon_id)
    .eq("is_active", true)
    .order("sort_order")

  // サロン情報
  const { data: store } = await supabase
    .from("stores")
    .select("name, address")
    .eq("id", settings.salon_id)
    .single()

  return (
    <div className="min-h-screen" style={{ background: "#FAFAF8" }}>
      {/* ヘッダー */}
      <header className="bg-white border-b border-[rgba(212,175,55,0.20)] sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-5 py-5">
          <div className="w-10 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mb-4 opacity-60" />
          <h1 className="font-mincho text-[24px] text-[#222222] tracking-[0.15em] leading-tight">
            {store?.name ?? "サロン"}
          </h1>
          <p className="text-[13px] text-[#D4AF37] mt-1 tracking-[0.12em]">オンライン予約</p>
          {store?.address && (
            <p className="text-[12px] text-[#AAAAAA] mt-1">{store.address}</p>
          )}
        </div>
      </header>

      {/* メインコンテンツ */}
      <main className="max-w-2xl mx-auto px-5 py-8">
        <div className="mb-6">
          <h2 className="text-[13px] font-semibold tracking-[0.16em] uppercase text-[#888888] mb-1">
            メニューを選択
          </h2>
          <div className="w-8 h-px bg-gradient-to-r from-[#D4AF37] to-transparent opacity-60" />
        </div>

        {!services || services.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[rgba(212,175,55,0.20)] p-8 text-center">
            <p className="text-[#888888] text-[15px]">現在ご利用いただけるメニューがありません。</p>
          </div>
        ) : (
          <div className="space-y-3">
            {(services as Service[]).map((service) => (
              <Link
                key={service.id}
                href={`/booking/${slug}/datetime?service_id=${service.id}`}
                className="block bg-white rounded-2xl border border-[rgba(212,175,55,0.20)] shadow-[0_2px_12px_rgba(0,0,0,0.04)] p-5 hover:border-[rgba(212,175,55,0.50)] hover:shadow-[0_4px_20px_rgba(212,175,55,0.12)] transition-all duration-200 group"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[16px] font-semibold text-[#222222] group-hover:text-[#B89A20] transition-colors">
                      {service.name}
                    </h3>
                    {service.description && (
                      <p className="text-[13px] text-[#888888] mt-1.5 leading-relaxed line-clamp-2">
                        {service.description}
                      </p>
                    )}
                    <div className="flex items-center gap-4 mt-3">
                      <span className="text-[13px] text-[#888888]">
                        <span className="text-[#555555] font-medium">{service.duration_minutes}</span> 分
                      </span>
                      <span className="w-px h-3 bg-[#E0DDD8]" />
                      <span className="text-[14px] font-semibold text-[#B89A20]">
                        ¥{service.price.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#FAF5DF] border border-[rgba(212,175,55,0.30)] flex items-center justify-center mt-1 group-hover:bg-[#D4AF37] transition-colors">
                    <svg className="w-4 h-4 text-[#D4AF37] group-hover:text-white transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      {/* フッター */}
      <footer className="max-w-2xl mx-auto px-5 py-12 text-center">
        <div className="w-16 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mb-5 opacity-40" />
        <p className="text-[11px] text-[#C8C0B8] tracking-widest uppercase">
          Powered by Salon Planner
        </p>
      </footer>
    </div>
  )
}
