"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import { createSupabaseClient } from "@/lib/supabase/client"

const supabase = createSupabaseClient()
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

const SALON_ID = process.env.NEXT_PUBLIC_SALON_ID!

export default function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [staffList, setStaffList] = useState<{ id: string; name: string }[]>([])
  const [customFields, setCustomFields] = useState<{
    id: string; name: string; field_type: string; options: string[] | null; is_required: boolean
  }[]>([])
  const [form, setForm] = useState({
    name: "", name_kana: "", phone: "", email: "",
    birth_date: "", first_visit_date: "", visit_cycle_days: "60",
    assigned_staff_id: "", memo: "",
    skin_type: "", skin_concerns: "", constitution: "", allergies: "", used_products: "",
    family_info: "", hobbies: "", likes: "", dislikes: "",
    conversation_notes: "", caution_notes: "",
  })
  const [customValues, setCustomValues] = useState<Record<string, string>>({})

  useEffect(() => {
    Promise.all([
      supabase.from("customers").select("*, staff(name)").eq("id", id).single(),
      supabase.from("staff").select("id,name").eq("salon_id", SALON_ID).eq("is_active", true),
      supabase.from("custom_fields").select("*").eq("salon_id", SALON_ID).order("sort_order"),
      supabase.from("customer_custom_values").select("*").eq("customer_id", id),
    ]).then(([{ data: c }, { data: s }, { data: cf }, { data: cv }]) => {
      if (c) {
        setForm({
          name: c.name ?? "",
          name_kana: c.name_kana ?? "",
          phone: c.phone ?? "",
          email: c.email ?? "",
          birth_date: c.birth_date ?? "",
          first_visit_date: c.first_visit_date ?? "",
          visit_cycle_days: c.visit_cycle_days ? String(c.visit_cycle_days) : "60",
          assigned_staff_id: c.assigned_staff_id ?? "",
          memo: c.memo ?? "",
          skin_type: c.skin_type ?? "",
          skin_concerns: c.skin_concerns ?? "",
          constitution: c.constitution ?? "",
          allergies: c.allergies ?? "",
          used_products: c.used_products ?? "",
          family_info: c.family_info ?? "",
          hobbies: c.hobbies ?? "",
          likes: c.likes ?? "",
          dislikes: c.dislikes ?? "",
          conversation_notes: c.conversation_notes ?? "",
          caution_notes: c.caution_notes ?? "",
        })
      }
      setStaffList(s ?? [])
      setCustomFields(cf ?? [])
      const map: Record<string, string> = {}
      for (const v of cv ?? []) { if (v.field_id) map[v.field_id] = v.value ?? "" }
      setCustomValues(map)
    })
  }, [id])

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.from("customers").update({
      name: form.name,
      name_kana: form.name_kana || null,
      phone: form.phone || null,
      email: form.email || null,
      birth_date: form.birth_date || null,
      first_visit_date: form.first_visit_date || null,
      visit_cycle_days: form.visit_cycle_days ? parseInt(form.visit_cycle_days) : null,
      assigned_staff_id: form.assigned_staff_id || null,
      memo: form.memo || null,
      skin_type: form.skin_type || null,
      skin_concerns: form.skin_concerns || null,
      constitution: form.constitution || null,
      allergies: form.allergies || null,
      used_products: form.used_products || null,
      family_info: form.family_info || null,
      hobbies: form.hobbies || null,
      likes: form.likes || null,
      dislikes: form.dislikes || null,
      conversation_notes: form.conversation_notes || null,
      caution_notes: form.caution_notes || null,
    }).eq("id", id)

    if (!error) {
      for (const [fieldId, value] of Object.entries(customValues)) {
        await supabase.from("customer_custom_values").upsert(
          { customer_id: id, field_id: fieldId, value },
          { onConflict: "customer_id,field_id" }
        )
      }
      router.push(`/customers/${id}`)
    } else {
      alert("更新に失敗しました: " + error.message)
    }
    setLoading(false)
  }

  return (
    <div className="space-y-5 max-w-lg">
      <div className="flex items-center gap-3">
        <Link href={`/customers/${id}`} className="w-8 h-8 rounded-full bg-white border border-[#f3ede8] flex items-center justify-center text-stone-400 hover:text-stone-700 shadow-sm">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-stone-800">顧客情報の編集</h1>
          <p className="text-xs text-stone-400">基本情報とカルテ項目を更新します</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Section title="基本情報">
          <F label="氏名 *"><input className="salon-input" value={form.name} onChange={e => set("name", e.target.value)} required /></F>
          <F label="氏名（カナ）"><input className="salon-input" value={form.name_kana} onChange={e => set("name_kana", e.target.value)} /></F>
          <div className="grid grid-cols-2 gap-3">
            <F label="電話番号"><input className="salon-input" value={form.phone} onChange={e => set("phone", e.target.value)} /></F>
            <F label="生年月日"><input className="salon-input" type="date" value={form.birth_date} onChange={e => set("birth_date", e.target.value)} /></F>
          </div>
          <F label="メールアドレス"><input className="salon-input" type="email" value={form.email} onChange={e => set("email", e.target.value)} /></F>
        </Section>

        <Section title="来店情報">
          <div className="grid grid-cols-2 gap-3">
            <F label="初回来店日"><input className="salon-input" type="date" value={form.first_visit_date} onChange={e => set("first_visit_date", e.target.value)} /></F>
            <F label="来店周期（日）"><input className="salon-input" type="number" min="1" max="365" value={form.visit_cycle_days} onChange={e => set("visit_cycle_days", e.target.value)} /></F>
          </div>
          <F label="担当スタッフ">
            <select className="salon-input" value={form.assigned_staff_id} onChange={e => set("assigned_staff_id", e.target.value)}>
              <option value="">未選択</option>
              {staffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </F>
          <F label="メモ">
            <textarea className="salon-input min-h-[80px] resize-none" value={form.memo} onChange={e => set("memo", e.target.value)} />
          </F>
        </Section>

        <Section title="パーソナルカルテ — 肌・体質">
          <F label="肌タイプ">
            <select className="salon-input" value={form.skin_type} onChange={e => set("skin_type", e.target.value)}>
              <option value="">未設定</option>
              <option value="乾燥肌">乾燥肌</option>
              <option value="敏感肌">敏感肌</option>
              <option value="脂性肌">脂性肌（オイリー）</option>
              <option value="混合肌">混合肌</option>
              <option value="普通肌">普通肌</option>
            </select>
          </F>
          <F label="肌の悩み"><input className="salon-input" value={form.skin_concerns} onChange={e => set("skin_concerns", e.target.value)} placeholder="乾燥・ニキビ・毛穴など" /></F>
          <div className="grid grid-cols-2 gap-3">
            <F label="体質"><input className="salon-input" value={form.constitution} onChange={e => set("constitution", e.target.value)} placeholder="敏感・冷え性など" /></F>
            <F label="アレルギー"><input className="salon-input" value={form.allergies} onChange={e => set("allergies", e.target.value)} placeholder="花粉・金属など" /></F>
          </div>
          <F label="使用中の商品・化粧品"><input className="salon-input" value={form.used_products} onChange={e => set("used_products", e.target.value)} placeholder="ブランド名など" /></F>
        </Section>

        <Section title="パーソナルカルテ — ライフスタイル">
          <F label="家族構成"><input className="salon-input" value={form.family_info} onChange={e => set("family_info", e.target.value)} placeholder="夫婦・子ども2人など" /></F>
          <F label="趣味・興味"><input className="salon-input" value={form.hobbies} onChange={e => set("hobbies", e.target.value)} placeholder="ゴルフ・読書など" /></F>
          <div className="grid grid-cols-2 gap-3">
            <F label="好き・お気に入り"><input className="salon-input" value={form.likes} onChange={e => set("likes", e.target.value)} /></F>
            <F label="苦手なこと"><input className="salon-input" value={form.dislikes} onChange={e => set("dislikes", e.target.value)} /></F>
          </div>
          <F label="会話メモ">
            <textarea className="salon-input min-h-[80px] resize-none" value={form.conversation_notes} onChange={e => set("conversation_notes", e.target.value)} placeholder="お客様との会話・エピソードなど" />
          </F>
          <F label="スタッフ注意事項">
            <textarea className="salon-input min-h-[60px] resize-none" value={form.caution_notes} onChange={e => set("caution_notes", e.target.value)} placeholder="施術時の注意点など" />
          </F>
        </Section>

        {customFields.length > 0 && (
          <Section title="カルテ項目">
            {customFields.map(cf => (
              <F key={cf.id} label={cf.name + (cf.is_required ? " *" : "")}>
                {cf.field_type === "select" && cf.options ? (
                  <select
                    className="salon-input"
                    value={customValues[cf.id] ?? ""}
                    onChange={e => setCustomValues(v => ({ ...v, [cf.id]: e.target.value }))}
                  >
                    <option value="">選択してください</option>
                    {cf.options.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : cf.field_type === "date" ? (
                  <input className="salon-input" type="date"
                    value={customValues[cf.id] ?? ""}
                    onChange={e => setCustomValues(v => ({ ...v, [cf.id]: e.target.value }))}
                  />
                ) : cf.field_type === "number" ? (
                  <input className="salon-input" type="number"
                    value={customValues[cf.id] ?? ""}
                    onChange={e => setCustomValues(v => ({ ...v, [cf.id]: e.target.value }))}
                  />
                ) : cf.field_type === "checkbox" ? (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox"
                      checked={customValues[cf.id] === "true"}
                      onChange={e => setCustomValues(v => ({ ...v, [cf.id]: e.target.checked ? "true" : "false" }))}
                      className="w-4 h-4 accent-[#e8697a]"
                    />
                    <span className="text-sm text-stone-600">あり</span>
                  </label>
                ) : (
                  <input className="salon-input"
                    value={customValues[cf.id] ?? ""}
                    onChange={e => setCustomValues(v => ({ ...v, [cf.id]: e.target.value }))}
                  />
                )}
              </F>
            ))}
          </Section>
        )}

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? "保存中..." : "変更を保存する"}
        </button>
      </form>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-[#f3ede8] shadow-sm p-5 space-y-4">
      <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider">{title}</p>
      {children}
    </section>
  )
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-stone-500">{label}</label>
      {children}
    </div>
  )
}
