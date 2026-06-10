export type ReservationStatus = "reserved" | "visited" | "cancelled" | "no_show"

export type Reservation = {
  id: string
  salon_id: string
  customer_id: string | null
  service_id: string
  staff_id: string | null
  customer_name: string
  customer_phone: string
  customer_email: string
  start_at: string   // ISO string
  end_at: string
  status: ReservationStatus
  cancel_token: string
  change_token: string
  note: string | null
  cancelled_at: string | null
  cancel_reason: string | null
  created_at: string
  updated_at: string
  service?: { id: string; name: string; duration_minutes: number; price: number } | null
  customer?: { id: string; name: string } | null
  staff?: { id: string; name: string } | null
}

export type Service = {
  id: string
  salon_id: string
  name: string
  description: string | null
  duration_minutes: number
  price: number
  is_active: boolean
  sort_order: number
  created_at: string
}

export type BookingSettings = {
  id: string
  salon_id: string
  booking_slug: string
  is_public_booking_enabled: boolean
  open_time: string
  close_time: string
  slot_minutes: number
  closed_days: number[]
  booking_deadline_hours: number
  max_booking_days_ahead: number
}

export const STATUS_LABELS: Record<ReservationStatus, string> = {
  reserved: "予約済み",
  visited: "来店済み",
  cancelled: "キャンセル",
  no_show: "無断キャンセル",
}

export const STATUS_COLORS: Record<ReservationStatus, string> = {
  reserved: "bg-[#FAF5DF] text-[#B89A20] border-[rgba(212,175,55,0.40)]",
  visited: "bg-emerald-50 text-emerald-700 border-emerald-100",
  cancelled: "bg-[#F0EDE8] text-[#888888] border-[#E8E4DE]",
  no_show: "bg-rose-50 text-rose-600 border-rose-100",
}

export const STATUS_DOT: Record<ReservationStatus, string> = {
  reserved: "bg-[#D4AF37]",
  visited: "bg-emerald-500",
  cancelled: "bg-[#C8C0B8]",
  no_show: "bg-rose-500",
}

/** JST時刻からYYYY-MM-DDを取得 */
export function toDateStr(isoStr: string): string {
  const d = new Date(isoStr)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

/** JST時刻からHH:MMを取得 */
export function toTimeStr(isoStr: string): string {
  const d = new Date(isoStr)
  const h = String(d.getHours()).padStart(2, "0")
  const min = String(d.getMinutes()).padStart(2, "0")
  return `${h}:${min}`
}

/** 日付文字列(YYYY-MM-DD)と時刻(HH:MM)からISO文字列を生成 */
export function toISOString(dateStr: string, timeStr: string): string {
  return new Date(`${dateStr}T${timeStr}:00`).toISOString()
}

/** 利用可能スロットを計算 */
export function calcAvailableSlots(params: {
  dateStr: string
  openTime: string      // "10:00"
  closeTime: string     // "20:00"
  slotMinutes: number
  durationMinutes: number
  existingReservations: Array<{ start_at: string; end_at: string; status: string }>
  deadlineHours: number
}): Array<{ startTime: string; endTime: string; available: boolean }> {
  const { dateStr, openTime, closeTime, slotMinutes, durationMinutes, existingReservations, deadlineHours } = params

  const [oh, om] = openTime.split(":").map(Number)
  const [ch, cm] = closeTime.split(":").map(Number)
  const openMins = oh * 60 + om
  const closeMins = ch * 60 + cm

  const now = new Date()
  const deadlineMs = deadlineHours * 60 * 60 * 1000

  const slots: Array<{ startTime: string; endTime: string; available: boolean }> = []
  let cur = openMins

  while (cur + durationMinutes <= closeMins) {
    const startH = Math.floor(cur / 60)
    const startM = cur % 60
    const endMins = cur + durationMinutes
    const endH = Math.floor(endMins / 60)
    const endM = endMins % 60

    const startTime = `${String(startH).padStart(2, "0")}:${String(startM).padStart(2, "0")}`
    const endTime = `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`

    // 締切チェック
    const slotDateTime = new Date(`${dateStr}T${startTime}:00`)
    const isPastDeadline = slotDateTime.getTime() - now.getTime() < deadlineMs

    // 重複チェック
    const isOverlapping = existingReservations.some(r => {
      if (r.status === "cancelled" || r.status === "no_show") return false
      const rStart = new Date(r.start_at).getTime()
      const rEnd = new Date(r.end_at).getTime()
      const sStart = new Date(`${dateStr}T${startTime}:00`).getTime()
      const sEnd = new Date(`${dateStr}T${endTime}:00`).getTime()
      return sStart < rEnd && sEnd > rStart
    })

    slots.push({
      startTime,
      endTime,
      available: !isPastDeadline && !isOverlapping,
    })

    cur += slotMinutes
  }

  return slots
}
