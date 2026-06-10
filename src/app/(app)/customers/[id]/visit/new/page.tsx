"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import { createSupabaseClient } from "@/lib/supabase/client"

const supabase = createSupabaseClient()
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { format } from "@/lib/date"

const SALON_ID = process.env.NEXT_PUBLIC_SALON_ID!

export default function NewVisitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: customerId } = use(params)
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [customer, setCustomer] = useState<{ name: string } | null>(null)
  const [staffList, setStaffList] = useState<{ id: string; name: string }[]>([])
  const [visitCycles, setVisitCycles] = useState<{ menu_name: string; cycle_days: number }[]>([])
  const [form, setForm] = useState({
    visited_at: format(new Date()),
    treatment_menu: "",
    treatment_price: "",
    staff_id: "",
    next_visit_date: "",
    memo: "",
  })

  useEffect(() => {
    Promise.all([
      supabase.from("customers").select("name").eq("id", customerId).single(),
      supabase.from("staff").select("id,name").eq("salon_id", SALON_ID).eq("is_active", true),
      supabase.from("visit_cycles").select("menu_name,cycle_days").eq("salon_id", SALON_ID).order("sort_order"),
    ]).then(([{ data: c }, { data: s }, { data: vc }]) => {
      setCustomer(c)
      setStaffList(s ?? [])
      setVisitCycles(vc ?? [])
    })
  }, [customerId])

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  function handleMenuChange(menu: string) {
    set("treatment_menu", menu)
    const cycle = visitCycles.find(vc => vc.menu_name === menu)
    if (cycle && form.visited_at) {
      const d = new Date(form.visited_at)
      d.setDate(d.getDate() + cycle.cycle_days)
      set("next_visit_date", format(d))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.from("visits").insert({
      salon_id: SALON_ID,
      customer_id: customerId,
      staff_id: form.staff_id || null,
      visited_at: form.visited_at,
      treatment_menu: form.treatment_menu,
      treatment_price: parseInt(form.treatment_price),
      next_visit_date: form.next_visit_date || null,
      memo: form.memo || null,
    })
    setLoading(false)
    if (!error) router.push(`/customers/${customerId}`)
    else alert("登録に失敗しました: " + error.message)
  }

  return (
    <div className="space-y-5 max-w-lg">
      <div className="flex items-center gap-3">
        <Link href={`/customers/${customerId}`} className="w-8 h-8 rounded-full bg-white border border-[#f3ede8] flex items-center justify-center text-stone-400 hover:text-stone-700 shadow-sm">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-stone-800">来店記録を追加</h1>
          {customer && <p className="text-xs text-stone-400">{customer.name}さん</p>}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <section className="bg-white rounded-2xl border border-[#f3ede8] shadow-sm p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <F label="来店日 *"><input className="salon-input" type="date" value={form.visited_at} onChange={e => set("visited_at", e.target.value)} required /></F>
            <F label="担当スタッフ">
              <select className="salon-input" value={form.staff_id} onChange={e => set("staff_id", e.target.value)}>
                <option value="">未選択</option>
                {staffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </F>
          </div>
          <F label="施術メニュー *">
            <input className="salon-input" list="menu-list" value={form.treatment_menu} onChange={e => handleMenuChange(e.target.value)} placeholder="フェイシャルコース" required />
            <datalist id="menu-list">
              {visitCycles.map(vc => <option key={vc.menu_name} value={vc.menu_name} />)}
            </datalist>
          </F>
          <div className="grid grid-cols-2 gap-3">
            <F label="施術金額（円）*"><input className="salon-input" type="number" min="0" value={form.treatment_price} onChange={e => set("treatment_price", e.target.value)} placeholder="12000" required /></F>
            <F label="次回来店予定日"><input className="salon-input" type="date" value={form.next_visit_date} onChange={e => set("next_visit_date", e.target.value)} /></F>
          </div>
          <F label="メモ"><textarea className="salon-input min-h-[80px] resize-none" value={form.memo} onChange={e => set("memo", e.target.value)} placeholder="施術内容のメモ・気になった点など" /></F>
        </section>
        <button type="submit" disabled={loading} className="btn-primary">{loading ? "登録中..." : "来店記録を登録"}</button>
      </form>
    </div>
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
