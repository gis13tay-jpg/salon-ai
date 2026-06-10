/**
 * 空き枠計算ユーティリティ
 * DB は触らず、渡されたデータから TypeScript で計算する
 */

export type AppointmentStatus = "reserved" | "visited" | "cancelled" | "no_show"

export type Appointment = {
  id: string
  customer_id: string | null
  staff_id: string | null
  appointment_date: string   // YYYY-MM-DD
  start_time: string         // HH:MM  (PostgreSQL TIME → string)
  end_time: string           // HH:MM
  duration_minutes: number
  menu: string | null
  notes: string | null
  status: AppointmentStatus
  customer?: { id: string; name: string } | null
  staff?: { id: string; name: string } | null
}

export type WorkingHour = {
  day_of_week: number     // 0=Sun 〜 6=Sat
  start_time: string | null
  end_time: string | null
  is_open: boolean
  slot_minutes: number
}

export type TimeSlot = {
  startTime: string   // "09:00"
  endTime: string     // "09:30"
  isAvailable: boolean
  appointments: Appointment[]  // このスロットと重なる予約
}

/* ──────────────────────────────────────────
   ユーティリティ
────────────────────────────────────────── */

/** "HH:MM" → 分 */
export function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number)
  return h * 60 + m
}

/** 分 → "HH:MM" */
export function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}

/** 2つの時間帯が重なるか */
function overlaps(
  aStart: number, aEnd: number,
  bStart: number, bEnd: number,
): boolean {
  return aStart < bEnd && aEnd > bStart
}

/* ──────────────────────────────────────────
   メイン関数
────────────────────────────────────────── */

/**
 * 指定日の全スロットを返す
 * @param date          対象日（Date）
 * @param workingHour   その曜日の営業時間設定（なければ休日扱い）
 * @param appointments  その日の予約（フィルタ済みで渡す）
 * @param staffId       指定した場合、そのスタッフの予約のみで空き判定
 */
export function getTimeSlotsForDay(
  date: Date,
  workingHour: WorkingHour | null,
  appointments: Appointment[],
  staffId?: string,
): TimeSlot[] {
  if (!workingHour || !workingHour.is_open || !workingHour.start_time || !workingHour.end_time) {
    return []
  }

  const slotMins = workingHour.slot_minutes ?? 30
  const startMins = timeToMinutes(workingHour.start_time)
  const endMins   = timeToMinutes(workingHour.end_time)

  // 対象スタッフの予約だけで空き判定（指定なしは全予約）
  const targetAppts = staffId
    ? appointments.filter(a => a.staff_id === staffId || a.staff_id === null)
    : appointments

  const slots: TimeSlot[] = []
  let cur = startMins
  while (cur + slotMins <= endMins) {
    const slotStart = cur
    const slotEnd   = cur + slotMins
    const overlapping = targetAppts.filter(a => {
      // cancelled / no_show は空き扱い
      if (a.status === "cancelled" || a.status === "no_show") return false
      return overlaps(
        slotStart, slotEnd,
        timeToMinutes(normalizeTime(a.start_time)),
        timeToMinutes(normalizeTime(a.end_time)),
      )
    })
    slots.push({
      startTime: minutesToTime(slotStart),
      endTime:   minutesToTime(slotEnd),
      isAvailable: overlapping.length === 0,
      appointments: overlapping,
    })
    cur += slotMins
  }
  return slots
}

/** PostgreSQLのTIME型が "09:00:00" で返ることがあるため正規化 */
export function normalizeTime(t: string): string {
  return t.slice(0, 5)  // "09:00:00" → "09:00"
}

/** YYYY-MM-DD 形式の日付文字列から曜日(0=Sun)を返す */
export function dayOfWeekFromDate(dateStr: string): number {
  return new Date(dateStr + "T00:00:00").getDay()
}

/** 月のカレンダーグリッドを生成（42セル固定: 6週分） */
export type CalendarCell = {
  date: Date
  dateStr: string   // YYYY-MM-DD
  isCurrentMonth: boolean
  isToday: boolean
}

export function buildCalendarGrid(year: number, month: number): CalendarCell[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const firstDay = new Date(year, month - 1, 1)
  const startDow = firstDay.getDay()           // 月初の曜日(0=Sun)
  const daysInMonth = new Date(year, month, 0).getDate()

  const cells: CalendarCell[] = []
  // 前月の埋め
  const prevMonth = new Date(year, month - 1, 0)  // 前月末日
  for (let i = startDow - 1; i >= 0; i--) {
    const d = new Date(prevMonth.getFullYear(), prevMonth.getMonth(), prevMonth.getDate() - i)
    cells.push(makeCell(d, false, today))
  }
  // 当月
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month - 1, day)
    cells.push(makeCell(d, true, today))
  }
  // 翌月で42セルに
  const remaining = 42 - cells.length
  for (let day = 1; day <= remaining; day++) {
    const d = new Date(year, month, day)
    cells.push(makeCell(d, false, today))
  }
  return cells
}

function makeCell(d: Date, isCurrentMonth: boolean, today: Date): CalendarCell {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return {
    date: d,
    dateStr: `${y}-${m}-${day}`,
    isCurrentMonth,
    isToday: d.getTime() === today.getTime(),
  }
}

/** 今日のYYYY-MM-DD */
export function todayStr(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

/** ステータスの日本語・カラー */
export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  reserved:  "予約済み",
  visited:   "来店済み",
  cancelled: "キャンセル",
  no_show:   "無断キャンセル",
}

export const STATUS_COLORS: Record<AppointmentStatus, string> = {
  reserved:  "bg-[#FAF5DF] text-[#B89A20] border-[rgba(212,175,55,0.40)]",
  visited:   "bg-emerald-50 text-emerald-700 border-emerald-100",
  cancelled: "bg-[#F0EDE8] text-[#888888] border-[#E8E4DE]",
  no_show:   "bg-rose-50 text-rose-600 border-rose-100",
}

export const STATUS_DOT: Record<AppointmentStatus, string> = {
  reserved:  "bg-[#D4AF37]",
  visited:   "bg-emerald-500",
  cancelled: "bg-[#C8C0B8]",
  no_show:   "bg-rose-500",
}
