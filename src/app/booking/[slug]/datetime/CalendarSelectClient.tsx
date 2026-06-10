"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

type Slot = { startTime: string; endTime: string; available: boolean }

type Props = {
  slug: string
  serviceId: string
  maxDaysAhead: number
  closedDays: number[]
}

const DOW_JA = ["日", "月", "火", "水", "木", "金", "土"]
const MONTH_JA = ["1月","2月","3月","4月","5月","6月","7月","8月","9月","10月","11月","12月"]

function buildCalendarDays(year: number, month: number) {
  const firstDay = new Date(year, month - 1, 1).getDay()
  const lastDate = new Date(year, month, 0).getDate()
  const cells: { dateStr: string; date: Date; isCurrentMonth: boolean }[] = []

  // 前月の空白
  for (let i = 0; i < firstDay; i++) {
    const d = new Date(year, month - 1, -firstDay + i + 1)
    const dateStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`
    cells.push({ dateStr, date: d, isCurrentMonth: false })
  }
  // 今月
  for (let d = 1; d <= lastDate; d++) {
    const date = new Date(year, month - 1, d)
    const dateStr = `${year}-${String(month).padStart(2,"0")}-${String(d).padStart(2,"0")}`
    cells.push({ dateStr, date, isCurrentMonth: true })
  }
  // 次月の空白（6行に揃える）
  const remaining = 42 - cells.length
  for (let i = 1; i <= remaining; i++) {
    const d = new Date(year, month, i)
    const dateStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`
    cells.push({ dateStr, date: d, isCurrentMonth: false })
  }
  return cells
}

