import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import { PageHeader } from "@/components/ui/Card"
import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import AppointmentDetail from "./AppointmentDetail"

export default async function AppointmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const SALON_ID = await requireStoreId()
  const supabase = await createSupabaseServer()

  const { data } = await supabase
    .from("appointments")
    .select("*, customer:customers(id,name), staff:staff(id,name)")
    .eq("id", id)
    .eq("salon_id", SALON_ID)
    .single()

  if (!data) notFound()

  const [y, m] = data.appointment_date.split("-")

  return (
    <div className="max-w-xl space-y-6">
      <PageHeader
        title="予約詳細"
        sub={`${data.appointment_date} ${data.start_time?.slice(0,5) ?? ""}`}
        back={
          <Link href={`/calendar?y=${y}&m=${parseInt(m)}`}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-[#E8E4DE] hover:border-[#D4AF37] transition-colors">
            <ArrowLeft className="w-4 h-4 text-[#555555]" />
          </Link>
        }
      />
      <AppointmentDetail appointment={data} />
    </div>
  )
}
