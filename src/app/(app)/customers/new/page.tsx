"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { createSupabaseClient } from "@/lib/supabase/client"

const supabase = createSupabaseClient()
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

const SALON_ID = process.env.NEXT_PUBLIC_SALON_ID!

export default function NewCustomerPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [staffList, setStaffList] = useState<{ id: string; name: string }[]>([])
  const [form, setForm] = useState({
    name: "", name_kana: "", phone: "", email: "",
    birth_date: "", first_visit_date: "", visit_cycle_days: "60",
    assigned_staff_id: "", memo: "",
  })

  useEffect(() => {
    supabase.from("staff").select("id,name").eq("salon_id", SALON_ID).eq("is_active", true)
      .then(({ data }) => setStaffList(data ?? []))
  }, [])

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.from("customers").insert({
      salon_id: SALON_ID,
      name: form.name,
      name_kana: form.name_kana || null,
      phone: form.phone || null,
      email: form.email || null,
      birth_date: form.birth_date || null,
      first_visit_date: form.first_visit_date || null,
      visit_cycle_days: form.visit_cycle_days ? parseInt(form.visit_cycle_days) : null,
      assigned_staff_id: form.assigned_staff_id || null,
      memo: form.memo || null,
    })
    setLoading(false)
    if (!error) router.push("/customers")
    else alert("登録に失敗しました: " + error.message)
  }

  return (
    <div className="space-y-5 max-w-lg">
      <div className="flex items-center gap-3">
        <Link href="/customers" className="w-8 h-8 rounded-full bg-white border border-[#f3ede8] flex items-center justify-center text-stone-400 hover:text-stone-700 transition-colors shadow-sm">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-stone-800">顧客登録</h1>
          <p className="text-xs text-stone-400">新しい顧客情報を入力してください</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <section className="bg-white rounded-2xl border border-[#f3ede8] shadow-sm p-5 space-y-4">
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider">基本情報</p>
          <F label="氏名 *"><input className="salon-input" value={form.name} onChange={e => set("name", e.target.value)} placeholder="山田 花子" required /></F>
          <F label="氏名（カナ）"><input className="salon-input" value={form.name_kana} onChange={e => set("name_kana", e.target.value)} placeholder="ヤマダ ハナコ" /></F>
          <div className="grid grid-cols-2 gap-3">
            <F label="電話番号"><input className="salon-input" value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="090-1234-5678" /></F>
            <F label="生年月日"><input className="salon-input" type="date" value={form.birth_date} onChange={e => set("birth_date", e.target.value)} /></F>
          </div>
          <F label="メールアドレス"><input className="salon-input" type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="example@email.com" /></F>
        </section>

        <section className="bg-white rounded-2xl border border-[#f3ede8] shadow-sm p-5 space-y-4">
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider">来店情報</p>
          <div className="grid grid-cols-2 gap-3">
            <F label="初回来店日"><input className="salon-input" type="date" value={form.first_visit_date} onChange={e => set("first_visit_date", e.target.value)} /></F>
            <F label="来店周期（日）" hint="30日=月1回"><input className="salon-input" type="number" min="1" max="365" value={form.visit_cycle_days} onChange={e => set("visit_cycle_days", e.target.value)} /></F>
          </div>
          <F label="担当スタッフ">
            <select className="salon-input" value={form.assigned_staff_id} onChange={e => set("assigned_staff_id", e.target.value)}>
              <option value="">未選択</option>
              {staffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </F>
        </section>

        <section className="bg-white rounded-2xl border border-[#f3ede8] shadow-sm p-5 space-y-4">
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider">メモ・カルテ</p>
          <F label="メモ">
            <textarea className="salon-input min-h-[100px] resize-none" value={form.memo} onChange={e => set("memo", e.target.value)} placeholder="アレルギー・肌質・施術上の注意など" />
          </F>
        </section>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? "登録中..." : "顧客を登録する"}
        </button>
      </form>
    </div>
  )
}

function F({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-stone-500">{label}</label>
      {hint && <p className="text-[11px] text-stone-300">{hint}</p>}
      {children}
    </div>
  )
}
