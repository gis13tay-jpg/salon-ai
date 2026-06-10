import { Suspense } from "react"
import { requireStoreId } from "@/lib/auth"
import { PageHeader } from "@/components/ui/Card"
import { Card } from "@/components/ui/Card"
import NewAppointmentForm from "./NewAppointmentForm"

export default async function NewAppointmentPage() {
  const SALON_ID = await requireStoreId()
  return (
    <div className="max-w-xl space-y-6">
      <PageHeader title="予約を追加" sub="新しい予約を登録します" />
      <Card>
        <Suspense fallback={<div className="text-[14px] text-[#888888] py-8 text-center">読み込み中...</div>}>
          <NewAppointmentForm salonId={SALON_ID} />
        </Suspense>
      </Card>
    </div>
  )
}
