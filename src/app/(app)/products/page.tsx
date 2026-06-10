import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"
import Link from "next/link"
import { Plus, Edit3, Package } from "lucide-react"
import { Card, PageHeader, EmptyState } from "@/components/ui/Card"

async function getProducts(SALON_ID: string) {
  const supabase = await createSupabaseServer()
  const { data } = await supabase
    .from("products")
    .select("*")
    .eq("salon_id", SALON_ID)
    .order("category")
    .order("name")
  return data ?? []
}

export default async function ProductsPage() {
  const SALON_ID = await requireStoreId()
  const products = await getProducts(SALON_ID)
  const active = products.filter(p => p.is_active)
  const categories = [...new Set(active.map(p => p.category ?? "未分類"))]

  return (
    <div className="space-y-5">
      <PageHeader
        title="商品管理"
        sub={`${active.length}商品登録済み`}
        action={
          <Link href="/products/new" className="flex items-center gap-1.5 bg-gradient-to-r from-amber-400 to-[#c9a96e] text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-sm">
            <Plus className="w-4 h-4" />
            商品追加
          </Link>
        }
      />

      {active.length === 0 ? (
        <Card><EmptyState message="商品がまだ登録されていません" /></Card>
      ) : (
        <div className="space-y-4">
          {categories.map(cat => (
            <div key={cat}>
              <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2 px-1">{cat}</p>
              <Card noPad>
                <div className="divide-y divide-[#fdf8f5]">
                  {active.filter(p => (p.category ?? "未分類") === cat).map(p => (
                    <div key={p.id} className="flex items-center px-5 py-4 gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#fdf6ec] flex items-center justify-center flex-shrink-0">
                        <Package className="w-4 h-4 text-[#c9a96e]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-stone-800">{p.name}</p>
                        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                          <span className="text-xs text-stone-500">定価：¥{p.default_price.toLocaleString()}</span>
                          <span className="text-xs text-stone-400">原価：¥{p.cost.toLocaleString()}</span>
                          <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${p.stock <= 3 ? "bg-red-50 text-red-400" : "bg-stone-50 text-stone-500"}`}>
                            在庫 {p.stock}個
                          </span>
                        </div>
                        {p.memo && <p className="text-[11px] text-stone-300 mt-0.5 truncate">{p.memo}</p>}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-bold text-stone-700">¥{p.default_price.toLocaleString()}</p>
                        <p className="text-[11px] text-emerald-500 mt-0.5">
                          粗利 ¥{(p.default_price - p.cost).toLocaleString()}
                        </p>
                      </div>
                      <Link href={`/products/${p.id}/edit`} className="ml-2 w-8 h-8 rounded-lg bg-stone-50 flex items-center justify-center text-stone-400 hover:text-stone-700 flex-shrink-0">
                        <Edit3 className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
