"use client"

import { useState } from "react"
import { createSupabaseClient } from "@/lib/supabase/client"

const supabase = createSupabaseClient()
import { Plus, Trash2, GripVertical } from "lucide-react"
import { Card } from "@/components/ui/Card"

type CustomField = { id: string; name: string; field_type: string; options: string[] | null; is_required: boolean; sort_order: number }
type VisitCycle = { id: string; menu_name: string; cycle_days: number; description: string | null }
type Staff = { id: string; name: string; is_active: boolean }

export default function SettingsClient({
  customFields: initFields,
  visitCycles: initCycles,
  staff: initStaff,
  salonId,
}: {
  customFields: CustomField[]
  visitCycles: VisitCycle[]
  staff: Staff[]
  salonId: string
}) {
  const [fields, setFields] = useState(initFields)
  const [cycles, setCycles] = useState(initCycles)
  const [staff, setStaff] = useState(initStaff)
  const [newField, setNewField] = useState({ name: "", field_type: "text", options: "", is_required: false })
  const [newCycle, setNewCycle] = useState({ menu_name: "", cycle_days: "30", description: "" })
  const [newStaff, setNewStaff] = useState("")
  const [saving, setSaving] = useState("")

  // カスタム項目追加
  async function addField() {
    if (!newField.name) return
    setSaving("field")
    const options = newField.field_type === "select"
      ? newField.options.split(",").map(o => o.trim()).filter(Boolean)
      : null
    const { data, error } = await supabase.from("custom_fields").insert({
      salon_id: salonId,
      name: newField.name,
      field_type: newField.field_type,
      options,
      is_required: newField.is_required,
      sort_order: fields.length + 1,
    }).select().single()
    setSaving("")
    if (!error && data) {
      setFields(f => [...f, data])
      setNewField({ name: "", field_type: "text", options: "", is_required: false })
    }
  }

  async function deleteField(id: string) {
    if (!confirm("この項目を削除しますか？")) return
    await supabase.from("custom_fields").delete().eq("id", id)
    setFields(f => f.filter(x => x.id !== id))
  }

  // 来店周期追加
  async function addCycle() {
    if (!newCycle.menu_name) return
    setSaving("cycle")
    const { data, error } = await supabase.from("visit_cycles").insert({
      salon_id: salonId,
      menu_name: newCycle.menu_name,
      cycle_days: parseInt(newCycle.cycle_days),
      description: newCycle.description || null,
      sort_order: cycles.length + 1,
    }).select().single()
    setSaving("")
    if (!error && data) {
      setCycles(c => [...c, data])
      setNewCycle({ menu_name: "", cycle_days: "30", description: "" })
    }
  }

  async function deleteCycle(id: string) {
    await supabase.from("visit_cycles").delete().eq("id", id)
    setCycles(c => c.filter(x => x.id !== id))
  }

  // スタッフ追加
  async function addStaff() {
    if (!newStaff.trim()) return
    setSaving("staff")
    const { data, error } = await supabase.from("staff").insert({
      salon_id: salonId,
      name: newStaff.trim(),
    }).select().single()
    setSaving("")
    if (!error && data) {
      setStaff(s => [...s, data])
      setNewStaff("")
    }
  }

  async function toggleStaff(id: string, is_active: boolean) {
    await supabase.from("staff").update({ is_active: !is_active }).eq("id", id)
    setStaff(s => s.map(x => x.id === id ? { ...x, is_active: !is_active } : x))
  }

  const fieldTypeLabel: Record<string, string> = {
    text: "テキスト", number: "数字", date: "日付", select: "選択式", checkbox: "チェック",
  }

  return (
    <div className="space-y-6">
      {/* スタッフ管理 */}
      <Card>
        <h2 className="text-sm font-semibold text-stone-700 mb-4">スタッフ管理</h2>
        <div className="space-y-2 mb-4">
          {staff.map(s => (
            <div key={s.id} className="flex items-center gap-3 py-2 border-b border-[#fdf8f5] last:border-0">
              <div className="w-7 h-7 rounded-full bg-[#fdf0f2] text-[#e8697a] flex items-center justify-center text-xs font-bold flex-shrink-0">
                {s.name.slice(0, 1)}
              </div>
              <span className={`text-sm flex-1 ${!s.is_active ? "text-stone-300 line-through" : "text-stone-700"}`}>{s.name}</span>
              <button onClick={() => toggleStaff(s.id, s.is_active)} className={`text-xs px-2.5 py-1 rounded-full font-medium transition-colors ${s.is_active ? "bg-[#fdf0f2] text-[#e8697a] hover:bg-red-100" : "bg-stone-100 text-stone-400 hover:bg-stone-200"}`}>
                {s.is_active ? "在籍中" : "退職済"}
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input className="salon-input flex-1" value={newStaff} onChange={e => setNewStaff(e.target.value)} placeholder="スタッフ名" onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addStaff())} />
          <button onClick={addStaff} disabled={saving === "staff"} className="flex items-center gap-1 bg-[#fdf0f2] text-[#e8697a] px-4 py-2 rounded-xl text-sm font-semibold hover:bg-[#f9d5d5] transition-colors whitespace-nowrap">
            <Plus className="w-4 h-4" />追加
          </button>
        </div>
      </Card>

      {/* 来店周期 */}
      <Card>
        <h2 className="text-sm font-semibold text-stone-700 mb-1">メニュー別来店周期</h2>
        <p className="text-xs text-stone-400 mb-4">来店記録で施術メニューを入力すると次回来店日を自動計算します</p>
        <div className="space-y-2 mb-4">
          {cycles.map(c => (
            <div key={c.id} className="flex items-center gap-3 bg-[#fdf8f5] rounded-xl px-4 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-stone-800">{c.menu_name}</p>
                <p className="text-xs text-stone-400">{c.cycle_days}日周期{c.description ? ` — ${c.description}` : ""}</p>
              </div>
              <button onClick={() => deleteCycle(c.id)} className="text-stone-300 hover:text-red-400 transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          {cycles.length === 0 && <p className="text-xs text-stone-300 text-center py-3">まだ登録がありません</p>}
        </div>
        <div className="space-y-2 bg-[#fdf8f5] rounded-xl p-3">
          <p className="text-xs font-medium text-stone-400 mb-2">新しい周期を追加</p>
          <input className="salon-input text-sm" value={newCycle.menu_name} onChange={e => setNewCycle(c => ({ ...c, menu_name: e.target.value }))} placeholder="メニュー名（例：フェイシャルコース）" />
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[11px] text-stone-400">周期（日）</label>
              <input className="salon-input text-sm" type="number" min="1" value={newCycle.cycle_days} onChange={e => setNewCycle(c => ({ ...c, cycle_days: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-stone-400">説明（任意）</label>
              <input className="salon-input text-sm" value={newCycle.description} onChange={e => setNewCycle(c => ({ ...c, description: e.target.value }))} placeholder="月1回が理想" />
            </div>
          </div>
          <button onClick={addCycle} disabled={saving === "cycle"} className="w-full flex items-center justify-center gap-1.5 bg-white border border-[#f3ede8] text-stone-600 py-2 rounded-xl text-sm font-medium hover:border-[#f4a7b4] hover:text-[#e8697a] transition-colors">
            <Plus className="w-3.5 h-3.5" />周期を追加
          </button>
        </div>
      </Card>

      {/* カスタム項目 */}
      <Card>
        <h2 className="text-sm font-semibold text-stone-700 mb-1">顧客カルテのカスタム項目</h2>
        <p className="text-xs text-stone-400 mb-4">顧客詳細ページに表示されるカルテ項目を自由に追加できます</p>
        <div className="space-y-2 mb-4">
          {fields.map(f => (
            <div key={f.id} className="flex items-center gap-3 bg-[#fdf8f5] rounded-xl px-4 py-3">
              <GripVertical className="w-4 h-4 text-stone-300 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-stone-800">{f.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] text-stone-400">{fieldTypeLabel[f.field_type] ?? f.field_type}</span>
                  {f.is_required && <span className="text-[11px] bg-[#fdf0f2] text-[#e8697a] px-1.5 py-0.5 rounded-full">必須</span>}
                  {f.options && <span className="text-[11px] text-stone-400 truncate">{(f.options as string[]).join(" / ")}</span>}
                </div>
              </div>
              <button onClick={() => deleteField(f.id)} className="text-stone-300 hover:text-red-400 transition-colors flex-shrink-0">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          {fields.length === 0 && <p className="text-xs text-stone-300 text-center py-3">まだ項目がありません</p>}
        </div>
        <div className="space-y-2 bg-[#fdf8f5] rounded-xl p-3">
          <p className="text-xs font-medium text-stone-400 mb-2">新しい項目を追加</p>
          <input className="salon-input text-sm" value={newField.name} onChange={e => setNewField(f => ({ ...f, name: e.target.value }))} placeholder="項目名（例：肌質、アレルギー）" />
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[11px] text-stone-400">入力タイプ</label>
              <select className="salon-input text-sm" value={newField.field_type} onChange={e => setNewField(f => ({ ...f, field_type: e.target.value }))}>
                <option value="text">テキスト</option>
                <option value="number">数字</option>
                <option value="date">日付</option>
                <option value="select">選択式</option>
                <option value="checkbox">チェック</option>
              </select>
            </div>
            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={newField.is_required} onChange={e => setNewField(f => ({ ...f, is_required: e.target.checked }))} className="w-4 h-4 accent-[#e8697a]" />
                <span className="text-sm text-stone-600">必須項目</span>
              </label>
            </div>
          </div>
          {newField.field_type === "select" && (
            <div className="space-y-1">
              <label className="text-[11px] text-stone-400">選択肢（カンマ区切り）</label>
              <input className="salon-input text-sm" value={newField.options} onChange={e => setNewField(f => ({ ...f, options: e.target.value }))} placeholder="乾燥肌, 普通肌, 脂性肌" />
            </div>
          )}
          <button onClick={addField} disabled={saving === "field"} className="w-full flex items-center justify-center gap-1.5 bg-white border border-[#f3ede8] text-stone-600 py-2 rounded-xl text-sm font-medium hover:border-[#f4a7b4] hover:text-[#e8697a] transition-colors">
            <Plus className="w-3.5 h-3.5" />項目を追加
          </button>
        </div>
      </Card>
    </div>
  )
}
