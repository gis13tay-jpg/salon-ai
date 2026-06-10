import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import { Reservation, STATUS_LABELS, STATUS_COLORS, toDateStr, toTimeStr } from "@/lib/reservations"
import { Card, PageHeader } from "@/components/ui/Card"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, Phone, Mail, User, FileText, ExternalLink } from "lucide-react"
import ReservationDetailClient from "./ReservationDetailClient"

async function getData(id: string, salonId: string) {
  const supabase = await createSupabaseServer()
  const [reservationRes, bookingRes] = await Promise.all([
    supabase
      .from("reservations")
      .select("*, service:services(id,name,duration_minutes,price), customer:customers(id,name), staff:staff(id,name)")
      .eq("id", id)
      .eq("salon_id", salonId)
      .single(),
    supabase
      .from("salon_booking_settings")
      .select("booking_slug")
      .eq("salon_id", salonId)
      .single(),
  ])
  return {
    reservation: reservationRes.data as Reservation | null,
    bookingSlug: bookingRes.data?.booking_slug ?? null,
  }
}

export default async function ReservationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const salonId = await requireStoreId()
  const { reservation, bookingSlug } = await getData(id, salonId)

  if (!reservation) notFound()

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader
        title="予約詳細"
        back={
          <Link
            href="/reservations"
            className="w-8 h-8 rounded-full bg-white border border-[rgba(212,175,55,0.22)] flex items-center justify-center text-[#888888] hover:text-[#222222] transition-colors shadow-sm flex-shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
        }
      />

      {/* 予約情報 */}
      <Card>
        <p className="text-[11px] font-semibold text-[#888888] uppercase tracking-wider mb-4">
          予約情報
        </p>
        <div className="space-y-3">
          {/* 日時 */}
          <InfoRow label="日時">
            <span className="text-[15px] font-bold text-[#222222]">
              {toDateStr(reservation.start_at).replace(/-/g, "/")} {toTimeStr(reservation.start_at)}
              {reservation.end_at && (
                <span className="text-[#888888] font-normal"> 〜 {toTimeStr(reservation.end_at)}</span>
              )}
            </span>
          </InfoRow>

          {/* サービス */}
          <InfoRow label="サービス">
            <span className="text-[14px] text-[#222222]">
              {reservation.service?.name ?? "—"}
            </span>
            {reservation.service && (
              <span className="ml-2 text-[13px] text-[#888888]">
                {reservation.service.duration_minutes}分 · ¥{reservation.service.price.toLocaleString()}
              </span>
            )}
          </InfoRow>

          {/* ステータス */}
          <InfoRow label="ステータス">
            <span
              className={`text-[12px] font-bold px-3 py-1.5 rounded-full border ${STATUS_COLORS[reservation.status]}`}
            >
              {STATUS_LABELS[reservation.status]}
            </span>
          </InfoRow>

          {/* スタッフ */}
          {reservation.staff && (
            <InfoRow label="担当スタッフ">
              <span className="text-[14px] text-[#222222]">{reservation.staff.name}</span>
            </InfoRow>
          )}

          {/* 料金 */}
          {reservation.service?.price !== undefined && (
            <InfoRow label="料金">
              <span className="text-[15px] font-bold text-[#222222]">
                ¥{reservation.service.price.toLocaleString()}
              </span>
            </InfoRow>
          )}
        </div>
      </Card>

      {/* 顧客情報 */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <p className="text-[11px] font-semibold text-[#888888] uppercase tracking-wider">
            顧客情報
          </p>
          {reservation.customer_id && (
            <Link
              href={`/customers/${reservation.customer_id}`}
              className="flex items-center gap-1 text-[12px] text-[#B89A20] hover:text-[#D4AF37] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              カルテを見る
            </Link>
          )}
        </div>
        <div className="space-y-3">
          <InfoRow label="氏名">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-[#C8C0B8]" />
              <span className="text-[14px] font-semibold text-[#222222]">{reservation.customer_name}</span>
            </div>
          </InfoRow>
          {reservation.customer_phone && (
            <InfoRow label="電話">
              <a href={`tel:${reservation.customer_phone}`} className="flex items-center gap-2 text-[14px] text-[#222222] hover:text-[#B89A20]">
                <Phone className="w-4 h-4 text-[#C8C0B8]" />
                {reservation.customer_phone}
              </a>
            </InfoRow>
          )}
          {reservation.customer_email && (
            <InfoRow label="メール">
              <a href={`mailto:${reservation.customer_email}`} className="flex items-center gap-2 text-[14px] text-[#222222] hover:text-[#B89A20] truncate">
                <Mail className="w-4 h-4 text-[#C8C0B8] flex-shrink-0" />
                <span className="truncate">{reservation.customer_email}</span>
              </a>
            </InfoRow>
          )}
        </div>
      </Card>

      {/* メモ */}
      {reservation.note && (
        <Card>
          <div className="flex items-center gap-2 mb-2">
            <FileText className="w-4 h-4 text-[#C8C0B8]" />
            <p className="text-[11px] font-semibold text-[#888888] uppercase tracking-wider">メモ</p>
          </div>
          <p className="text-[14px] text-[#222222] whitespace-pre-wrap leading-relaxed">{reservation.note}</p>
        </Card>
      )}

      {/* ステータス変更・キャンセル（Client） */}
      <ReservationDetailClient
        reservation={reservation}
        bookingSlug={bookingSlug}
      />
    </div>
  )
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="min-w-[80px] text-[12px] text-[#888888] pt-0.5">{label}</span>
      <div className="flex-1">{children}</div>
    </div>
  )
}
