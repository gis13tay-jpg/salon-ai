"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { PageHeader } from "@/components/ui/Card"
import Link from "next/link"
import { ArrowLeft, Trash2 } from "lucide-react"

const DURATION_PRESETS = [30, 60, 90, 120]

type FormState = {
  name: string
  description: string
  duration_minutes: string
  price: string
  is_active: boolean
}

export default function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const [id, setId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>({
    name: "",
    description: "",
    duration_minutes: "60",
    price: "",
    is_active: true,
  })

  useEffect(() => {
    params.then(({ id: resolvedId }) => {
      setId(resolvedId)
      fetch(`/api/services/${resolvedId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data) {
            setForm({
              name: data.name ?? "",
              description: data.description ?? "",
              duration_minutes: String(data.duration_minutes ?? 60),
              price: String(data.price ?? ""),
              is_active: data.is_active ?? true,
            })
          }
        })
        .catch(() => setError("データの取得に失敗しました"))
        .finally(() => setFetching(false))
    })
  }, [params])

  const set = (k: string, v: string | boolean) =>
    setForm((f) => ({ ...f, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!id) return
    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`/api/services/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          description: form.description || undefined,
          duration_minutes: parseInt(form.duration_minutes),
          price: form.price ? parseInt(form.price) : 0,
          is_active: form.is_active,
        }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body?.error ?? "保存に失敗しました")
      }

      router.push("/services")
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました")
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!id) return
    if (!confirm("このサービスを削除しますか？この操作は取り消せません。")) return
    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`/api/services/${id}`, { method: "DELETE" })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body?.error ?? "削除に失敗しました")
      }
      router.push("/services")
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました")
      setLoading(false)
    }
  }

  if (fetching) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-[#888888] text-sm">読み込み中...</p>
      </div>
    )
  }

  return (
    <div className="space-y-5 max-w-lg">
      <PageHeader
        title="サービス編集"
        back={
          <Link
            href="/services"
            className="w-8 h-8 rounded-full bg-white border border-[rgba(212,175,55,0.22)] flex items-center justify-center text-[#888888] hover:text-[#222222] transition-colors shadow-sm flex-shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-4">
        <section className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl shadow-[0_2px_16px_rgba(0,0,0,0.05)] p-5 space-y-4">
          <F label="サービス名 *">
            <input
              className="salon-input"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              required
            />
          </F>

          <F label="説明">
            <textarea
              className="salon-input min-h-[80px] resize-none"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </F>

          <F label="所要時間（分）">
            <div className="space-y-2">
              <div className="flex gap-2 flex-wrap">
                {DURATION_PRESETS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => set("duration_minutes", String(d))}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                      form.duration_minutes === String(d)
                        ? "bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white border-transparent"
                        : "bg-white border-[rgba(212,175,55,0.35)] text-[#555555] hover:border-[#D4AF37]"
                    }`}
                  >
                    {d}分
                  </button>
                ))}
              </div>
              <input
                className="salon-input"
                type="number"
                min="5"
                max="480"
                step="5"
                value={form.duration_minutes}
                onChange={(e) => set("duration_minutes", e.target.value)}
              />
            </div>
          </F>

          <F label="料金（円）">
            <input
              className="salon-input"
              type="number"
              min="0"
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
            />
          </F>

          <label className="flex items-center gap-3 cursor-pointer">
            <div className="relative">
              <input
                type="checkbox"
                className="sr-only"
                checked={form.is_active}
                onChange={(e) => set("is_active", e.target.checked)}
              />
              <div
                className={`w-10 h-6 rounded-full transition-colors ${
                  form.is_active ? "bg-gradient-to-br from-[#D4AF37] to-[#B89A20]" : "bg-[#E8E4DE]"
                }`}
              >
                <div
                  className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    form.is_active ? "translate-x-5" : "translate-x-1"
                  }`}
                />
              </div>
            </div>
            <span className="text-[14px] text-[#222222] font-medium">公開する（予約ページに表示）</span>
          </label>
        </section>

        {error && (
          <p className="text-sm text-rose-500 bg-rose-50 rounded-xl px-4 py-3">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white px-4 py-2.5 rounded-xl font-semibold text-sm shadow-sm disabled:opacity-50 transition-opacity"
        >
          {loading ? "保存中..." : "変更を保存する"}
        </button>
      </form>

      {/* 削除ボタン */}
      <button
        onClick={handleDelete}
        disabled={loading}
        className="w-full py-3 rounded-xl border border-rose-200 text-rose-500 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-rose-50 transition-colors disabled:opacity-50"
      >
        <Trash2 className="w-4 h-4" />
        このサービスを削除
      </button>
    </div>
  )
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[12px] font-medium text-[#555555]">{label}</label>
      {children}
    </div>
  )
}
