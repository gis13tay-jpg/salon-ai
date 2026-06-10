"use client"

import { useState } from "react"
import Link from "next/link"
import {
  ChurnRisk, ChurnLevel,
  CHURN_LEVEL_LABELS, CHURN_LEVEL_COLORS, CHURN_LEVEL_DOT,
} from "@/lib/churn"
import { generateMessage, MessageScenario } from "@/lib/messages"
import { Copy, Check, MessageSquare, ChevronDown, ChevronUp, User } from "lucide-react"

type Props = { risks: ChurnRisk[] }

const FILTER_OPTIONS: { key: "all" | ChurnLevel; label: string; color: string }[] = [
  { key: "all",        label: "全員",        color: "text-[#555555]" },
  { key: "high_danger",label: "緊急フォロー", color: "text-rose-600" },
  { key: "danger",     label: "フォロー推奨", color: "text-orange-600" },
  { key: "caution",    label: "要観察",       color: "text-amber-600" },
]

export default function ChurnRiskClient({ risks }: Props) {
  const [filter, setFilter] = useState<"all" | ChurnLevel>("all")

  const filtered = filter === "all"
    ? risks
    : risks.filter(r => r.level === filter)

  const counts = {
    all:        risks.length,
    high_danger: risks.filter(r => r.level === "high_danger").length,
    danger:      risks.filter(r => r.level === "danger").length,
    caution:     risks.filter(r => r.level === "caution").length,
  }

  return (
    <div className="space-y-5">
      {/* フィルタータブ */}
      <div className="flex items-center gap-2 flex-wrap">
        {FILTER_OPTIONS.map(opt => (
          <button key={opt.key}
            onClick={() => setFilter(opt.key)}
            className={`px-4 py-2 rounded-xl text-[14px] font-semibold border transition-all min-h-[40px] ${
              filter === opt.key
                ? "bg-[#FAF5DF] border-[rgba(212,175,55,0.50)] text-[#B89A20]"
                : "border-[#E8E4DE] text-[#555555] hover:border-[#D4AF37] bg-white"
            }`}>
            {opt.label}
            <span className={`ml-2 text-[12px] ${opt.color}`}>
              {counts[opt.key]}
            </span>
          </button>
        ))}
      </div>

      {/* 結果なし */}
      {filtered.length === 0 && (
        <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-12 text-center">
          <p className="text-[15px] text-[#888888]">
            {filter === "all"
              ? "離脱危険顧客は現在いません。データが蓄積されると表示されます。"
              : `「${FILTER_OPTIONS.find(o => o.key === filter)?.label}」の顧客はいません。`}
          </p>
        </div>
      )}

      {/* 顧客カードリスト */}
      <div className="space-y-4">
        {filtered.map(risk => (
          <ChurnCard key={risk.customerId} risk={risk} />
        ))}
      </div>
    </div>
  )
}

