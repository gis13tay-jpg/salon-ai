"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { createSupabaseClient } from "@/lib/supabase/client"
import { normalizeTime, STATUS_LABELS, STATUS_COLORS, AppointmentStatus } from "@/lib/availability"
import { User, Clock, Scissors, FileText, Calendar } from "lucide-react"

type Appointment = {
  id: string
  appointment_date: string
  start_time: string
  end_time: string
  duration_minutes: number
  menu: string | null
  notes: string | null
  status: AppointmentStatus
  customer: { id: string; name: string } | null
  staff: { id: string; name: string } | null
}

const DOW_JA = ["日", "月", "火", "水", "木", "金", "土"]
const MENU_PRESETS = [
  "フェイシャル", "脱毛", "まつ毛パーマ", "まつ毛エクステ",
  "オイルマッサージ", "ボディケア", "ヘッドスパ", "ネイル",
]

export default function AppointmentDetail({ appointment }: { appointment: Appointment }) {
  const router = useRouter()
  const [status, setStatus] = useState<AppointmentStatus>(appointment.status)
  const [editing, setEditing] = useState(false)
  const [menu, setMenu] = useState(appointment.menu ?? "")
  const [notes, setNotes] = useState(appointment.notes ?? "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const dateObj = new Date(appointment.appointment_date + "T00:00:00")
  const dow = DOW_JA[dateObj.getDay()]
  const dateLabel = `${dateObj.getFullYear()}年${dateObj.getMonth()+1}月${dateObj.getDate()}日（${dow}）`

  async function saveStatus(newStatus: AppointmentStatus) {
    setSaving(true)
    const supabase = createSupabaseClient()
    await supabase.from("appointments").update({ status: newStatus, updated_at: new Date().toISOString() }).eq("id", appointment.id)
    setStatus(newStatus)
    setSaving(false)
  }

  async function saveEdit() {
    setSaving(true); setError("")
    const supabase = createSupabaseClient()
    const { error: err } = await supabase.from("appointments").update({
      menu: menu || null, notes: notes || null, updated_at: new Date().toISOString()
    }).eq("id", appointment.id)
    if (err) { setError(err.message); setSaving(false); return }
    setEditing(false); setSaving(false); router.refresh()
  }

  async function handleDelete() {
    if (!confirm("この予約を削除してよいですか？")) return
    const supabase = createSupabaseClient()
    await supabase.from("appointments").delete().eq("id", appointment.id)
    const [y, m] = appointment.appointment_date.split("-")
    router.push(`/calendar?y=${y}&m=${parseInt(m)}`)
    router.refresh()
  }

  return (
    <div className="space-y-5">
      {/* ステータスバッジ */}
      <div className="flex items-center justify-between">
        <span className={`text-[14px] font-semibold px-4 py-2 rounded-full border ${STATUS_COLORS[status]}`}>
          {STATUS_LABELS[status]}
        </span>
        <span className="text-[13px] text-[#888888]">{dateLabel}</span>
      </div>

      {/* 基本情報 */}
      <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl overflow-hidden shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
        <InfoRow icon={<Clock className="w-4 h-4 text-[#D4AF37]" />}
          label="時間"
          value={`${normalizeTime(appointment.start_time)} 〜 ${normalizeTime(appointment.end_time)}（${appointment.duration_minutes}分）`}
        />
        <InfoRow icon={<User className="w-4 h-4 text-[#D4AF37]" />}
          label="お客様"
          value={appointment.customer
            ? <Link href={`/customers/${appointment.customer.id}`} className="text-[#B89A20] hover:opacity-70 underline underline-offset-2">{appointment.customer.name} 様</Link>
            : <span className="text-[#888888]">未登録</span>
          }
        />
        <InfoRow icon={<Scissors className="w-4 h-4 text-[#D4AF37]" />}
          label="担当"
          value={appointment.staff?.name ?? "未定"}
        />
        {!editing ? (
          <>
            <InfoRow icon={<Calendar className="w-4 h-4 text-[#D4AF37]" />}
              label="メニュー"
              value={appointment.menu ?? <span className="text-[#C8C0B8]">未設定</span>}
            />
            <InfoRow icon={<FileText className="w-4 h-4 text-[#D4AF37]" />}
              label="備考"
              value={appointment.notes ?? <span className="text-[#C8C0B8]">なし</span>}
              last
            />
          </>
        ) : (
          <div className="px-6 py-5 space-y-4 border-t border-[#F0EDE8]">
            <div>
              <label className="text-[12px] font-semibold tracking-wide uppercase text-[#555555] mb-2 block">メニュー</label>
              <input className="salon-input" value={menu} onChange={e => setMenu(e.target.value)} list="menu-edit-presets" />
              <datalist id="menu-edit-presets">{MENU_PRESETS.map(m => <option key={m} value={m}/>)}</datalist>
            </div>
            <div>
              <label className="text-[12px] font-semibold tracking-wide uppercase text-[#555555] mb-2 block">備考</label>
              <textarea className="salon-input" rows={3} value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
            {error && <p className="text-[13px] text-rose-500">{error}</p>}
            <div className="flex gap-3">
              <button onClick={saveEdit} disabled={saving} className="btn-primary" style={{ minHeight: 44, fontSize: 14 }}>
                {saving ? "保存中..." : "保存"}
              </button>
              <button onClick={() => setEditing(false)} className="btn-secondary" style={{ minHeight: 44, fontSize: 14 }}>
                キャンセル
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ステータス変更 */}
      <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-6 shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
        <p className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#888888] mb-4">ステータスを変更</p>
        <div className="grid grid-cols-2 gap-2">
          {(["reserved","visited","cancelled","no_show"] as AppointmentStatus[]).map(s => (
            <button key={s} disabled={saving || status === s}
              onClick={() => saveStatus(s)}
              className={`px-4 py-3 rounded-xl text-[14px] font-semibold border transition-all ${
                status === s
                  ? STATUS_COLORS[s] + " opacity-100"
                  : "border-[#E8E4DE] text-[#555555] hover:border-[#D4AF37] hover:text-[#B89A20] bg-white"
              }`}>
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      </div>

      {/* アクションボタン */}
      <div className="flex gap-3">
        <button onClick={() => setEditing(true)} className="btn-secondary flex-1">
          メニュー・備考を編集
        </button>
        {appointment.customer && (
          <Link href={`/customers/${appointment.customer.id}`}
            className="btn-secondary flex-1 text-center flex items-center justify-center">
            カルテを見る
          </Link>
        )}
      </div>

      {/* 削除（小さく） */}
      <div className="pt-2 text-center">
        <button onClick={handleDelete} className="text-[13px] text-[#C8C0B8] hover:text-rose-400 transition-colors">
          この予約を削除する
        </button>
      </div>
    </div>
  )
}

function InfoRow({ icon, label, value, last = false }: {
  icon: React.ReactNode; label: string; value: React.ReactNode; last?: boolean
}) {
  return (
    <div className={`flex items-start gap-4 px-6 py-4 ${last ? "" : "border-b border-[#F0EDE8]"}`}>
      <div className="mt-0.5 flex-shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-[12px] text-[#888888] tracking-wide mb-0.5">{label}</p>
        <p className="text-[16px] text-[#222222]">{value}</p>
      </div>
    </div>
  )
}
