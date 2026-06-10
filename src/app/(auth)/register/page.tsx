"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { createSupabaseClient } from "@/lib/supabase/client"
import { Mail, Lock, Eye, EyeOff, Check } from "lucide-react"

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ email: "", password: "", confirm: "" })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [showPass, setShowPass] = useState(false)

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))
  const passwordOk = form.password.length >= 8
  const passwordMatch = form.password === form.confirm && form.confirm.length > 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (!passwordOk) { setError("パスワードは8文字以上で設定してください"); return }
    if (!passwordMatch) { setError("パスワードが一致しません"); return }

    setLoading(true)
    const supabase = createSupabaseClient()
    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { emailRedirectTo: `${location.origin}/setup` },
    })
    if (error) {
      setError(error.message.includes("already registered")
        ? "このメールアドレスはすでに登録されています"
        : "登録に失敗しました。もう一度お試しください")
      setLoading(false)
      return
    }
    router.push("/setup")
    router.refresh()
  }

  return (
    <div className="w-full max-w-[420px] mx-auto">

      {/* ── ブランドヘッダー ── */}
      <div className="text-center mb-12">
        <div className="w-16 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mb-8 opacity-70" />
        <h1 className="font-mincho text-[36px] text-[#222222] tracking-[0.22em] leading-none">
          Salon Planner
        </h1>
        <p className="text-[13px] text-[#D4AF37] mt-3 tracking-[0.20em]">
          あなたのサロン専属アドバイザー
        </p>
        <div className="w-16 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mt-8 opacity-50" />
      </div>

      {/* ── 登録カード ── */}
      <div className="bg-white rounded-2xl border border-[rgba(212,175,55,0.25)] shadow-[0_4px_40px_rgba(0,0,0,0.08)] px-10 py-10">

        <div className="mb-8">
          <span className="gold-bar" />
          <h2 className="font-mincho text-[24px] text-[#222222] tracking-[0.1em]">新規登録</h2>
          <p className="text-[14px] text-[#888888] mt-1.5">まずはアカウントを作成してください</p>
        </div>

        {/* ステップインジケーター */}
        <div className="flex items-center gap-2 mb-8">
          <StepDot num="1" label="アカウント" active />
          <div className="flex-1 h-px bg-[#E8E4DE]" />
          <StepDot num="2" label="サロン情報" />
          <div className="flex-1 h-px bg-[#E8E4DE]" />
          <StepDot num="3" label="完了" />
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-100 rounded-xl px-5 py-4 text-[15px] text-rose-600 mb-7 leading-relaxed">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555]">
              メールアドレス
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C8C0B8]" style={{ width: 18, height: 18 }} />
              <input className="salon-input pl-12" type="email"
                value={form.email} onChange={e => set("email", e.target.value)}
                placeholder="salon@example.com" required autoComplete="email" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555]">
              パスワード（8文字以上）
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C8C0B8]" style={{ width: 18, height: 18 }} />
              <input className="salon-input pl-12 pr-12" type={showPass ? "text" : "password"}
                value={form.password} onChange={e => set("password", e.target.value)}
                placeholder="パスワードを設定" required autoComplete="new-password" />
              <button type="button" onClick={() => setShowPass(s => !s)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#C8C0B8] hover:text-[#888888] transition-colors">
                {showPass ? <EyeOff style={{ width: 18, height: 18 }} /> : <Eye style={{ width: 18, height: 18 }} />}
              </button>
            </div>
            {form.password.length > 0 && (
              <p className={`text-[13px] flex items-center gap-2 ${passwordOk ? "text-emerald-600" : "text-amber-500"}`}>
                <Check style={{ width: 14, height: 14 }} />
                {passwordOk ? "8文字以上 — OK" : "8文字以上必要です"}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555]">
              パスワード確認
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C8C0B8]" style={{ width: 18, height: 18 }} />
              <input className="salon-input pl-12" type={showPass ? "text" : "password"}
                value={form.confirm} onChange={e => set("confirm", e.target.value)}
                placeholder="もう一度入力" required autoComplete="new-password" />
            </div>
            {form.confirm.length > 0 && (
              <p className={`text-[13px] flex items-center gap-2 ${passwordMatch ? "text-emerald-600" : "text-rose-500"}`}>
                <Check style={{ width: 14, height: 14 }} />
                {passwordMatch ? "パスワードが一致しています" : "パスワードが一致しません"}
              </p>
            )}
          </div>

          <div className="pt-2">
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? "登録中..." : "アカウントを作成する"}
            </button>
          </div>
        </form>

        <div className="mt-8 pt-7 border-t border-[#E8E4DE] text-center">
          <p className="text-[15px] text-[#888888]">
            すでにアカウントをお持ちの方は{" "}
            <Link href="/login" className="text-[#B89A20] font-semibold hover:opacity-70 transition-opacity">
              ログイン
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

function StepDot({ num, label, active }: { num: string; label: string; active?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold border-2 transition-all ${
        active
          ? "border-[#D4AF37] bg-[#D4AF37] text-white"
          : "border-[#E8E4DE] bg-white text-[#C8C0B8]"
      }`}>
        {num}
      </div>
      <span className={`text-[11px] tracking-wide whitespace-nowrap ${
        active ? "text-[#B89A20] font-semibold" : "text-[#C8C0B8]"
      }`}>{label}</span>
    </div>
  )
}
