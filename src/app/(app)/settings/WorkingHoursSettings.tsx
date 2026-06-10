"use client"

import { useState, useEffect } from "react"
import { createSupabaseClient } from "@/lib/supabase/client"
import { Card } from "@/components/ui/Card"
import { timeToMinutes, minutesToTime } from "@/lib/availability"

const DOW_JA = ["日曜日","月曜日","火曜日","水曜日","木曜日","金曜日","土曜日"]

type WH = {
  id?: string
  day_of_week: number
  start_time: string
  end_time: string
  is_open: boolean
  slot_minutes: number
}

const DEFAULT_WH: WH[] = Array.from({ length: 7 }, (_, i) => ({
  day_of_week: i,
  start_time:  "09:00",
  end_time:    "18:00",
  is_open:     i !== 0,  // 日曜はデフォルト休み
  slot_minutes: 30,
}))

export default function WorkingHoursSettings({ salonId }: { salonId: string }) {
  const [hours, setHours] = useState<WH[]>(DEFAULT_WH)
  const [slotMinutes, setSlotMinutes] = useState(30)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createSupabaseClient()
    supabase.from("salon_working_hours").select("*").eq("salon_id", salonId).order("day_of_week")
      .then(({ data }) => {
        if (data && data.length > 0) {
          // DBのデータでマージ
          const merged = DEFAULT_WH.map(def => {
            const found = data.find(d => d.day_of_week === def.day_of_week)
            if (!found) return def
            return {
              id: found.id,
              day_of_week: found.day_of_week,
              start_time: found.start_time?.slice(0,5) ?? def.start_time,
              end_time:   found.end_time?.slice(0,5) ?? def.end_time,
              is_open:    found.is_open,
              slot_minutes: found.slot_minutes,
            }
          })
          setHours(merged)
          setSlotMinutes(data[0].slot_minutes ?? 30)
        }
        setLoading(false)
      })
  }, [salonId])

  function updateHour<K extends keyof WH>(dow: number, key: K, value: WH[K]) {
    setHours(h => h.map(w => w.day_of_week === dow ? { ...w, [key]: value } : w))
  }

  async function handleSave() {
    setSaving(true); setSaved(false)
    const supabase = createSupabaseClient()

    const upsertData = hours.map(w => ({
      salon_id:     salonId,
      day_of_week:  w.day_of_week,
      start_time:   w.is_open ? w.start_time : null,
      end_time:     w.is_open ? w.end_time   : null,
      is_open:      w.is_open,
      slot_minutes: slotMinutes,
      ...(w.id ? { id: w.id } : {}),
    }))

    await supabase.from("salon_working_hours").upsert(upsertData, { onConflict: "salon_id,day_of_week" })
    setSaving(false); setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  if (loading) return <div className="text-[14px] text-[#888888] py-4">読み込み中...</div>

  return (
    <Card>
      <div className="mb-6">
        <span className="gold-bar" />
        <h3 className="text-[20px] font-semibold text-[#222222]">営業時間 / 空き枠設定</h3>
        <p className="text-[14px] text-[#888888] mt-1">予約カレンダーの空き枠計算に使用します</p>
      </div>

      {/* 予約枠単位 */}
      <div className="mb-6 pb-6 border-b border-[#E8E4DE]">
        <p className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555] mb-3">予約枠の単位</p>
        <div className="flex gap-3">
          {[30, 60].map(m => (
            <button key={m} type="button"
              onClick={() => setSlotMinutes(m)}
              className={`px-5 py-2.5 rounded-xl text-[14px] font-semibold border transition-all min-h-[44px] ${
                slotMinutes === m
                  ? "bg-[#FAF5DF] border-[rgba(212,175,55,0.50)] text-[#B89A20]"
                  : "border-[#E8E4DE] text-[#555555] hover:border-[#D4AF37] hover:text-[#B89A20]"
              }`}>
              {m}分
            </button>
          ))}
        </div>
      </div>

      {/* 曜日別設定 */}
      <div className="space-y-3 mb-6">
        <p className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555]">曜日別の営業時間</p>
        {hours.map(w => (
          <div key={w.day_of_week}
            className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
              w.is_open ? "border-[rgba(212,175,55,0.22)] bg-white" : "border-[#E8E4DE] bg-[#FAFAF8] opacity-60"
            }`}>
            {/* 曜日名 */}
            <span className={`text-[14px] font-semibold min-w-[60px] ${
              w.day_of_week === 0 ? "text-rose-500" : w.day_of_week === 6 ? "text-sky-500" : "text-[#222222]"
            }`}>
              {DOW_JA[w.day_of_week].slice(0, 3)}
            </span>

            {/* 営業 on/off */}
            <button type="button"
              onClick={() => updateHour(w.day_of_week, "is_open", !w.is_open)}
              className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold border transition-all min-h-[36px] ${
                w.is_open
                  ? "bg-[#FAF5DF] border-[rgba(212,175,55,0.40)] text-[#B89A20]"
                  : "bg-white border-[#E8E4DE] text-[#C8C0B8]"
              }`}>
              {w.is_open ? "営業" : "定休日"}
            </button>

            {/* 時間 */}
            {w.is_open && (
              <div className="flex items-center gap-2 flex-1">
                <input type="time" className="salon-input text-[14px] flex-1 min-w-0 py-2"
                  value={w.start_time}
                  onChange={e => updateHour(w.day_of_week, "start_time", e.target.value)} />
                <span className="text-[14px] text-[#888888] flex-shrink-0">〜</span>
                <input type="time" className="salon-input text-[14px] flex-1 min-w-0 py-2"
                  value={w.end_time}
                  onChange={e => updateHour(w.day_of_week, "end_time", e.target.value)} />
                {w.start_time && w.end_time && (
                  <span className="text-[12px] text-[#888888] flex-shrink-0 min-w-[48px]">
                    {Math.round((timeToMinutes(w.end_time) - timeToMinutes(w.start_time)) / slotMinutes)}枠
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* 保存ボタン */}
      <button onClick={handleSave} disabled={saving} className="btn-primary">
        {saving ? "保存中..." : saved ? "✓ 保存しました" : "営業時間を保存する"}
      </button>
    </Card>
  )
}
