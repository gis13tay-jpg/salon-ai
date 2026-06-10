import { Suspense } from "react"
import NewSaleForm from "./NewSaleForm"

export default function NewSalePage() {
  return (
    <Suspense fallback={<div className="text-center py-12 text-stone-400 text-sm">読み込み中...</div>}>
      <NewSaleForm />
    </Suspense>
  )
}
