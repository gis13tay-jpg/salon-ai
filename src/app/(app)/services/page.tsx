import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import { Service } from "@/lib/reservations"
import { Card, PageHeader, EmptyState } from "@/components/ui/Card"
import Link from "next/link"
import { Plus, Edit3, Clock } from "lucide-react"

async function getServices(salonId: string): Promise<Service[]> {
  const supabase = await createSupabaseServer()
  const { data } = await supabase
    .from("services")
    .select("*")
    .eq("salon_id", salonId)
    .order("sort_order", { ascending: true })
  return (data ?? []) as Service[]
}

export default async function ServicesPage() {
  const salonId = await requireStoreId()
  const services = await getServices(salonId)

  return (
    <div className="space-y-5">
      <PageHeader
        title="サービス管理"
        sub={`${services.length}件登録`}
        action={
          <Link
            href="/services/new"
            className="flex items-center gap-1.5 bg-gradient-to-br from-[#D4AF37] to-[#B89A20] text-white px-4 py-2.5 rounded-xl font-semibold text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" />
            サービス追加
          </Link>
        }
      />

      {services.length === 0 ? (
        <Card>
          <EmptyState
            message="サービスがまだ登録されていません"
            sub="サービス追加ボタンからメニューを登録してください"
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {services.map((service) => (
            <Card key={service.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-[16px] font-semibold text-[#222222]">{service.name}</h3>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                        service.is_active
                          ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                          : "bg-[#F0EDE8] text-[#888888] border-[#E8E4DE]"
                      }`}
                    >
                      {service.is_active ? "公開中" : "非公開"}
                    </span>
                  </div>

                  {service.description && (
                    <p className="text-[13px] text-[#888888] mt-1 line-clamp-2">{service.description}</p>
                  )}

                  <div className="flex items-center gap-4 mt-2.5">
                    <span className="flex items-center gap-1 text-[13px] text-[#555555]">
                      <Clock className="w-3.5 h-3.5 text-[#C8C0B8]" />
                      {service.duration_minutes}分
                    </span>
                    <span className="text-[13px] font-semibold text-[#222222]">
                      ¥{service.price.toLocaleString()}
                    </span>
                  </div>
                </div>

                <Link
                  href={`/services/${service.id}/edit`}
                  className="flex items-center gap-1.5 text-[12px] text-[#888888] bg-[#F8F6F0] border border-[rgba(212,175,55,0.22)] px-3 py-1.5 rounded-lg hover:text-[#B89A20] hover:border-[#D4AF37] transition-colors flex-shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  編集
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
