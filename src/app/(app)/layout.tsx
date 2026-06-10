import Sidebar from "@/components/Sidebar"
import BottomNav from "@/components/BottomNav"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-full flex">
      <Sidebar />
      <main className="flex-1 overflow-y-auto pb-20 md:pb-8 px-4 py-5 md:px-8 md:py-8">
        <div className="max-w-5xl mx-auto">
          {children}
        </div>
      </main>
      <BottomNav />
    </div>
  )
}
