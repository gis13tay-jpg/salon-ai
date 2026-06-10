import { createSupabaseServer } from "@/lib/supabase/server"
import Link from "next/link"
import {
  normalizeTime, getTimeSlotsForDay, STATUS_LABELS,
  STATUS_COLORS, STATUS_DOT, Appointment, WorkingHour, todayStr,
} from "@/lib/availability"
import { Plus, CalendarDays, Clock } from "lucide-react"

const DOW_JA = ["日","月","火","水","木","金","土"]

export default async function TodayAppointments({ salonId }: { salonId: string }) {
  const supabase = await createSupabaseServer()
  const dateStr  = todayStr()
  const today    = new Date()
  const dow      = today.getDay()

  const [apptRes, whRes] = await Promise.all([
    supabase
      .from("appointments")
      .select("*, customer:customers(id,name), staff:staff(id,name)")
      .eq("salon_id", salonId)
      .eq("appointment_date", dateStr)
      .order("start_time"),
    supabase
      .from("salon_working_hours")
      .select("*")
      .eq("salon_id", salonId)
      .eq("day_of_week", dow)
      .single(),
  ])

  const appointments: Appointment[] = apptRes.data ?? []
  const wh: WorkingHour | null = whRes.data ?? null
  const slots = getTimeSlotsForDay(today, wh, appointments)
  const availableSlots = slots.filter(s => s.isAvailable)

  const monthLabel = `${today.getMonth() + 1}月${today.getDate()}日（${DOW_JA[dow]}）`

  return (
    <section>
      {/* セクションヘッダー */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <p className="section-label mb-1">TODAY</p>
          <div className="flex items-center gap-3">
            <h2 className="font-mincho text-[22px] text-[#222222] tracking-wide">今日のお客様</h2>
            <span className="text-[13px] text-[#888888]">{monthLabel}</span>
          </div>
        </div>
        <Link href={`/calendar/new?date=${dateStr}`}
          className="flex items-center gap-1.5 text-[14px] text-[#B89A20] border border-[rgba(212,175,55,0.40)] px-3 py-2 rounded-xl hover:bg-[#FAF5DF] transition-all min-h-[40px]">
          <Plus className="w-4 h-4" />
          予約追加
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
        {/* 左: 予約一覧 */}
        <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl overflow-hidden shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
          {appointments.length === 0 ? (
            <div className="py-10 text-center text-[#C8C0B8]">
              <CalendarDays className="w-8 h-8 mx-auto mb-3 opacity-40" />
              <p className="text-[14px]">本日の予約はありません</p>
              <Link href={`/calendar/new?date=${dateStr}`}
                className="text-[13px] text-[#B89A20] mt-2 block hover:opacity-70">
                + 予約を追加する
              </Link>
            </div>
          ) : (
            <div>
              <div className="px-5 py-3.5 border-b border-[#E8E4DE] flex items-center justify-between">
                <p className="text-[13px] font-semibold text-[#555555]">
                  本日の予約 <span className="text-[#D4AF37]">{appointments.length}</span>件
                </p>
                <Link href={`/calendar?y=${today.getFullYear()}&m=${today.getMonth()+1}`}
                  className="text-[12px] text-[#B89A20] hover:opacity-70">
                  カレンダーで見る →
                </Link>
              </div>
              <div className="divide-y divide-[#F0EDE8]">
                {appointments.map(a => (
                  <Link key={a.id} href={`/calendar/${a.id}`}
                    className="flex items-center gap-3 px-5 py-3.5 hover:bg-[#FAFAF8] transition-colors group">
                    {/* 時刻 */}
                    <div className="text-center min-w-[48px]">
                      <p className="text-[15px] font-bold text-[#222222] leading-none">
                        {normalizeTime(a.start_time)}
                      </p>
                      <p className="text-[11px] text-[#C8C0B8] mt-0.5">
                        {normalizeTime(a.end_time)}
                      </p>
                    </div>
                    {/* ステータスドット */}
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${STATUS_DOT[a.status]}`} />
                    {/* 顧客名・メニュー */}
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] font-semibold text-[#222222] truncate">
                        {a.customer?.name ?? "未登録"} 様
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {a.menu && <span className="text-[12px] text-[#888888] truncate">{a.menu}</span>}
                        {a.staff?.name && (
                          <span className="text-[12px] text-[#C8C0B8]">{a.staff.name}</span>
                        )}
                      </div>
                    </div>
                    {/* ステータス */}
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border flex-shrink-0 ${STATUS_COLORS[a.status]}`}>
                      {STATUS_LABELS[a.status]}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 右: 空き枠サマリー */}
        <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl overflow-hidden shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
          <div className="px-5 py-3.5 border-b border-[#E8E4DE] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#D4AF37]" />
            <p className="text-[13px] font-semibold text-[#555555]">
              本日の空き枠 <span className="text-[#6050A0]">{availableSlots.length}</span>枠
            </p>
          </div>

          {slots.length === 0 ? (
            <div className="py-8 text-center text-[#C8C0B8]">
              {wh?.is_open === false
                ? <p className="text-[14px]">本日は定休日です</p>
                : <div>
                    <p className="text-[14px]">営業時間が未設定です</p>
                    <Link href="/settings" className="text-[13px] text-[#B89A20] mt-1 block hover:opacity-70">
                      設定する →
                    </Link>
                  </div>
              }
            </div>
          ) : (
            <div className="p-4 grid grid-cols-3 gap-2">
              {slots.map(slot => {
                const isPast = normalizeTime(slot.startTime) < `${String(today.getHours()).padStart(2,"0")}:${String(today.getMinutes()).padStart(2,"0")}`
                return (
                  <div key={slot.startTime}
                    className={`px-2 py-2.5 rounded-xl text-center text-[12px] font-medium border ${
                      isPast
                        ? "opacity-40 bg-[#F0EDE8] border-transparent text-[#C8C0B8]"
                        : slot.isAvailable
                          ? "bg-[#F3F0FB] text-[#6050A0] border-[#D0C8EC] hover:bg-[#EAE4F7] cursor-pointer transition-colors"
                          : "bg-[#F0EDE8] text-[#C8C0B8] border-transparent"
                    }`}>
                    {slot.startTime}
                    {slot.isAvailable && !isPast && (
                      <span className="block text-[10px] text-[#9090C0] mt-0.5">空き</span>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
