"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import { createSupabaseClient } from "@/lib/supabase/client"

const supabase = createSupabaseClient()
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { format } from "@/lib/date"

const SALON_ID = process.env.NEXT_PUBLIC_SALON_ID!

export default function NewPurchasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: customerId } = use(params)
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [customer, setCustomer] = useState<{ name: string } | null>(null)
  const [staffList, setStaffList] = useState<{ id: string; name: string }[]>([])
  const [products, setProducts] = useState<{ id: string; name: string; default_price: number }[]>([])
  const [form, setForm] = useState({
    purchased_at: format(new Date()),
    product_id: "", product_name: "", unit_price: "", quantity: "1", staff_id: "",
  })

  useEffect(() => {
    Promise.all([
      supabase.from("customers").select("name").eq("id", customerId).single(),
      supabase.from("staff").select("id,name").eq("salon_id", SALON_ID).eq("is_active", true),
      supabase.from("products").select("id,name,default_price").eq("salon_id", SALON_ID).eq("is_active", true),
    ]).then(([{ data: c }, { data: s }, { data: p }]) => {
      setCustomer(c)
      setStaffList(s ?? [])
      setProducts(p ?? [])
    })
  }, [customerId])

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  function handleProductChange(pid: string) {
    const p = products.find(p => p.id === pid)
    setForm(f => ({ ...f, product_id: pid, product_name: p?.name ?? f.product_name, unit_price: p ? String(p.default_price) : f.unit_price }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.from("purchases").insert({
      salon_id: SALON_ID,
      customer_id: customerId,
      staff_id: form.staff_id || null,
      product_id: form.product_id || null,
      product_name: form.product_name,
      unit_price: parseInt(form.unit_price),
      quantity: parseInt(form.quantity),
      purchased_at: form.purchased_at,
    })
    setLoading(false)
    if (!error) router.push(`/customers/${customerId}`)
    else alert("登録に失敗しました: " + error.message)
  }

  const total = parseInt(form.unit_price || "0") * parseInt(form.quantity || "1")

  return (
    <div className="space-y-5 max-w-lg">
      <div className="flex items-center gap-3">
        <Link href={`/customers/${customerId}`} className="w-8 h-8 rounded-full bg-white border border-[#f3ede8] flex items-center justify-center text-stone-400 hover:text-stone-700 shadow-sm">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-stone-800">物販購入を記録</h1>
          {customer && <p className="text-xs text-stone-400">{customer.name}さん</p>}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <section className="bg-white rounded-2xl border border-[#f3ede8] shadow-sm p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <F label="購入日 *"><input className="salon-input" type="date" value={form.purchased_at} onChange={e => set("purchased_at", e.target.value)} required /></F>
            <F label="提案スタッフ">
              <select className="salon-input" value={form.staff_id} onChange={e => set("staff_id", e.target.value)}>
                <option value="">未選択</option>
                {staffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </F>
          </div>
          <F label="商品（マスタから選択）">
            <select className="salon-input" value={form.product_id} onChange={e => handleProductChange(e.target.value)}>
              <option value="">選択してください（任意）</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </F>
          <F label="商品名 *" hint="マスタ未登録の場合はここに直接入力">
            <input className="salon-input" value={form.product_name} onChange={e => set("product_name", e.target.value)} placeholder="商品名" required />
          </F>
          <div className="grid grid-cols-2 gap-3">
            <F label="単価（円）*"><input className="salon-input" type="number" min="0" value={form.unit_price} onChange={e => set("unit_price", e.target.value)} placeholder="8800" required /></F>
            <F label="数量"><input className="salon-input" type="number" min="1" value={form.quantity} onChange={e => set("quantity", e.target.value)} /></F>
          </div>
          {total > 0 && (
            <div className="bg-[#fdf6ec] rounded-xl px-4 py-3 flex items-center justify-between">
              <span className="text-sm text-stone-600">合計金額</span>
              <span className="text-base font-bold text-[#c9a96e]">¥{total.toLocaleString()}</span>
            </div>
          )}
        </section>
        <button type="submit" disabled={loading} className="btn-gold">{loading ? "登録中..." : "購入記録を登録"}</button>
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
