import { NextRequest, NextResponse } from "next/server"
import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"

export async function GET(_req: NextRequest) {
  try {
    const salonId = await requireStoreId()
    const supabase = await createSupabaseServer()

    const { data, error } = await supabase
      .from("services")
      .select("*")
      .eq("salon_id", salonId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const salonId = await requireStoreId()
    const supabase = await createSupabaseServer()

    const body = await req.json()
    const {
      name,
      description,
      duration_minutes,
      price,
      is_active,
      sort_order,
    } = body as {
      name: string
      description?: string
      duration_minutes?: number
      price?: number
      is_active?: boolean
      sort_order?: number
    }

    if (!name) {
      return NextResponse.json({ error: "name is required" }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("services")
      .insert({
        salon_id: salonId,
        name,
        description: description ?? null,
        duration_minutes: duration_minutes ?? 60,
        price: price ?? 0,
        is_active: is_active ?? true,
        sort_order: sort_order ?? 0,
      })
      .select()
      .single()

    if (error || !data) {
      return NextResponse.json({ error: error?.message ?? "Insert failed" }, { status: 500 })
    }

    return NextResponse.json(data, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}
