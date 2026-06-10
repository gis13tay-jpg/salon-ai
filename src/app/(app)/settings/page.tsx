import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import { PageHeader } from "@/components/ui/Card"
import SettingsClient from "./SettingsClient"
import WorkingHoursSettings from "./WorkingHoursSettings"
import BookingSettingsClient from "./BookingSettingsClient"

async function getData(SALON_ID: string) {
  const supabase = await createSupabaseServer()
  const [customFields, visitCycles, staff] = await Promise.all([
    supabase.from("custom_fields").select("*").eq("salon_id", SALON_ID).order("sort_order"),
    supabase.from("visit_cycles").select("*").eq("salon_id", SALON_ID).order("sort_order"),
    supabase.from("staff").select("*").eq("salon_id", SALON_ID).order("created_at"),
  ])
  return {
    customFields: customFields.data ?? [],
    visitCycles: visitCycles.data ?? [],
    staff: staff.data ?? [],
  }
}

export default async function SettingsPage() {
  const SALON_ID = await requireStoreId()
  const data = await getData(SALON_ID)
  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader title="店舗設定" sub="営業時間・予約設定・カスタム項目・スタッフを管理します" />
      {/* ① 営業時間 */}
      <WorkingHoursSettings salonId={SALON_ID} />
      {/* ② オンライン予約設定 */}
      <BookingSettingsClient salonId={SALON_ID} />
      {/* ③ 既存設定 */}
      <SettingsClient {...data} salonId={SALON_ID} />
    </div>
  )
}