/* ─── 顧客カード ──────────────────────────────── */
function ChurnCard({ risk }: { risk: ChurnRisk }) {
  const [messageOpen, setMessageOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const scenario: MessageScenario =
    risk.level === "high_danger" ? "long_absence" : "regular_follow"

  const message = generateMessage(scenario, {
    customerName: risk.customerName,
    daysSince:    risk.daysSince,
    avgCycleDays: risk.avgCycleDays,
    overdueDays:  risk.overdueDays,
  })

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // フォールバック: テキストエリア選択
    }
  }

  // Progress bar width（最大 200% で表示）
  const barWidth = Math.min(100, Math.round((risk.riskPct / 200) * 100))

  return (
    <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl overflow-hidden shadow-[0_2px_16px_rgba(0,0,0,0.05)]">
      {/* カードヘッダー */}
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* アバター */}
            <div className="w-11 h-11 rounded-full bg-[#FAF5DF] border border-[rgba(212,175,55,0.30)] flex items-center justify-center flex-shrink-0">
              <span className="font-mincho text-[16px] text-[#B89A20] font-semibold">
                {risk.customerName.slice(0, 1)}
              </span>
            </div>
            <div>
              <p className="text-[17px] font-semibold text-[#222222]">{risk.customerName} 様</p>
              <p className="text-[12px] text-[#888888] mt-0.5">
                累計来店 {risk.visitCount}回
              </p>
            </div>
          </div>
          {/* 危険度バッジ */}
          <span className={`text-[12px] font-bold px-3 py-1.5 rounded-full border flex-shrink-0 ${CHURN_LEVEL_COLORS[risk.level]}`}>
            {CHURN_LEVEL_LABELS[risk.level]}  {risk.riskPct}%
          </span>
        </div>

        {/* 数値グリッド */}
        <div className="grid grid-cols-3 gap-3 mt-4">
          <MetricCell label="最終来店" value={`${risk.daysSince}日前`} />
          <MetricCell label="平均周期" value={`${risk.avgCycleDays}日`} />
          <MetricCell
            label="超過日数"
            value={`${risk.overdueDays}日`}
            highlight={risk.overdueDays > 0}
          />
        </div>

        {/* 危険度バー */}
        <div className="mt-4">
          <div className="flex justify-between text-[11px] text-[#888888] mb-1.5">
            <span>危険度</span>
            <span className={`font-semibold ${
              risk.level === "high_danger" ? "text-rose-600" :
              risk.level === "danger" ? "text-orange-600" : "text-amber-600"
            }`}>{risk.riskPct}%</span>
          </div>
          <div className="h-2 bg-[#F0EDE8] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                risk.level === "high_danger" ? "bg-rose-400" :
                risk.level === "danger"      ? "bg-orange-400" : "bg-amber-400"
              }`}
              style={{ width: `${barWidth}%` }}
            />
          </div>
          {/* AIコメント */}
          <p className="text-[13px] text-[#555555] mt-2 leading-relaxed">
            {risk.level === "high_danger" &&
              `通常周期を${risk.overdueDays}日超過しています。早急にフォローアップをおすすめします。`}
            {risk.level === "danger" &&
              `通常周期を${risk.overdueDays}日超過しています。再来店フォローをおすすめします。`}
            {risk.level === "caution" &&
              `来店周期に差し掛かっています。次回予約の確認をおすすめします。`}
          </p>
        </div>

        {/* アクションボタン */}
        <div className="flex items-center gap-2 mt-4">
          <button
            onClick={() => setMessageOpen(o => !o)}
            className="flex items-center gap-2 text-[14px] font-semibold bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white px-4 py-2.5 rounded-xl shadow-[0_2px_8px_rgba(212,175,55,0.30)] hover:-translate-y-0.5 transition-all min-h-[42px]"
          >
            <MessageSquare className="w-4 h-4" />
            フォローメッセージ作成
          </button>
          <Link href={`/customers/${risk.customerId}`}
            className="flex items-center gap-2 text-[14px] text-[#555555] border border-[#E8E4DE] px-4 py-2.5 rounded-xl hover:border-[#D4AF37] hover:text-[#B89A20] transition-all min-h-[42px] bg-white">
            <User className="w-4 h-4" />
            カルテ
          </Link>
        </div>
      </div>

      {/* メッセージパネル */}
      {messageOpen && (
        <div className="border-t border-[#E8E4DE] bg-[#FAFAF8] px-5 py-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[12px] font-semibold tracking-[0.12em] uppercase text-[#888888]">
              フォローメッセージ（テンプレート）
            </p>
            <button
              onClick={handleCopy}
              className={`flex items-center gap-1.5 text-[13px] font-semibold px-3 py-1.5 rounded-xl border transition-all ${
                copied
                  ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                  : "border-[#E8E4DE] bg-white text-[#555555] hover:border-[#D4AF37] hover:text-[#B89A20]"
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "コピーしました" : "コピー"}
            </button>
          </div>
          <pre className="text-[14px] text-[#222222] leading-relaxed whitespace-pre-wrap font-sans bg-white border border-[rgba(212,175,55,0.22)] rounded-xl p-4 select-all">
            {message}
          </pre>
          <p className="text-[12px] text-[#C8C0B8] mt-2">
            ※ テンプレートです。送信前に内容をご確認・調整ください。
          </p>
        </div>
      )}
    </div>
  )
}

function MetricCell({ label, value, highlight = false }: {
  label: string; value: string; highlight?: boolean
}) {
  return (
    <div className="bg-[#FAFAF8] rounded-xl p-3 text-center">
      <p className="text-[11px] text-[#888888] tracking-wide mb-1">{label}</p>
      <p className={`text-[15px] font-bold ${highlight ? "text-rose-600" : "text-[#222222]"}`}>
        {value}
      </p>
    </div>
  )
}
