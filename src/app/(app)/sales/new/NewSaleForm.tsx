"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { createSupabaseClient } from "@/lib/supabase/client"

const supabase = createSupabaseClient()
import Link from "next/link"
import { ArrowLeft, Plus, Trash2 } from "lucide-react"
import { format } from "@/lib/date"

const SALON_ID = process.env.NEXT_PUBLIC_SALON_ID!

type PurchaseRow = { product_id: string; product_name: string; unit_price: string; quantity: string }

export default function NewSaleForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const preCustomerId = searchParams.get("customerId") ?? ""

  const [loading, setLoading] = useState(false)
  const [customers, setCustomers] = useState<{ id: string; name: string }[]>([])
  const [staffList, setStaffList] = useState<{ id: string; name: string }[]>([])
  const [products, setProducts] = useState<{ id: string; name: string; default_price: number }[]>([])
  const [visitCycles, setVisitCycles] = useState<{ menu_name: string; cycle_days: number }[]>([])

  const [form, setForm] = useState({
    customer_id: preCustomerId,
    staff_id: "",
    visited_at: format(new Date()),
    treatment_menu: "",
    treatment_price: "",
    next_visit_date: "",
    memo: "",
  })
  const [purchaseRows, setPurchaseRows] = useState<PurchaseRow[]>([])

  useEffect(() => {
    Promise.all([
      supabase.from("customers").select("id,name").eq("salon_id", SALON_ID).order("name_kana"),
      supabase.from("staff").select("id,name").eq("salon_id", SALON_ID).eq("is_active", true),
      supabase.from("products").select("id,name,default_price").eq("salon_id", SALON_ID).eq("is_active", true),
      supabase.from("visit_cycles").select("menu_name,cycle_days").eq("salon_id", SALON_ID).order("sort_order"),
    ]).then(([{ data: c }, { data: s }, { data: p }, { data: vc }]) => {
      setCustomers(c ?? [])
      setStaffList(s ?? [])
      setProducts(p ?? [])
      setVisitCycles(vc ?? [])
    })
  }, [])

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

  function addPurchaseRow() {
    setPurchaseRows(r => [...r, { product_id: "", product_name: "", unit_price: "", quantity: "1" }])
  }

  function updateRow(i: number, key: keyof PurchaseRow, value: string) {
    setPurchaseRows(rows => rows.map((r, idx) => {
      if (idx !== i) return r
      const updated = { ...r, [key]: value }
      if (key === "product_id") {
        const p = products.find(p => p.id === value)
        if (p) { updated.product_name = p.name; updated.unit_price = String(p.default_price) }
      }
      return updated
    }))
  }

  const treatTotal = parseInt(form.treatment_price || "0")
  const prodTotal = purchaseRows.reduce((s, r) => s + parseInt(r.unit_price || "0") * parseInt(r.quantity || "1"), 0)
  const grandTotal = treatTotal + prodTotal

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.customer_id || !form.treatment_menu) return
    setLoading(true)

    const { data: visit, error } = await supabase.from("visits").insert({
      salon_id: SALON_ID,
      customer_id: form.customer_id,
      staff_id: form.staff_id || null,
      visited_at: form.visited_at,
      treatment_menu: form.treatment_menu,
      treatment_price: treatTotal,
      next_visit_date: form.next_visit_date || null,
      memo: form.memo || null,
    }).select().single()

    if (error) { alert("登録に失敗しました: " + error.message); setLoading(false); return }

    for (const row of purchaseRows) {
      if (!row.product_name || !row.unit_price) continue
      await supabase.from("purchases").insert({
        salon_id: SALON_ID,
        customer_id: form.customer_id,
        staff_id: form.staff_id || null,
        visit_id: visit?.id ?? null,
        product_id: row.product_id || null,
        product_name: row.product_name,
        quantity: parseInt(row.quantity || "1"),
        unit_price: parseInt(row.unit_price),
        purchased_at: form.visited_at,
      })
    }

    setLoading(false)
    router.push(form.customer_id ? `/customers/${form.customer_id}` : "/sales")
  }

  return (
    <div className="space-y-5 max-w-lg">
      <div className="flex items-center gap-3">
        <Link href="/sales" className="w-8 h-8 rounded-full bg-white border border-[#f3ede8] flex items-center justify-center text-stone-400 hover:text-stone-700 shadow-sm">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-stone-800">来店記録</h1>
          <p className="text-xs text-stone-400">施術・物販をまとめて記録します</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Section title="来店情報">
          <F label="顧客 *">
            <select className="salon-input" value={form.customer_id} onChange={e => set("customer_id", e.target.value)} required>
              <option value="">顧客を選択</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </F>
          <div className="grid grid-cols-2 gap-3">
            <F label="来店日 *"><input className="salon-input" type="date" value={form.visited_at} onChange={e => set("visited_at", e.target.value)} required /></F>
            <F label="担当スタッフ">
              <select className="salon-input" value={form.staff_id} onChange={e => set("staff_id", e.target.value)}>
                <option value="">未選択</option>
                {staffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </F>
          </div>
        </Section>

        <Section title="施術内容">
          <F label="施術メニュー *">
            <input className="salon-input" list="menu-list" value={form.treatment_menu} onChange={e => handleMenuChange(e.target.value)} placeholder="フェイシャルコース" required />
            <datalist id="menu-list">{visitCycles.map(vc => <option key={vc.menu_name} value={vc.menu_name} />)}</datalist>
          </F>
          <div className="grid grid-cols-2 gap-3">
            <F label="施術金額（円）*"><input className="salon-input" type="number" min="0" value={form.treatment_price} onChange={e => set("treatment_price", e.target.value)} placeholder="12000" required /></F>
            <F label="次回来店予定日"><input className="salon-input" type="date" value={form.next_visit_date} onChange={e => set("next_visit_date", e.target.value)} /></F>
          </div>
          <F label="メモ"><textarea className="salon-input min-h-[70px] resize-none" value={form.memo} onChange={e => set("memo", e.target.value)} placeholder="施術メモ" /></F>
        </Section>

        <Section title="物販購入">
          {purchaseRows.length === 0 ? (
            <p className="text-sm text-stone-300 text-center py-1">物販の購入がある場合は追加してください</p>
          ) : (
            <div className="space-y-3">
              {purchaseRows.map((row, i) => (
                <div key={i} className="bg-[#fdf8f5] rounded-xl p-3 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-stone-400 font-medium">商品 {i + 1}</span>
                    <button type="button" onClick={() => setPurchaseRows(r => r.filter((_, idx) => idx !== i))} className="text-stone-300 hover:text-red-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <select className="salon-input text-sm" value={row.product_id} onChange={e => updateRow(i, "product_id", e.target.value)}>
                    <option value="">商品マスタから選択（任意）</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <input className="salon-input text-sm" value={row.product_name} onChange={e => updateRow(i, "product_name", e.target.value)} placeholder="商品名（直接入力可）" />
                  <div className="grid grid-cols-2 gap-2">
                    <input className="salon-input text-sm" type="number" min="0" value={row.unit_price} onChange={e => updateRow(i, "unit_price", e.target.value)} placeholder="単価" />
                    <input className="salon-input text-sm" type="number" min="1" value={row.quantity} onChange={e => updateRow(i, "quantity", e.target.value)} placeholder="数量" />
                  </div>
                </div>
              ))}
            </div>
          )}
          <button type="button" onClick={addPurchaseRow} className="w-full flex items-center justify-center gap-1.5 border-2 border-dashed border-[#f3ede8] rounded-xl py-2.5 text-sm text-stone-400 hover:border-[#f4a7b4] hover:text-[#e8697a] transition-colors">
            <Plus className="w-4 h-4" />物販商品を追加
          </button>
        </Section>

        <div className="bg-gradient-to-br from-[#fdf0f2] to-[#fde8f0] rounded-2xl border border-[#f9d5d5] p-4 space-y-2">
          <div className="flex justify-between text-sm text-stone-600">
            <span>施術売上</span><span>¥{treatTotal.toLocaleString()}</span>
          </div>
          {prodTotal > 0 && <div className="flex justify-between text-sm text-stone-600">
            <span>物販売上</span><span>¥{prodTotal.toLocaleString()}</span>
          </div>}
          <div className="flex justify-between text-base font-bold text-[#e8697a] border-t border-[#f9d5d5] pt-2">
            <span>合計売上</span><span>¥{grandTotal.toLocaleString()}</span>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? "記録中..." : "来店記録を保存する"}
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
