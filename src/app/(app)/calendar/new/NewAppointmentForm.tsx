"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { createSupabaseClient } from "@/lib/supabase/client"
import { timeToMinutes, minutesToTime, normalizeTime } from "@/lib/availability"

const MENU_PRESETS = [
  "フェイシャル", "脱毛", "まつ毛パーマ", "まつ毛エクステ",
  "オイルマッサージ", "ボディケア", "ヘッドスパ", "ネイル",
]

const DURATION_OPTIONS = [
  { label: "30分", value: 30 },
  { label: "60分", value: 60 },
  { label: "90分", value: 90 },
  { label: "120分", value: 120 },
  { label: "150分", value: 150 },
  { label: "180分", value: 180 },
]

type Customer = { id: string; name: string }
type Staff    = { id: string; name: string }
type WH       = { day_of_week: number; start_time: string | null; end_time: string | null; is_open: boolean; slot_minutes: number }

export default function NewAppointmentForm({ salonId }: { salonId: string }) {
  const router = useRouter()
  const sp = useSearchParams()

  const [customers, setCustomers] = useState<Customer[]>([])
  const [staffList, setStaffList] = useState<Staff[]>([])
  const [workingHours, setWorkingHours] = useState<WH[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const [form, setForm] = useState({
    appointment_date: sp.get("date") ?? new Date().toISOString().slice(0, 10),
    start_time: "10:00",
    duration_minutes: 60,
    customer_id: "",
    staff_id: "",
    menu: "",
    notes: "",
    status: "reserved" as const,
  })
  const [menuInput, setMenuInput] = useState("")

  const set = <K extends keyof typeof form>(k: K, v: typeof form[K]) =>
    setForm(f => ({ ...f, [k]: v }))

  // データ取得
  useEffect(() => {
    const supabase = createSupabaseClient()
    Promise.all([
      supabase.from("customers").select("id,name").eq("salon_id", salonId).order("name"),
      supabase.from("staff").select("id,name").eq("salon_id", salonId).order("name"),
      supabase.from("salon_working_hours").select("*").eq("salon_id", salonId),
    ]).then(([c, s, wh]) => {
      setCustomers(c.data ?? [])
      setStaffList(s.data ?? [])
      setWorkingHours(wh.data ?? [])
    })
  }, [salonId])

  // end_time を計算
  const endTime = (() => {
    const start = timeToMinutes(form.start_time)
    return minutesToTime(start + form.duration_minutes)
  })()

  // 選択日の営業時間
  const dow = new Date(form.appointment_date + "T00:00:00").getDay()
  const wh  = workingHours.find(w => w.day_of_week === dow)
  const slotMins = wh?.slot_minutes ?? 30

  // 時間スロット生成
  const timeOptions: string[] = []
  if (wh?.is_open && wh.start_time && wh.end_time) {
    let cur = timeToMinutes(normalizeTime(wh.start_time))
    const end = timeToMinutes(normalizeTime(wh.end_time))
    while (cur < end) {
      timeOptions.push(minutesToTime(cur))
      cur += slotMins
    }
  } else {
    // 営業時間未設定でも入力できるよう30分刻みで0-24時
    for (let m = 0; m < 24 * 60; m += 30) {
      timeOptions.push(minutesToTime(m))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError("")
    const supabase = createSupabaseClient()
    const { error: err } = await supabase.from("appointments").insert({
      salon_id:         salonId,
      customer_id:      form.customer_id || null,
      staff_id:         form.staff_id || null,
      appointment_date: form.appointment_date,
      start_time:       form.start_time,
      end_time:         endTime,
      duration_minutes: form.duration_minutes,
      menu:             form.menu || null,
      notes:            form.notes || null,
      status:           form.status,
    })
    if (err) { setError(err.message); setLoading(false); return }
    router.push(`/calendar?y=${form.appointment_date.slice(0,4)}&m=${parseInt(form.appointment_date.slice(5,7))}`)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-rose-50 border border-rose-100 rounded-xl px-5 py-4 text-[15px] text-rose-600">
          {error}
        </div>
      )}

      {/* 予約日 */}
      <div className="space-y-2">
        <label className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555]">予約日</label>
        <input type="date" className="salon-input" value={form.appointment_date}
          onChange={e => set("appointment_date", e.target.value)} required />
        {wh && !wh.is_open && (
          <p className="text-[13px] text-rose-500">この曜日は定休日として設定されています</p>
        )}
      </div>

      {/* 開始時刻 ＋ 所要時間 */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555]">開始時刻</label>
          <select className="salon-input" value={form.start_time}
            onChange={e => set("start_time", e.target.value)} required>
            {timeOptions.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555]">所要時間</label>
          <select className="salon-input" value={form.duration_minutes}
            onChange={e => set("duration_minutes", Number(e.target.value))}>
            {DURATION_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>
      <p className="text-[13px] text-[#888888] -mt-4">
        終了時刻: <strong className="text-[#222222]">{endTime}</strong>
      </p>

      {/* お客様 */}
      <div className="space-y-2">
        <label className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555]">お客様</label>
        <select className="salon-input" value={form.customer_id}
          onChange={e => set("customer_id", e.target.value)}>
          <option value="">未登録（後で設定）</option>
          {customers.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <p className="text-[12px] text-[#888888]">顧客登録なしでも予約できます</p>
      </div>

      {/* スタッフ */}
      <div className="space-y-2">
        <label className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555]">担当スタッフ</label>
        <select className="salon-input" value={form.staff_id}
          onChange={e => set("staff_id", e.target.value)}>
          <option value="">未定</option>
          {staffList.map(s => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      {/* メニュー */}
      <div className="space-y-2">
        <label className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555]">メニュー</label>
        <input
          className="salon-input"
          type="text"
          placeholder="例：フェイシャル"
          value={form.menu}
          onChange={e => set("menu", e.target.value)}
          list="menu-presets"
        />
        <datalist id="menu-presets">
          {MENU_PRESETS.map(m => <option key={m} value={m} />)}
        </datalist>
        {/* プリセットタグ */}
        <div className="flex flex-wrap gap-2 mt-2">
          {MENU_PRESETS.map(m => (
            <button key={m} type="button"
              onClick={() => set("menu", m)}
              className={`text-[12px] px-2.5 py-1 rounded-full border transition-all ${
                form.menu === m
                  ? "bg-[#FAF5DF] border-[rgba(212,175,55,0.50)] text-[#B89A20] font-semibold"
                  : "border-[#E8E4DE] text-[#888888] hover:border-[#D4AF37] hover:text-[#B89A20]"
              }`}>
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* 備考 */}
      <div className="space-y-2">
        <label className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555]">備考</label>
        <textarea className="salon-input" rows={3} placeholder="アレルギー・特記事項など"
          value={form.notes} onChange={e => set("notes", e.target.value)} />
      </div>

      {/* ステータス */}
      <div className="space-y-2">
        <label className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555]">ステータス</label>
        <select className="salon-input" value={form.status}
          onChange={e => set("status", e.target.value as typeof form.status)}>
          <option value="reserved">予約済み</option>
          <option value="visited">来店済み</option>
          <option value="cancelled">キャンセル</option>
          <option value="no_show">無断キャンセル</option>
        </select>
      </div>

      {/* 送信ボタン */}
      <div className="pt-2 flex gap-3">
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? "登録中..." : "予約を登録する"}
        </button>
        <button type="button" onClick={() => router.back()}
          className="btn-secondary">
          キャンセル
        </button>
      </div>
    </form>
  )
}
