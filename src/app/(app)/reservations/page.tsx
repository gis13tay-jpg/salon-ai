import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import {
  Reservation,
  ReservationStatus,
  STATUS_LABELS,
  STATUS_COLORS,
  toDateStr,
  toTimeStr,
} from "@/lib/reservations"
import { Card, PageHeader, EmptyState } from "@/components/ui/Card"
import Link from "next/link"
import { Plus, ChevronRight } from "lucide-react"

type StatusFilter = ReservationStatus | "all"

async function getReservations(salonId: string, status: StatusFilter): Promise<Reservation[]> {
  const supabase = await createSupabaseServer()
  let query = supabase
    .from("reservations")
    .select("*, service:services(id,name,duration_minutes,price), customer:customers(id,name), staff:staff(id,name)")
    .eq("salon_id", salonId)
    .order("start_at", { ascending: false })

  if (status !== "all") {
    query = query.eq("status", status)
  }

  const { data } = await query
  return (data ?? []) as Reservation[]
}

const FILTER_TABS: { label: string; value: StatusFilter }[] = [
  { label: "すべて", value: "all" },
  { label: "予約済み", value: "reserved" },
  { label: "来店済み", value: "visited" },
  { label: "キャンセル", value: "cancelled" },
  { label: "無断キャンセル", value: "no_show" },
]

export default async function ReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const { status: statusParam } = await searchParams
  const currentStatus: StatusFilter =
    statusParam && ["reserved", "visited", "cancelled", "no_show", "all"].includes(statusParam)
      ? (statusParam as StatusFilter)
      : "all"

  const salonId = await requireStoreId()
  const reservations = await getReservations(salonId, currentStatus)

  return (
    <div className="space-y-5">
      <PageHeader
        title="予約管理"
        sub={`${reservations.length}件`}
        action={
          <Link
            href="/reservations/new"
            className="flex items-center gap-1.5 bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white px-4 py-2.5 rounded-xl font-semibold text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" />
            新規予約
          </Link>
        }
      />

      {/* ステータスフィルタタブ */}
      <div className="flex gap-2 flex-wrap">
        {FILTER_TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/reservations?status=${tab.value}`}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              currentStatus === tab.value
                ? "bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white shadow-sm"
                : "bg-white border border-[rgba(212,175,55,0.22)] text-[#888888] hover:border-[#D4AF37] hover:text-[#B89A20]"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {reservations.length === 0 ? (
        <Card>
          <EmptyState
            message="予約がありません"
            sub="新規予約ボタンから予約を追加できます"
          />
        </Card>
      ) : (
        <Card noPad>
          <div className="divide-y divide-[#F0EDE8]">
            {reservations.map((r) => {
              const statusColor = STATUS_COLORS[r.status] ?? ""
              const statusLabel = STATUS_LABELS[r.status] ?? r.status
              return (
                <Link
                  key={r.id}
                  href={`/reservations/${r.id}`}
                  className="flex items-center gap-4 px-5 py-4 hover:bg-[#FAFAF8] transition-colors group"
                >
                  {/* 日時 */}
                  <div className="min-w-[90px]">
                    <p className="text-[14px] font-semibold text-[#222222]">
                      {toDateStr(r.start_at).replace(/-/g, "/")}
                    </p>
                    <p className="text-[12px] text-[#888888]">{toTimeStr(r.start_at)}</p>
                  </div>

                  {/* 顧客名・サービス名 */}
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-semibold text-[#222222] truncate">
                      {r.customer_name}
                    </p>
                    <p className="text-[12px] text-[#888888] truncate">
                      {r.service?.name ?? "—"}
                      {r.staff && <span className="ml-2">· {r.staff.name}</span>}
                    </p>
                  </div>

                  {/* ステータスバッジ */}
                  <span
                    className={`text-[12px] font-bold px-3 py-1.5 rounded-full border flex-shrink-0 ${statusColor}`}
                  >
                    {statusLabel}
                  </span>

                  <ChevronRight className="w-4 h-4 text-[#C8C0B8] group-hover:text-[#D4AF37] transition-colors flex-shrink-0" />
                </Link>
              )
            })}
          </div>
        </Card>
      )}
    </div>
  )
}
