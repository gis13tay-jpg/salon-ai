"use client"

import { useState, useEffect } from "react"
import { Sparkles, ChevronRight, Lock, RefreshCw, CheckCircle } from "lucide-react"

const QUESTIONS = [
  "今月、サロンワークで一番やりがいを感じた瞬間はどんな時でしたか？",
  "今月、自分なりに頑張れたと思うことを教えてください。",
  "今月、難しかったこと・疲れたことはありましたか？",
  "来月、意識したいことや挑戦したいことはありますか？",
  "今の自分の心と体の状態を一言で表すとしたら？",
]

type Step = "intro" | "questions" | "loading" | "result"

export default function AiPartnerClient() {
  const [step, setStep] = useState<Step>("intro")
  const [currentQ, setCurrentQ] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [reflection, setReflection] = useState("")
  const [error, setError] = useState("")
  const [existing, setExisting] = useState<{ reflection: string; answers: Record<string, string> } | null>(null)
  const [loadingExisting, setLoadingExisting] = useState(true)

  const monthLabel = (() => {
    const d = new Date()
    return `${d.getFullYear()}年${d.getMonth() + 1}月`
  })()

  useEffect(() => {
    fetch("/api/mind-checkin")
      .then(r => r.json())
      .then(({ data }) => {
        if (data) setExisting(data)
        setLoadingExisting(false)
      })
      .catch(() => setLoadingExisting(false))
  }, [])

  async function submitAnswers() {
    setStep("loading")
    setError("")
    try {
      const res = await fetch("/api/mind-checkin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "エラーが発生しました")
      setReflection(json.reflection)
      setStep("result")
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました")
      setStep("questions")
    }
  }

  // ── イントロ画面 ──────────────────────────────
  if (step === "intro") {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        {/* ヘッダー */}
        <div className="text-center pt-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#D4AF37] to-[#B89A20] mx-auto flex items-center justify-center shadow-[0_4px_24px_rgba(212,175,55,0.40)] mb-5">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <h1 className="font-mincho text-[26px] text-[#222222] tracking-[0.08em]">AIパートナー</h1>
          <p className="text-[14px] text-[#888888] mt-2">月に一度、心の状態を振り返りましょう</p>
        </div>

        {/* プライバシー説明 */}
        <div className="bg-[#FAF5DF] border border-[rgba(212,175,55,0.35)] rounded-2xl p-5">
          <div className="flex items-start gap-3">
            <Lock className="w-4 h-4 text-[#B89A20] flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[13px] font-semibold text-[#B89A20] mb-1">完全プライベートです</p>
              <p className="text-[12px] text-[#888888] leading-relaxed">
                このチェックインの内容はあなただけが閲覧できます。
                オーナーも他のスタッフも内容を見ることはできません。
              </p>
            </div>
          </div>
        </div>

        {/* 当月の既存データ */}
        {loadingExisting ? (
          <div className="text-center text-[13px] text-[#C8C0B8]">読み込み中...</div>
        ) : existing ? (
          <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="w-4 h-4 text-emerald-500" />
              <p className="text-[14px] font-semibold text-[#222222]">{monthLabel}のチェックイン済み</p>
            </div>
            <div className="bg-[#FAFAF8] rounded-xl p-4">
              <p className="text-[13px] text-[#555555] leading-relaxed whitespace-pre-wrap">{existing.reflection}</p>
            </div>
            <button
              onClick={() => {
                // 既存の回答を復元して再度開始
                setAnswers(existing.answers ?? {})
                setCurrentQ(0)
                setStep("questions")
              }}
              className="flex items-center gap-2 text-[13px] text-[#888888] hover:text-[#B89A20] transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              今月の内容を更新する
            </button>
          </div>
        ) : (
          <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-5">
            <p className="text-[14px] text-[#555555] mb-1">{monthLabel}のチェックイン</p>
            <p className="text-[13px] text-[#888888]">5つの質問に答えるだけです。所要時間は約3分。</p>
          </div>
        )}

        {!existing && (
          <button
            onClick={() => setStep("questions")}
            className="w-full bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white py-4 rounded-2xl font-semibold text-[16px] shadow-[0_4px_20px_rgba(212,175,55,0.35)] hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
          >
            チェックインを始める
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>
    )
  }

  // ── 質問画面 ──────────────────────────────────
  if (step === "questions") {
    const key = `q${currentQ + 1}`
    const isLast = currentQ === QUESTIONS.length - 1

    return (
      <div className="max-w-lg mx-auto space-y-6">
        {/* プログレス */}
        <div className="space-y-2">
          <div className="flex justify-between text-[12px] text-[#888888]">
            <span>{currentQ + 1} / {QUESTIONS.length}</span>
            <span>{monthLabel}</span>
          </div>
          <div className="h-1.5 bg-[#F0EDE8] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#D4AF37] to-[#B89A20] rounded-full transition-all duration-500"
              style={{ width: `${((currentQ + 1) / QUESTIONS.length) * 100}%` }}
            />
          </div>
        </div>

        {/* 質問カード */}
        <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-6 shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
          <p className="text-[11px] font-semibold tracking-[0.15em] uppercase text-[#D4AF37] mb-3">
            Question {currentQ + 1}
          </p>
          <p className="text-[18px] font-mincho text-[#222222] leading-relaxed mb-5">
            {QUESTIONS[currentQ]}
          </p>
          <textarea
            className="salon-input min-h-[120px] resize-none text-[15px]"
            placeholder="自由に書いてください"
            value={answers[key] ?? ""}
            onChange={e => setAnswers(a => ({ ...a, [key]: e.target.value }))}
            autoFocus
          />
        </div>

        {error && (
          <p className="text-[13px] text-rose-500 bg-rose-50 rounded-xl px-4 py-3">{error}</p>
        )}

        {/* ナビゲーション */}
        <div className="flex gap-3">
          {currentQ > 0 && (
            <button
              onClick={() => setCurrentQ(q => q - 1)}
              className="flex-1 py-3.5 rounded-2xl border border-[#E8E4DE] text-[#555555] text-[15px] font-medium hover:border-[#D4AF37] transition-all"
            >
              戻る
            </button>
          )}
          <button
            onClick={() => {
              if (isLast) {
                submitAnswers()
              } else {
                setCurrentQ(q => q + 1)
              }
            }}
            className="flex-1 bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white py-3.5 rounded-2xl font-semibold text-[15px] shadow-[0_2px_12px_rgba(212,175,55,0.35)] hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
          >
            {isLast ? "振り返りを生成する" : "次の質問へ"}
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    )
  }

  // ── ローディング ──────────────────────────────
  if (step === "loading") {
    return (
      <div className="max-w-lg mx-auto text-center py-20 space-y-5">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#D4AF37] to-[#B89A20] mx-auto flex items-center justify-center shadow-[0_4px_24px_rgba(212,175,55,0.40)] animate-pulse">
          <Sparkles className="w-7 h-7 text-white" />
        </div>
        <div>
          <p className="font-mincho text-[20px] text-[#222222]">振り返りを準備中...</p>
          <p className="text-[13px] text-[#888888] mt-2">AIパートナーがあなたへのメッセージを考えています</p>
        </div>
      </div>
    )
  }

  // ── 結果画面 ──────────────────────────────────
  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="text-center pt-4">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#D4AF37] to-[#B89A20] mx-auto flex items-center justify-center shadow-[0_4px_24px_rgba(212,175,55,0.40)] mb-4">
          <Sparkles className="w-7 h-7 text-white" />
        </div>
        <p className="font-mincho text-[22px] text-[#222222]">{monthLabel}の振り返り</p>
      </div>

      <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-6 shadow-[0_2px_20px_rgba(0,0,0,0.05)]">
        <p className="text-[11px] font-semibold tracking-[0.15em] uppercase text-[#D4AF37] mb-4">
          AIパートナーからのメッセージ
        </p>
        <p className="text-[15px] text-[#333333] leading-[1.9] whitespace-pre-wrap">{reflection}</p>
      </div>

      <div className="bg-[#FAF5DF] border border-[rgba(212,175,55,0.35)] rounded-2xl p-4">
        <div className="flex items-start gap-2">
          <Lock className="w-3.5 h-3.5 text-[#B89A20] flex-shrink-0 mt-0.5" />
          <p className="text-[12px] text-[#888888]">この内容はあなただけが閲覧できます。</p>
        </div>
      </div>

      <button
        onClick={() => {
          setStep("intro")
          setAnswers({})
          setCurrentQ(0)
          // 結果を表示するため既存データを更新
          setExisting({ reflection, answers })
        }}
        className="w-full py-3.5 rounded-2xl border border-[rgba(212,175,55,0.40)] text-[#B89A20] font-medium text-[15px] hover:bg-[#FAF5DF] transition-all"
      >
        トップに戻る
      </button>
    </div>
  )
}