export default function CalendarSelectClient({ slug, serviceId, maxDaysAhead, closedDays }: Props) {
  const router = useRouter()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const maxDate = new Date(today)
  maxDate.setDate(maxDate.getDate() + maxDaysAhead)

  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth() + 1)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [slots, setSlots] = useState<Slot[]>([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [slotError, setSlotError] = useState("")

  const cells = buildCalendarDays(viewYear, viewMonth)
  const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`
  const maxDateStr = `${maxDate.getFullYear()}-${String(maxDate.getMonth()+1).padStart(2,"0")}-${String(maxDate.getDate()).padStart(2,"0")}`

  function goMonth(delta: number) {
    let y = viewYear, m = viewMonth + delta
    if (m < 1)  { y--; m = 12 }
    if (m > 12) { y++; m = 1  }
    setViewYear(y)
    setViewMonth(m)
    setSelectedDate(null)
    setSlots([])
  }

  async function selectDate(dateStr: string) {
    setSelectedDate(dateStr)
    setSlots([])
    setSlotError("")
    setLoadingSlots(true)
    try {
      const res = await fetch(`/api/booking/${slug}/slots?date=${dateStr}&service_id=${serviceId}`)
      if (!res.ok) throw new Error("スロット取得に失敗しました")
      const data = await res.json()
      setSlots(data.slots ?? [])
    } catch {
      setSlotError("空き時間の取得に失敗しました。再度お試しください。")
    } finally {
      setLoadingSlots(false)
    }
  }

  function selectSlot(slot: Slot) {
    router.push(
      `/booking/${slug}/form?service_id=${serviceId}&date=${selectedDate}&start=${slot.startTime}&end=${slot.endTime}`
    )
  }

  const availableSlots = slots.filter(s => s.available)

  return (
    <div className="space-y-6">
      {/* カレンダー */}
      <div className="bg-white rounded-2xl border border-[rgba(212,175,55,0.22)] overflow-hidden shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
        {/* 月ヘッダー */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#F0EDE8]">
          <button
            onClick={() => goMonth(-1)}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-[#E8E4DE] hover:border-[#D4AF37] transition-colors"
          >
            <svg className="w-4 h-4 text-[#555555]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="font-mincho text-[18px] text-[#222222] tracking-wide">
            {viewYear}年 {MONTH_JA[viewMonth - 1]}
          </h2>
          <button
            onClick={() => goMonth(1)}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-[#E8E4DE] hover:border-[#D4AF37] transition-colors"
          >
            <svg className="w-4 h-4 text-[#555555]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* 曜日ヘッダー */}
        <div className="grid grid-cols-7 border-b border-[#F0EDE8]">
          {DOW_JA.map((d, i) => (
            <div key={d} className={`py-2.5 text-center text-[12px] font-semibold tracking-wide ${
              i === 0 ? "text-rose-400" : i === 6 ? "text-sky-500" : "text-[#888888]"
            }`}>
              {d}
            </div>
          ))}
        </div>

        {/* 日付グリッド */}
        <div className="grid grid-cols-7">
          {cells.map((cell, idx) => {
            const dow = cell.date.getDay()
            const isClosed = closedDays.includes(dow)
            const isPast = cell.dateStr < todayStr
            const isBeyond = cell.dateStr > maxDateStr
            const isDisabled = !cell.isCurrentMonth || isClosed || isPast || isBeyond
            const isSelected = selectedDate === cell.dateStr
            const isToday = cell.dateStr === todayStr

            return (
              <button
                key={`${cell.dateStr}-${idx}`}
                disabled={isDisabled}
                onClick={() => !isDisabled && selectDate(cell.dateStr)}
                className={`
                  min-h-[52px] p-1.5 flex flex-col items-center justify-center
                  border-b border-r border-[#F0EDE8]
                  transition-all duration-150
                  ${idx % 7 === 6 ? "border-r-0" : ""}
                  ${isSelected ? "bg-[#FAF5DF]" : isDisabled ? "" : "hover:bg-[#FAFAF8]"}
                  ${isDisabled ? "cursor-not-allowed" : "cursor-pointer"}
                `}
              >
                <span className={`
                  w-8 h-8 flex items-center justify-center rounded-full text-[13px] font-medium
                  ${isToday
                    ? "bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white font-bold"
                    : isSelected
                      ? "bg-[#D4AF37] text-white font-bold"
                      : !cell.isCurrentMonth || isDisabled
                        ? "text-[#D0CCC8]"
                        : dow === 0
                          ? "text-rose-400"
                          : dow === 6
                            ? "text-sky-500"
                            : "text-[#222222]"
                  }
                `}>
                  {cell.date.getDate()}
                </span>
                {isClosed && cell.isCurrentMonth && !isPast && !isBeyond && (
                  <span className="text-[9px] text-[#C8C0B8] mt-0.5">休</span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* スロット表示 */}
      {selectedDate && (
        <div className="bg-white rounded-2xl border border-[rgba(212,175,55,0.22)] overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
          <div className="px-5 py-4 border-b border-[#F0EDE8]">
            <p className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#D4AF37] mb-0.5">
              {selectedDate.replace(/-/g, "/")}（{DOW_JA[new Date(selectedDate + "T00:00:00").getDay()]}）
            </p>
            <p className="text-[16px] font-semibold text-[#222222]">空き時間を選択</p>
          </div>

          <div className="p-5">
            {loadingSlots ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-6 h-6 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
                <span className="ml-3 text-[14px] text-[#888888]">取得中...</span>
              </div>
            ) : slotError ? (
              <p className="text-[14px] text-rose-500 text-center py-4">{slotError}</p>
            ) : availableSlots.length === 0 ? (
              <p className="text-[14px] text-[#888888] text-center py-4">この日の空き枠はありません</p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {slots.map((slot) => (
                  <button
                    key={slot.startTime}
                    disabled={!slot.available}
                    onClick={() => slot.available && selectSlot(slot)}
                    className={`
                      px-3 py-3 rounded-xl text-center text-[13px] font-medium border transition-all duration-150
                      ${slot.available
                        ? "bg-[#FAF5DF] text-[#B89A20] border-[rgba(212,175,55,0.40)] hover:bg-[#D4AF37] hover:text-white hover:border-[#D4AF37] cursor-pointer"
                        : "bg-[#F5F4F2] text-[#C8C0B8] border-[#E8E4DE] cursor-not-allowed line-through"
                      }
                    `}
                  >
                    {slot.startTime}
                    {slot.available && (
                      <span className="block text-[10px] mt-0.5 opacity-70">〜{slot.endTime}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {!selectedDate && (
        <p className="text-center text-[13px] text-[#AAAAAA]">日付を選択すると空き時間が表示されます</p>
      )}
    </div>
  )
}
