"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { format } from "@/lib/date"

const SALON_ID = process.env.NEXT_PUBLIC_SALON_ID!

export default function NewVisitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: customerId } = use(params)
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [staffList, setStaffList] = useState<{ id: string; name: string }[]>([])
  const [customer, setCustomer] = useState<{ name: string } | null>(null)
  const [form, setForm] = useState({
    visited_at: format(new Date()),
    treatment_menu: "",
    treatment_price: "",
    staff_id: "",
    memo: "",
  })

  useEffect(() => {
    supabase
      .from("staff")
      .select("id, name")
      .eq("salon_id", SALON_ID)
      .eq("is_active", true)
      .then(({ data }) => setStaffList(data ?? []))

    supabase
      .from("customers")
      .select("name")
      .eq("id", customerId)
      .single()
      .then(({ data }) => setCustomer(data))
  }, [customerId])

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.treatment_menu.trim() || !form.treatment_price) return
    setLoading(true)
    const { error } = await supabase.from("visits").insert({
      salon_id: SALON_ID,
      customer_id: customerId,
      staff_id: form.staff_id || null,
      visited_at: form.visited_at,
      treatment_menu: form.treatment_menu,
      treatment_price: parseInt(form.treatment_price),
      memo: form.memo || null,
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
          <h1 className="text-2xl font-bold text-stone-800">来店記録追加</h1>
          {customer && <p className="text-sm text-stone-500">{customer.name}さん</p>}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6 space-y-5">
        <Field label="来店日 *">
          <input
            className="input"
            type="date"
            value={form.visited_at}
            onChange={(e) => set("visited_at", e.target.value)}
            required
          />
        </Field>
        <Field label="施術メニュー *">
          <input
            className="input"
            value={form.treatment_menu}
            onChange={(e) => set("treatment_menu", e.target.value)}
            placeholder="フェイシャルコース"
            required
          />
        </Field>
        <Field label="施術金額（円）*">
          <input
            className="input"
            type="number"
            min="0"
            value={form.treatment_price}
            onChange={(e) => set("treatment_price", e.target.value)}
            placeholder="12000"
            required
          />
        </Field>
        <Field label="担当スタッフ">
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
        <Field label="施術メモ">
          <textarea
            className="input min-h-[80px] resize-none"
            value={form.memo}
            onChange={(e) => set("memo", e.target.value)}
            placeholder="施術内容の詳細・気になった点など"
          />
        </Field>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-rose-500 text-white py-3 rounded-xl font-medium hover:bg-rose-600 disabled:opacity-60 transition-colors"
        >
          {loading ? "登録中..." : "来店記録を登録"}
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-stone-700">{label}</label>
      {children}
    </div>
  )
}
