"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

const SALON_ID = process.env.NEXT_PUBLIC_SALON_ID!

export default function NewCustomerPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: "",
    name_kana: "",
    phone: "",
    birth_date: "",
    visit_cycle_days: "60",
    first_visit_date: "",
    memo: "",
  })

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    setLoading(true)
    const { error } = await supabase.from("customers").insert({
      salon_id: SALON_ID,
      name: form.name,
      name_kana: form.name_kana || null,
      phone: form.phone || null,
      birth_date: form.birth_date || null,
      visit_cycle_days: form.visit_cycle_days ? parseInt(form.visit_cycle_days) : null,
      first_visit_date: form.first_visit_date || null,
      memo: form.memo || null,
    })
    setLoading(false)
    if (!error) router.push("/customers")
    else alert("登録に失敗しました: " + error.message)
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/customers" className="text-stone-400 hover:text-stone-700">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold text-stone-800">顧客登録</h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6 space-y-5">
        <Field label="氏名 *" required>
          <input
            className="input"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="山田 花子"
            required
          />
        </Field>
        <Field label="氏名（カナ）">
          <input
            className="input"
            value={form.name_kana}
            onChange={(e) => set("name_kana", e.target.value)}
            placeholder="ヤマダ ハナコ"
          />
        </Field>
        <Field label="電話番号">
          <input
            className="input"
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
            placeholder="090-1234-5678"
            type="tel"
          />
        </Field>
        <Field label="生年月日">
          <input
            className="input"
            value={form.birth_date}
            onChange={(e) => set("birth_date", e.target.value)}
            type="date"
          />
        </Field>
        <Field label="来店周期（日）" hint="例：30日=月1回, 60日=2ヶ月に1回">
          <input
            className="input"
            value={form.visit_cycle_days}
            onChange={(e) => set("visit_cycle_days", e.target.value)}
            type="number"
            min="1"
            max="365"
          />
        </Field>
        <Field label="初回来店日">
          <input
            className="input"
            value={form.first_visit_date}
            onChange={(e) => set("first_visit_date", e.target.value)}
            type="date"
          />
        </Field>
        <Field label="メモ・肌カルテ">
          <textarea
            className="input min-h-[80px] resize-none"
            value={form.memo}
            onChange={(e) => set("memo", e.target.value)}
            placeholder="アレルギー・肌質・施術上の注意など"
          />
        </Field>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-rose-500 text-white py-3 rounded-xl font-medium hover:bg-rose-600 disabled:opacity-60 transition-colors"
        >
          {loading ? "登録中..." : "登録する"}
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
  required,
  children,
}: {
  label: string
  hint?: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-stone-700">
        {label}
        {required && <span className="text-rose-400 ml-1">*</span>}
      </label>
      {hint && <p className="text-xs text-stone-400">{hint}</p>}
      {children}
    </div>
  )
}
