import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import { PageHeader } from "@/components/ui/Card"
import CalendarView from "./CalendarView"
import type { Appointment } from "@/lib/availability"
import { toDateStr, toTimeStr, Reservation } from "@/lib/reservations"

type Props = { searchParams: Promise<{ y?: string; m?: string }> }

function reservationToAppointment(r: Reservation): Appointment {
  const durationMinutes = r.service
    ? r.service.duration_minutes
    : Math.round((new Date(r.end_at).getTime() - new Date(r.start_at).getTime()) / 60000)

  return {
    id: r.id,
    customer_id: r.customer_id,
    staff_id: r.staff_id,
    appointment_date: toDateStr(r.start_at),
    start_time: toTimeStr(r.start_at),
    end_time: toTimeStr(r.end_at),
    duration_minutes: durationMinutes,
    menu: r.service?.name ?? null,
    notes: r.note,
    status: r.status as Appointment["status"],
    customer: r.customer ?? null,
    staff: r.staff ?? null,
  }
}

export default async function CalendarPage({ searchParams }: Props) {
  const sp = await searchParams
  const SALON_ID = await requireStoreId()

  const now = new Date()
  const year  = parseInt(sp.y ?? String(now.getFullYear()))
  const month = parseInt(sp.m ?? String(now.getMonth() + 1))

  // 表示月の開始〜終了
  const startDate = `${year}-${String(month).padStart(2,"0")}-01T00:00:00.000Z`
  const lastDay   = new Date(year, month, 0).getDate()
  const endDate   = `${year}-${String(month).padStart(2,"0")}-${lastDay}T23:59:59.999Z`

  const supabase = await createSupabaseServer()
  const [resRes, whRes] = await Promise.all([
    supabase
      .from("reservations")
      .select("*, service:services(id,name,duration_minutes,price), customer:customers(id,name), staff:staff(id,name)")
      .eq("salon_id", SALON_ID)
      .gte("start_at", startDate)
      .lte("start_at", endDate)
      .order("start_at"),
    supabase
      .from("salon_working_hours")
      .select("*")
      .eq("salon_id", SALON_ID)
      .order("day_of_week"),
  ])

  const appointments: Appointment[] = (resRes.data ?? []).map(r => reservationToAppointment(r as Reservation))

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="予約カレンダー" sub="予約管理・空き枠確認" />
      <CalendarView
        year={year}
        month={month}
        appointments={appointments}
        workingHours={whRes.data ?? []}
        salonId={SALON_ID}
      />
    </div>
  )
}
