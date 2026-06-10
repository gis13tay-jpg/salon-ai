import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

const PUBLIC_PATHS = ["/login", "/register"]

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // APIルートはプロキシでリダイレクトせず、各ルートハンドラが認証を処理する
  if (pathname.startsWith("/api/")) {
    return NextResponse.next({ request })
  }

  const isPublicPath = PUBLIC_PATHS.some(p => pathname.startsWith(p))

  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // セッションリフレッシュ
  const { data: { user } } = await supabase.auth.getUser()

  // 未ログイン → ログインページへ（/setupも含む公開外ページ）
  if (!user && !isPublicPath) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  // ログイン済みで公開ページにいる場合 → ダッシュボードへ
  if (user && isPublicPath) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  // ログイン済みでstore未設定 → /setupへ（/setup自体は通す）
  if (user && !isPublicPath && pathname !== "/setup") {
    const { data: member } = await supabase
      .from("store_members")
      .select("store_id")
      .eq("user_id", user.id)
      .single()

    if (!member) {
      return NextResponse.redirect(new URL("/setup", request.url))
    }
  }

  return response
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
