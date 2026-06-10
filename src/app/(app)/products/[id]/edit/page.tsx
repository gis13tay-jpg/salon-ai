"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import { createSupabaseClient } from "@/lib/supabase/client"

const supabase = createSupabaseClient()
import Link from "next/link"
import { ArrowLeft, Trash2 } from "lucide-react"

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: "", category: "", default_price: "", cost: "0", stock: "0", memo: "", is_active: true,
  })
  const set = (k: string, v: string | boolean) => setForm(f => ({ ...f, [k]: v }))

  useEffect(() => {
    supabase.from("products").select("*").eq("id", id).single().then(({ data }) => {
      if (data) setForm({
        name: data.name,
        category: data.category ?? "",
        default_price: String(data.default_price),
        cost: String(data.cost),
        stock: String(data.stock),
        memo: data.memo ?? "",
        is_active: data.is_active,
      })
    })
  }, [id])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.from("products").update({
      name: form.name,
      category: form.category || null,
      default_price: parseInt(form.default_price || "0"),
      cost: parseInt(form.cost || "0"),
      stock: parseInt(form.stock || "0"),
      memo: form.memo || null,
      is_active: form.is_active,
    }).eq("id", id)
    setLoading(false)
    if (!error) router.push("/products")
    else alert("更新に失敗しました: " + error.message)
  }

  async function handleDelete() {
    if (!confirm("この商品を削除しますか？")) return
    await supabase.from("products").update({ is_active: false }).eq("id", id)
    router.push("/products")
  }

  const margin = parseInt(form.default_price || "0") - parseInt(form.cost || "0")

  return (
    <div className="space-y-5 max-w-lg">
      <div className="flex items-center gap-3">
        <Link href="/products" className="w-8 h-8 rounded-full bg-white border border-[#f3ede8] flex items-center justify-center text-stone-400 hover:text-stone-700 shadow-sm">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-xl font-bold text-stone-800">商品編集</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <section className="bg-white rounded-2xl border border-[#f3ede8] shadow-sm p-5 space-y-4">
          <F label="商品名 *"><input className="salon-input" value={form.name} onChange={e => set("name", e.target.value)} required /></F>
          <F label="カテゴリ"><input className="salon-input" list="cat-list" value={form.category} onChange={e => set("category", e.target.value)} />
            <datalist id="cat-list">
              {["スキンケア", "サプリ", "ボディケア", "ヘアケア"].map(c => <option key={c} value={c} />)}
            </datalist>
          </F>
          <div className="grid grid-cols-3 gap-3">
            <F label="定価（円）"><input className="salon-input" type="number" min="0" value={form.default_price} onChange={e => set("default_price", e.target.value)} /></F>
            <F label="原価（円）"><input className="salon-input" type="number" min="0" value={form.cost} onChange={e => set("cost", e.target.value)} /></F>
            <F label="在庫数"><input className="salon-input" type="number" min="0" value={form.stock} onChange={e => set("stock", e.target.value)} /></F>
          </div>
          {parseInt(form.default_price || "0") > 0 && (
            <div className="bg-[#fdf6ec] rounded-xl p-3 text-sm">
              粗利：<span className="font-bold text-[#c9a96e]">¥{margin.toLocaleString()}</span>
            </div>
          )}
          <F label="メモ"><textarea className="salon-input min-h-[70px] resize-none" value={form.memo} onChange={e => set("memo", e.target.value)} /></F>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_active} onChange={e => set("is_active", e.target.checked)} className="w-4 h-4 accent-[#e8697a]" />
            <span className="text-sm text-stone-600">販売中</span>
          </label>
        </section>

        <button type="submit" disabled={loading} className="btn-gold">{loading ? "保存中..." : "変更を保存する"}</button>
        <button type="button" onClick={handleDelete} className="w-full flex items-center justify-center gap-2 py-3 text-sm text-red-400 hover:text-red-600 transition-colors">
          <Trash2 className="w-4 h-4" />
          この商品を削除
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
