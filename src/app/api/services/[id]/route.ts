import { NextRequest, NextResponse } from "next/server"
import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    const salonId = await requireStoreId()
    const { id } = await params
    const supabase = await createSupabaseServer()

    const { data, error } = await supabase
      .from("services")
      .select("*")
      .eq("id", id)
      .eq("salon_id", salonId)
      .single()

    if (error || !data) {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }

    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}

export async function PATCH(req: NextRequest, { params }: RouteContext) {
  try {
    const salonId = await requireStoreId()
    const { id } = await params
    const supabase = await createSupabaseServer()

    const body = await req.json()

    const { data, error } = await supabase
      .from("services")
      .update(body)
      .eq("id", id)
      .eq("salon_id", salonId)
      .select()
      .single()

    if (error || !data) {
      return NextResponse.json({ error: error?.message ?? "Update failed" }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  try {
    const salonId = await requireStoreId()
    const { id } = await params
    const supabase = await createSupabaseServer()

    const { error } = await supabase
      .from("services")
      .delete()
      .eq("id", id)
      .eq("salon_id", salonId)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}
