import { NextRequest, NextResponse } from "next/server"
import { createSupabaseServer } from "@/lib/supabase/server"

/* ─── GET: 当月のチェックイン取得 ─────────────────── */
export async function GET() {
  const supabase = await createSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const month = new Date().toISOString().slice(0, 7) // YYYY-MM

  const { data } = await supabase
    .from("mind_check_ins")
    .select("*")
    .eq("user_id", user.id)
    .eq("month", month)
    .single()

  return NextResponse.json({ data: data ?? null })
}

/* ─── POST: 回答を保存してAI振り返りを生成 ──────── */
export async function POST(req: NextRequest) {
  const supabase = await createSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { answers } = body as { answers: Record<string, string> }

  if (!answers || typeof answers !== "object") {
    return NextResponse.json({ error: "answers is required" }, { status: 400 })
  }

  const month = new Date().toISOString().slice(0, 7)

  // Anthropic API で振り返りを生成
  let reflection = ""
  const apiKey = process.env.ANTHROPIC_API_KEY

  if (apiKey) {
    try {
      const prompt = buildReflectionPrompt(answers)
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-3-haiku-20240307",
          max_tokens: 600,
          messages: [{ role: "user", content: prompt }],
        }),
      })
      if (res.ok) {
        const json = await res.json()
        reflection = json.content?.[0]?.text ?? ""
      }
    } catch {
      // API失敗時は空のまま続行
    }
  } else {
    // モック振り返り
    reflection = generateMockReflection(answers)
  }

  // Upsert（同じ月は上書き）
  const { error } = await supabase
    .from("mind_check_ins")
    .upsert(
      { user_id: user.id, month, answers, reflection },
      { onConflict: "user_id,month" }
    )

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ reflection })
}

/* ─── ヘルパー ─────────────────────────────────── */
function buildReflectionPrompt(answers: Record<string, string>): string {
  const q = QUESTIONS
  const lines = q.map((question, i) => {
    const key = `q${i + 1}`
    return `Q: ${question}\nA: ${answers[key] ?? "（未回答）"}`
  }).join("\n\n")

  return `あなたはサロンオーナーの心強いパートナーAIです。
以下は今月のマインドチェックインの回答です。
回答者が一人で悩みを抱え込まず、前向きに仕事と向き合えるよう、
温かみのある丁寧な振り返りメッセージを200〜300字で書いてください。
アドバイスよりも「共感と承認」を優先してください。

${lines}`
}

function generateMockReflection(answers: Record<string, string>): string {
  const effort = answers.q2 || answers.q1 || ""
  if (effort.length > 0) {
    return `今月もサロンのためにご尽力いただき、ありがとうございます。お気持ちを正直に教えてくださったことが伝わりました。どんな状況でも、あなたがサロンと向き合い続けている姿勢は、きっとお客様にも届いています。次の月も、無理せず一歩ずつ進んでいきましょう。あなたのことを応援しています。`
  }
  return `今月もお疲れさまでした。チェックインをありがとうございます。自分の状態を振り返る時間を作ることは、とても大切なことです。来月も、自分のペースで丁寧に歩んでいきましょう。`
}

export const QUESTIONS = [
  "今月、サロンワークで一番やりがいを感じた瞬間はどんな時でしたか？",
  "今月、自分なりに頑張れたと思うことを教えてください。",
  "今月、難しかったこと・疲れたことはありましたか？",
  "来月、意識したいことや挑戦したいことはありますか？",
  "今の自分の心と体の状態を一言で表すとしたら？",
]
