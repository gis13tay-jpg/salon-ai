"use client"

import { useState } from "react"

type Props = { slug: string; cancelToken: string }

export default function CancelUrlCopy({ slug, cancelToken }: Props) {
  const [copied, setCopied] = useState(false)
  const url = `${typeof window !== "undefined" ? window.location.origin : ""}/booking/${slug}/cancel/${cancelToken}`

  async function handleCopy() {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex items-center gap-2">
      <input
        readOnly
        value={url}
        className="flex-1 min-w-0 rounded-xl border border-[#E8E4DE] bg-[#FAFAF8] px-3 py-2.5 text-[12px] text-[#888888] focus:outline-none"
      />
      <button
        onClick={handleCopy}
        className={`flex-shrink-0 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${
          copied
            ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
            : "bg-[#FAF5DF] text-[#B89A20] border border-[rgba(212,175,55,0.40)] hover:bg-[#D4AF37] hover:text-white"
        }`}
      >
        {copied ? "コピー済み" : "コピー"}
      </button>
    </div>
  )
}
