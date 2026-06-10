import type { Metadata, Viewport } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Salon Planner | あなたのサロン専属アドバイザー",
  description: "顧客カルテ・売上分析・AI改善提案 — サロンオーナーのための経営支援アプリ",
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className="h-full">
      <body className="h-full bg-[#F5F0EB]">
        {children}
      </body>
    </html>
  )
}
