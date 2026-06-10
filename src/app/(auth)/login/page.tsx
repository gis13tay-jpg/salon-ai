"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { createSupabaseClient } from "@/lib/supabase/client"
import { Mail, Lock, Eye, EyeOff } from "lucide-react"

export default function LoginPage() {
  const router = useRouter()
  const [form, setForm] = useState({ email: "", password: "" })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [showPass, setShowPass] = useState(false)

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")
    const supabase = createSupabaseClient()
    const { error } = await supabase.auth.signInWithPassword({
      email: form.email,
      password: form.password,
    })
    if (error) {
      setError("メールアドレスまたはパスワードが正しくありません")
      setLoading(false)
      return
    }
    router.push("/")
    router.refresh()
  }

  return (
    <div className="w-full max-w-[420px] mx-auto">

      {/* ── ブランドヘッダー ── */}
      <div className="text-center mb-12">
        {/* ゴールドライン */}
        <div className="w-16 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mb-8 opacity-70" />
        {/* ブランド名 */}
        <h1 className="font-mincho text-[36px] text-[#222222] tracking-[0.22em] leading-none">
          Salon Planner
        </h1>
        <p className="text-[13px] text-[#D4AF37] mt-3 tracking-[0.20em]">
          あなたのサロン専属アドバイザー
        </p>
        {/* ゴールドライン */}
        <div className="w-16 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mt-8 opacity-50" />
      </div>

      {/* ── ログインカード ── */}
      <div className="bg-white rounded-2xl border border-[rgba(212,175,55,0.25)] shadow-[0_4px_40px_rgba(0,0,0,0.08)] px-10 py-10">

        {/* 見出し */}
        <div className="mb-8">
          <span className="gold-bar" />
          <h2 className="font-mincho text-[24px] text-[#222222] tracking-[0.1em]">
            ログイン
          </h2>
          <p className="text-[14px] text-[#888888] mt-1.5">
            サロンアカウントにサインイン
          </p>
        </div>

        {/* ── Google ログイン ── */}
        <div className="mb-6">
          <button
            type="button"
            onClick={() => {
              const supabase = createSupabaseClient()
              supabase.auth.signInWithOAuth({
                provider: "google",
                options: { redirectTo: `${window.location.origin}/auth/callback` },
              })
            }}
            className="w-full flex items-center justify-center gap-3 py-3.5 rounded-xl border border-[#E8E4DE] bg-white text-[15px] text-[#222222] font-medium hover:bg-[#FAFAF8] hover:border-[#C8C0B8] transition-all shadow-[0_1px_4px_rgba(0,0,0,0.06)]"
          >
            {/* Google SVG icon */}
            <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              <path fill="none" d="M0 0h48v48H0z"/>
            </svg>
            Googleでログイン
          </button>

          {/* 区切り線 */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-[#E8E4DE]" />
            <span className="text-[12px] text-[#C8C0B8] tracking-widest uppercase">または</span>
            <div className="flex-1 h-px bg-[#E8E4DE]" />
          </div>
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
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[#C8C0B8]" style={{ width: 18, height: 18 }} />
              <input
                className="salon-input pl-12"
                type="email"
                value={form.email}
                onChange={e => set("email", e.target.value)}
                placeholder="salon@example.com"
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[12px] font-semibold tracking-[0.14em] uppercase text-[#555555]">
              パスワード
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C8C0B8]" style={{ width: 18, height: 18 }} />
              <input
                className="salon-input pl-12 pr-12"
                type={showPass ? "text" : "password"}
                value={form.password}
                onChange={e => set("password", e.target.value)}
                placeholder="パスワード"
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPass(s => !s)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#C8C0B8] hover:text-[#888888] transition-colors"
              >
                {showPass
                  ? <EyeOff style={{ width: 18, height: 18 }} />
                  : <Eye style={{ width: 18, height: 18 }} />}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? "サインイン中..." : "ログイン"}
            </button>
          </div>
        </form>

        <div className="mt-8 pt-7 border-t border-[#E8E4DE] text-center">
          <p className="text-[15px] text-[#888888]">
            アカウントをお持ちでない方は{" "}
            <Link href="/register" className="text-[#B89A20] font-semibold hover:opacity-70 transition-opacity">
              新規登録
            </Link>
          </p>
        </div>
      </div>

      <p className="text-center text-[11px] text-[#C8C0B8] mt-8 tracking-widest uppercase">
        © 2026 Salon Planner
      </p>
    </div>
  )
}
