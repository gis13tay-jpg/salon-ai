"use client"

import { useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  buildCalendarGrid, Appointment, WorkingHour,
  getTimeSlotsForDay, STATUS_LABELS, STATUS_COLORS, STATUS_DOT,
  normalizeTime, AppointmentStatus,
} from "@/lib/availability"
import { ChevronLeft, ChevronRight, Plus, Clock, User } from "lucide-react"

const DOW_JA = ["日", "月", "火", "水", "木", "金", "土"]
const MONTH_JA = ["1月","2月","3月","4月","5月","6月","7月","8月","9月","10月","11月","12月"]

type Props = {
  year: number
  month: number
  appointments: Appointment[]
  workingHours: WorkingHour[]
  salonId: string
}

export default function CalendarView({ year, month, appointments, workingHours, salonId }: Props) {
  const router = useRouter()
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const cells = buildCalendarGrid(year, month)

  // 日付ごとの予約数Map
  const countByDate = new Map<string, number>()
  for (const a of appointments) {
    if (a.status === "cancelled" || a.status === "no_show") continue
    countByDate.set(a.appointment_date, (countByDate.get(a.appointment_date) ?? 0) + 1)
  }

  // 月移動
  const goMonth = useCallback((delta: number) => {
    let y = year, m = month + delta
    if (m < 1)  { y--; m = 12 }
    if (m > 12) { y++; m = 1  }
    router.push(`/calendar?y=${y}&m=${m}`)
    setSelectedDate(null)
  }, [year, month, router])

  // 選択日の予約
  const dayAppointments = selectedDate
    ? appointments
        .filter(a => a.appointment_date === selectedDate)
        .sort((a, b) => normalizeTime(a.start_time).localeCompare(normalizeTime(b.start_time)))
    : []

  // 選択日の空き枠
  const selectedDow = selectedDate ? new Date(selectedDate + "T00:00:00").getDay() : -1
  const selectedWh  = selectedDate
    ? (workingHours.find(w => w.day_of_week === selectedDow) ?? null)
    : null
  const slots = selectedDate
    ? getTimeSlotsForDay(new Date(selectedDate + "T00:00:00"), selectedWh, dayAppointments)
    : []

  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`

  return (
    <div className="space-y-6">
      {/* ── カレンダーヘッダー ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => goMonth(-1)}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-[#E8E4DE] hover:border-[#D4AF37] transition-colors">
            <ChevronLeft className="w-4 h-4 text-[#555555]" />
          </button>
          <h2 className="font-mincho text-[22px] text-[#222222] tracking-wide min-w-[140px] text-center">
            {year}年 {MONTH_JA[month - 1]}
          </h2>
          <button onClick={() => goMonth(1)}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-[#E8E4DE] hover:border-[#D4AF37] transition-colors">
            <ChevronRight className="w-4 h-4 text-[#555555]" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => {
            const n = new Date()
            router.push(`/calendar?y=${n.getFullYear()}&m=${n.getMonth()+1}`)
          }} className="text-[13px] text-[#888888] border border-[#E8E4DE] px-3 py-1.5 rounded-xl hover:border-[#D4AF37] hover:text-[#B89A20] transition-all">
            今月
          </button>
          <Link href="/calendar/new"
            className="flex items-center gap-1.5 bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white px-4 py-2 rounded-xl text-[14px] font-semibold shadow-[0_2px_8px_rgba(212,175,55,0.30)] hover:-translate-y-0.5 transition-all">
            <Plus className="w-4 h-4" />
            予約追加
          </Link>
        </div>
      </div>

      {/* ── カレンダーグリッド ── */}
      <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl overflow-hidden shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
        {/* 曜日ヘッダー */}
        <div className="grid grid-cols-7 border-b border-[#E8E4DE]">
          {DOW_JA.map((d, i) => (
            <div key={d} className={`py-3 text-center text-[13px] font-semibold tracking-wide ${
              i === 0 ? "text-rose-400" : i === 6 ? "text-sky-500" : "text-[#888888]"
            }`}>
              {d}
            </div>
          ))}
        </div>

        {/* 日付グリッド */}
        <div className="grid grid-cols-7">
          {cells.map((cell, idx) => {
            const count = countByDate.get(cell.dateStr) ?? 0
            const isSelected = selectedDate === cell.dateStr
            const dow = cell.date.getDay()
            const isPast = cell.date < new Date(todayStr + "T00:00:00")

            return (
              <button
                key={cell.dateStr}
                onClick={() => setSelectedDate(isSelected ? null : cell.dateStr)}
                className={`
                  relative min-h-[64px] p-2 flex flex-col items-center
                  border-b border-r border-[#F0EDE8] last:border-r-0
                  transition-all duration-150
                  ${isSelected ? "bg-[#FAF5DF]" : "hover:bg-[#FAFAF8]"}
                  ${idx % 7 === 6 ? "border-r-0" : ""}
                `}
              >
                {/* 日付数字 */}
                <span className={`
                  w-8 h-8 flex items-center justify-center rounded-full text-[14px] font-medium
                  ${cell.isToday
                    ? "bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white font-bold shadow-sm"
                    : cell.isCurrentMonth
                      ? dow === 0 ? "text-rose-400" : dow === 6 ? "text-sky-500" : "text-[#222222]"
                      : "text-[#C8C0B8]"
                  }
                  ${isPast && !cell.isToday && cell.isCurrentMonth ? "opacity-50" : ""}
                `}>
                  {cell.date.getDate()}
                </span>

                {/* 予約件数バッジ */}
                {count > 0 && (
                  <span className="mt-0.5 text-[11px] font-bold text-[#B89A20] bg-[#FAF5DF] px-1.5 py-0.5 rounded-full leading-none">
                    {count}件
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* ── 選択日のパネル ── */}
      {selectedDate && (
        <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl overflow-hidden shadow-[0_2px_20px_rgba(0,0,0,0.05)] animate-fade-up">
          {/* パネルヘッダー */}
          <div className="px-6 py-4 border-b border-[#E8E4DE] flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#D4AF37] mb-0.5">
                {selectedDate.replace(/-/g, "/")}（{DOW_JA[selectedDow]}）
              </p>
              <p className="text-[18px] font-semibold text-[#222222]">
                {dayAppointments.length > 0
                  ? `予約 ${dayAppointments.length}件`
                  : selectedWh?.is_open === false ? "定休日" : "予約なし"}
              </p>
            </div>
            <Link href={`/calendar/new?date=${selectedDate}`}
              className="flex items-center gap-1.5 text-[13px] text-[#B89A20] border border-[rgba(212,175,55,0.35)] px-3 py-2 rounded-xl hover:bg-[#FAF5DF] transition-all">
              <Plus className="w-3.5 h-3.5" />
              予約追加
            </Link>
          </div>

          <div className="divide-y divide-[#F0EDE8]">
            {/* 予約一覧 */}
            {dayAppointments.length > 0 && (
              <div className="px-6 py-4">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#888888] mb-3">予約一覧</p>
                <div className="space-y-2">
                  {dayAppointments.map(a => (
                    <Link key={a.id} href={`/calendar/${a.id}`}
                      className="flex items-center gap-3 p-3 rounded-xl hover:bg-[#FAFAF8] transition-colors group">
                      <div className="text-center min-w-[52px]">
                        <p className="text-[15px] font-bold text-[#222222]">{normalizeTime(a.start_time)}</p>
                        <p className="text-[11px] text-[#C8C0B8]">{normalizeTime(a.end_time)}</p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] font-semibold text-[#222222] truncate">
                          {a.customer?.name ?? "未登録"}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {a.menu && <span className="text-[12px] text-[#888888] truncate">{a.menu}</span>}
                          {a.staff?.name && (
                            <span className="text-[12px] text-[#C8C0B8]">/ {a.staff.name}</span>
                          )}
                        </div>
                      </div>
                      <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${STATUS_COLORS[a.status]}`}>
                        {STATUS_LABELS[a.status]}
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#C8C0B8] group-hover:text-[#D4AF37] transition-colors flex-shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* 空き枠 */}
            {slots.length > 0 && (
              <div className="px-6 py-4">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#888888] mb-3">
                  空き枠 — {slots.filter(s => s.isAvailable).length}枠
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {slots.map(slot => (
                    <div key={slot.startTime}
                      className={`px-3 py-2 rounded-xl text-center text-[13px] font-medium border ${
                        slot.isAvailable
                          ? "bg-[#F3F0FB] text-[#6050A0] border-[#D0C8EC] cursor-pointer hover:bg-[#EAE4F7] transition-colors"
                          : "bg-[#F0EDE8] text-[#C8C0B8] border-[#E8E4DE]"
                      }`}>
                      {slot.startTime}
                      {slot.isAvailable && (
                        <span className="block text-[10px] text-[#9090C0] mt-0.5">空き</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 営業時間外 */}
            {selectedWh && !selectedWh.is_open && (
              <div className="px-6 py-8 text-center text-[#C8C0B8]">
                <p className="text-[15px]">定休日です</p>
              </div>
            )}
            {!selectedWh && (
              <div className="px-6 py-6 text-center text-[#C8C0B8]">
                <p className="text-[14px]">営業時間が設定されていません</p>
                <Link href="/settings" className="text-[13px] text-[#B89A20] mt-2 block hover:opacity-70">
                  → 設定から営業時間を追加
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

