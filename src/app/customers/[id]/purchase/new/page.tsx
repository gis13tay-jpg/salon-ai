"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { format } from "@/lib/date"

const SALON_ID = process.env.NEXT_PUBLIC_SALON_ID!

export default function NewPurchasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: customerId } = use(params)
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [staffList, setStaffList] = useState<{ id: string; name: string }[]>([])
  const [products, setProducts] = useState<{ id: string; name: string; default_price: number }[]>([])
  const [customer, setCustomer] = useState<{ name: string } | null>(null)
  const [form, setForm] = useState({
    purchased_at: format(new Date()),
    product_id: "",
    product_name: "",
    unit_price: "",
    quantity: "1",
    staff_id: "",
  })

  useEffect(() => {
    Promise.all([
      supabase.from("staff").select("id, name").eq("salon_id", SALON_ID).eq("is_active", true),
      supabase.from("products").select("id, name, default_price").eq("salon_id", SALON_ID).eq("is_active", true),
      supabase.from("customers").select("name").eq("id", customerId).single(),
    ]).then(([{ data: s }, { data: p }, { data: c }]) => {
      setStaffList(s ?? [])
      setProducts(p ?? [])
      setCustomer(c)
    })
  }, [customerId])

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }))

  function handleProductChange(productId: string) {
    const product = products.find((p) => p.id === productId)
    setForm((f) => ({
      ...f,
      product_id: productId,
      product_name: product?.name ?? f.product_name,
      unit_price: product ? String(product.default_price) : f.unit_price,
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.product_name.trim() || !form.unit_price) return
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

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/customers/${customerId}`} className="text-stone-400 hover:text-stone-700">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-stone-800">物販購入記録追加</h1>
          {customer && <p className="text-sm text-stone-500">{customer.name}さん</p>}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6 space-y-5">
        <Field label="購入日 *">
          <input
            className="input"
            type="date"
            value={form.purchased_at}
            onChange={(e) => set("purchased_at", e.target.value)}
            required
          />
        </Field>
        <Field label="商品（マスタから選択）">
          <select
            className="input"
            value={form.product_id}
            onChange={(e) => handleProductChange(e.target.value)}
          >
            <option value="">マスタから選択（任意）</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </Field>
        <Field label="商品名 *" hint="マスタ未登録の商品はここに直接入力">
          <input
            className="input"
            value={form.product_name}
            onChange={(e) => set("product_name", e.target.value)}
            placeholder="商品名"
            required
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="単価（円）*">
            <input
              className="input"
              type="number"
              min="0"
              value={form.unit_price}
              onChange={(e) => set("unit_price", e.target.value)}
              placeholder="8800"
              required
            />
          </Field>
          <Field label="数量">
            <input
              className="input"
              type="number"
              min="1"
              value={form.quantity}
              onChange={(e) => set("quantity", e.target.value)}
            />
          </Field>
        </div>
        <Field label="提案スタッフ">
          <select
            className="input"
            value={form.staff_id}
            onChange={(e) => set("staff_id", e.target.value)}
          >
            <option value="">選択してください</option>
            {staffList.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </Field>

        {form.unit_price && form.quantity && (
          <div className="bg-amber-50 rounded-xl px-4 py-3 text-sm text-amber-700 font-medium">
            合計：¥{(parseInt(form.unit_price || "0") * parseInt(form.quantity || "1")).toLocaleString()}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-amber-500 text-white py-3 rounded-xl font-medium hover:bg-amber-600 disabled:opacity-60 transition-colors"
        >
          {loading ? "登録中..." : "購入記録を登録"}
        </button>
      </form>

      <style jsx>{`
        .input {
          width: 100%;
          border: 1px solid #e7e5e4;
          border-radius: 10px;
          padding: 10px 14px;
          font-size: 14px;
          outline: none;
          transition: border-color 0.15s;
          background: #fafaf9;
        }
        .input:focus {
          border-color: #fb7185;
          background: white;
        }
      `}</style>
    </div>
  )
}

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-stone-700">{label}</label>
      {hint && <p className="text-xs text-stone-400">{hint}</p>}
      {children}
    </div>
  )
}
