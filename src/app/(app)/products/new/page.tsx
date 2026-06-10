"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createSupabaseClient } from "@/lib/supabase/client"

const supabase = createSupabaseClient()
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

const SALON_ID = process.env.NEXT_PUBLIC_SALON_ID!

export default function NewProductPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: "", category: "", default_price: "", cost: "0", stock: "0", memo: "",
  })
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.from("products").insert({
      salon_id: SALON_ID,
      name: form.name,
      category: form.category || null,
      default_price: parseInt(form.default_price || "0"),
      cost: parseInt(form.cost || "0"),
      stock: parseInt(form.stock || "0"),
      memo: form.memo || null,
    })
    setLoading(false)
    if (!error) router.push("/products")
    else alert("登録に失敗しました: " + error.message)
  }

  const margin = parseInt(form.default_price || "0") - parseInt(form.cost || "0")
  const marginRate = parseInt(form.default_price || "0") > 0
    ? Math.round((margin / parseInt(form.default_price)) * 100) : 0

  return (
    <div className="space-y-5 max-w-lg">
      <div className="flex items-center gap-3">
        <Link href="/products" className="w-8 h-8 rounded-full bg-white border border-[#f3ede8] flex items-center justify-center text-stone-400 hover:text-stone-700 shadow-sm">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-stone-800">商品追加</h1>
          <p className="text-xs text-stone-400">物販商品を登録します</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <section className="bg-white rounded-2xl border border-[#f3ede8] shadow-sm p-5 space-y-4">
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider">商品情報</p>
          <F label="商品名 *"><input className="salon-input" value={form.name} onChange={e => set("name", e.target.value)} placeholder="モイスチャーセラム" required /></F>
          <F label="カテゴリ"><input className="salon-input" list="cat-list" value={form.category} onChange={e => set("category", e.target.value)} placeholder="スキンケア" />
            <datalist id="cat-list">
              {["スキンケア", "サプリ", "ボディケア", "ヘアケア", "フレグランス"].map(c => <option key={c} value={c} />)}
            </datalist>
          </F>
          <div className="grid grid-cols-3 gap-3">
            <F label="定価（円）*"><input className="salon-input" type="number" min="0" value={form.default_price} onChange={e => set("default_price", e.target.value)} placeholder="8800" required /></F>
            <F label="原価（円）"><input className="salon-input" type="number" min="0" value={form.cost} onChange={e => set("cost", e.target.value)} /></F>
            <F label="在庫数"><input className="salon-input" type="number" min="0" value={form.stock} onChange={e => set("stock", e.target.value)} /></F>
          </div>
          {parseInt(form.default_price || "0") > 0 && (
            <div className="bg-[#fdf6ec] rounded-xl p-3 flex gap-4">
              <div className="text-center">
                <p className="text-[10px] text-stone-400">粗利</p>
                <p className="text-sm font-bold text-[#c9a96e]">¥{margin.toLocaleString()}</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-stone-400">粗利率</p>
                <p className="text-sm font-bold text-[#c9a96e]">{marginRate}%</p>
              </div>
            </div>
          )}
          <F label="メモ"><textarea className="salon-input min-h-[70px] resize-none" value={form.memo} onChange={e => set("memo", e.target.value)} placeholder="商品の説明・使用上の注意など" /></F>
        </section>

        <button type="submit" disabled={loading} className="btn-gold">
          {loading ? "登録中..." : "商品を登録する"}
        </button>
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
