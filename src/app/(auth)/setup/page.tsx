"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createSupabaseClient } from "@/lib/supabase/client"
import { Sparkles, Store, User, Phone, MapPin, CheckCircle } from "lucide-react"

export default function SetupPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    name: "",
    owner_name: "",
    phone: "",
    address: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    setLoading(true)
    setError("")

    const supabase = createSupabaseClient()

    // create_store_with_owner RPC でストア作成 + store_members登録を1回で行う
    const { data, error: rpcError } = await supabase.rpc("create_store_with_owner", {
      p_name:       form.name,
      p_owner_name: form.owner_name  || null,
      p_phone:      form.phone       || null,
      p_address:    form.address     || null,
    })

    if (rpcError || !data) {
      if (rpcError?.message?.includes("already exists")) {
        setError("このアカウントにはすでにサロンが登録されています。")
      } else {
        setError("サロン情報の登録に失敗しました: " + (rpcError?.message ?? "不明なエラー"))
      }
      setLoading(false)
      return
    }

    // ダッシュボードへ
    router.push("/")
    router.refresh()
  }

  return (
    <div className="w-full max-w-md">
      {/* ロゴ */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-[#f4a7b4] to-[#e8697a] shadow-lg mb-4">
          <Sparkles className="w-7 h-7 text-white" />
        </div>
        <h1 className="text-2xl font-bold text-stone-800">AI 店長</h1>
        <p className="text-sm text-stone-400 mt-1">サロン情報を登録してスタートしましょう</p>
      </div>

      <div className="bg-white rounded-3xl border border-[#f3ede8] shadow-[0_4px_24px_rgba(0,0,0,0.06)] p-8 space-y-6">
        {/* ステップ表示 */}
        <div className="flex items-center gap-2">
          <CompletedStep label="1" text="アカウント" />
          <div className="flex-1 h-px bg-[#f4a7b4]" />
          <StepDot active label="2" text="サロン情報" />
          <div className="flex-1 h-px bg-[#f3ede8]" />
          <StepDot label="3" text="完了" />
        </div>

        <div>
          <h2 className="text-lg font-bold text-stone-800">サロン情報の登録</h2>
          <p className="text-xs text-stone-400 mt-0.5">あなたのサロン専用の管理画面を作成します</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-500">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-500">サロン名 *</label>
            <div className="relative">
              <Store className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-300" />
              <input
                className="salon-input pl-10"
                value={form.name}
                onChange={e => set("name", e.target.value)}
                placeholder="〇〇エステサロン"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-500">オーナー名</label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-300" />
              <input
                className="salon-input pl-10"
                value={form.owner_name}
                onChange={e => set("owner_name", e.target.value)}
                placeholder="山田 花子"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-500">電話番号（任意）</label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-300" />
                <input
                  className="salon-input pl-10"
                  value={form.phone}
                  onChange={e => set("phone", e.target.value)}
                  placeholder="03-1234-5678"
                  type="tel"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-500">住所（任意）</label>
              <div className="relative">
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-300" />
                <input
                  className="salon-input pl-10"
                  value={form.address}
                  onChange={e => set("address", e.target.value)}
                  placeholder="東京都..."
                />
              </div>
            </div>
          </div>

          {/* プレビュー */}
          {form.name && (
            <div className="bg-gradient-to-br from-[#fdf0f2] to-[#fde8f0] rounded-2xl border border-[#f9d5d5] p-4">
              <p className="text-[11px] text-stone-400 mb-2">登録するサロン</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#f4a7b4] to-[#e8697a] flex items-center justify-center text-white font-bold shadow-sm">
                  {form.name.slice(0, 1)}
                </div>
                <div>
                  <p className="font-bold text-stone-800 text-sm">{form.name}</p>
                  {form.owner_name && <p className="text-xs text-stone-400">オーナー：{form.owner_name}</p>}
                </div>
              </div>
            </div>
          )}

          <button type="submit" disabled={loading || !form.name.trim()} className="btn-primary">
            {loading ? "作成中..." : "サロンを登録してスタート →"}
          </button>
        </form>
      </div>

      <div className="mt-6 bg-[#fdf6ec] rounded-2xl border border-amber-100 p-4">
        <div className="flex items-start gap-3">
          <CheckCircle className="w-4 h-4 text-[#c9a96e] flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-stone-700">このサロンの管理者になります</p>
            <p className="text-xs text-stone-400 mt-0.5">
              登録後、顧客・スタッフ・商品・売上データはこのサロン専用で管理されます。
              他のユーザーからはアクセスできません。
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function StepDot({ label, text, active }: { label: string; text: string; active?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
        active
          ? "bg-gradient-to-br from-[#f4a7b4] to-[#e8697a] text-white shadow-sm"
          : "bg-[#f3ede8] text-stone-400"
      }`}>
        {label}
      </div>
      <span className={`text-[10px] whitespace-nowrap ${active ? "text-[#e8697a] font-medium" : "text-stone-300"}`}>
        {text}
      </span>
    </div>
  )
}

function CompletedStep({ label, text }: { label: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-500 flex items-center justify-center">
        <CheckCircle className="w-4 h-4" />
      </div>
      <span className="text-[10px] whitespace-nowrap text-emerald-400 font-medium">{text}</span>
    </div>
  )
}
