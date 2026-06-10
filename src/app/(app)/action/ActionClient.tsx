"use client"

import { useState } from "react"
import Link from "next/link"
import { ActionTask, TaskType } from "@/lib/tasks"
import { generateMessage } from "@/lib/messages"
import {
  Copy, Check, MessageSquare, User,
  AlertTriangle, Calendar, ShoppingBag, ArrowRight,
} from "lucide-react"

const TYPE_ICONS: Record<TaskType, React.ReactNode> = {
  follow_up:      <AlertTriangle className="w-4 h-4" />,
  next_visit:     <Calendar className="w-4 h-4" />,
  product_suggest: <ShoppingBag className="w-4 h-4" />,
}

const TYPE_COLORS: Record<TaskType, string> = {
  follow_up:       "text-rose-600 bg-rose-50 border-rose-100",
  next_visit:      "text-amber-600 bg-amber-50 border-amber-100",
  product_suggest: "text-[#6050A0] bg-[#F3F0FB] border-[#D0C8EC]",
}

const TYPE_LABELS: Record<TaskType, string> = {
  follow_up:       "フォロー",
  next_visit:      "来店確認",
  product_suggest: "物販提案",
}

type Props = { tasks: ActionTask[] }

export default function ActionClient({ tasks }: Props) {
  const [filter, setFilter] = useState<"all" | TaskType>("all")

  const filtered = filter === "all"
    ? tasks
    : tasks.filter(t => t.type === filter)

  const typeKeys: TaskType[] = ["follow_up", "next_visit", "product_suggest"]

  return (
    <div className="space-y-5">
      {/* フィルター */}
      <div className="flex items-center gap-2 flex-wrap">
        {[{ key: "all", label: "すべて" },
          ...typeKeys.map(k => ({ key: k, label: TYPE_LABELS[k] }))
        ].map(opt => (
          <button key={opt.key}
            onClick={() => setFilter(opt.key as typeof filter)}
            className={`px-4 py-2 rounded-xl text-[14px] font-semibold border transition-all min-h-[40px] ${
              filter === opt.key
                ? "bg-[#FAF5DF] border-[rgba(212,175,55,0.50)] text-[#B89A20]"
                : "border-[#E8E4DE] text-[#555555] hover:border-[#D4AF37] bg-white"
            }`}>
            {opt.label}
            {opt.key !== "all" && (
              <span className="ml-2 text-[12px] opacity-60">
                {tasks.filter(t => t.type === opt.key).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl p-12 text-center">
          <p className="text-[15px] text-[#888888]">
            今日のアクションはありません。データが蓄積されると表示されます。
          </p>
        </div>
      )}

      {/* タスクリスト */}
      <div className="space-y-4">
        {filtered.map((task, idx) => (
          <ActionCard key={task.id} task={task} index={idx + 1} />
        ))}
      </div>
    </div>
  )
}

/* ─── タスクカード ──────────────────────────────── */
function ActionCard({ task, index }: { task: ActionTask; index: number }) {
  const [messageOpen, setMessageOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const message = generateMessage(task.meta.scenario, {
    customerName: task.customerName,
    daysSince:    task.meta.daysSince,
    avgCycleDays: task.meta.avgCycleDays,
    overdueDays:  task.meta.overdueDays,
  })

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* noop */ }
  }

  return (
    <div className="bg-white border border-[rgba(212,175,55,0.22)] rounded-2xl overflow-hidden shadow-[0_2px_16px_rgba(0,0,0,0.05)]">
      <div className="p-5">
        {/* ヘッダー行 */}
        <div className="flex items-start gap-3">
          {/* 番号 */}
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white text-[14px] font-bold flex items-center justify-center flex-shrink-0 shadow-sm">
            {index}
          </div>
          <div className="flex-1 min-w-0">
            {/* タスク名 */}
            <p className="text-[16px] font-semibold text-[#222222]">{task.label}</p>
            {/* 説明 */}
            <p className="text-[13px] text-[#888888] mt-0.5">{task.description}</p>
          </div>
          {/* タイプバッジ */}
          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border flex-shrink-0 ${TYPE_COLORS[task.type]}`}>
            {TYPE_LABELS[task.type]}
          </span>
        </div>

        {/* アクションボタン */}
        <div className="flex items-center gap-2 mt-4">
          <button
            onClick={() => setMessageOpen(o => !o)}
            className="flex items-center gap-2 text-[14px] font-semibold bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white px-4 py-2.5 rounded-xl shadow-[0_2px_8px_rgba(212,175,55,0.30)] hover:-translate-y-0.5 transition-all min-h-[42px]"
          >
            <MessageSquare className="w-4 h-4" />
            {task.actionLabel}
          </button>
          <Link href={`/customers/${task.customerId}`}
            className="flex items-center gap-1.5 text-[14px] text-[#555555] border border-[#E8E4DE] px-3 py-2.5 rounded-xl hover:border-[#D4AF37] hover:text-[#B89A20] transition-all min-h-[42px] bg-white">
            <User className="w-3.5 h-3.5" />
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
