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
      .from("reservations")
      .select(`
        *,
        service:services(id, name, duration_minutes, price),
        customer:customers(id, name),
        staff:staff(id, name)
      `)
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

    // 現在の予約を確認
    const { data: current, error: fetchError } = await supabase
      .from("reservations")
      .select("id, salon_id, status, customer_id, service_id, start_at")
      .eq("id", id)
      .eq("salon_id", salonId)
      .single()

    if (fetchError || !current) {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }

    const updatePayload: Record<string, unknown> = {
      ...body,
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabase
      .from("reservations")
      .update(updatePayload)
      .eq("id", id)
      .eq("salon_id", salonId)
      .select()
      .single()

    if (error || !data) {
      return NextResponse.json({ error: error?.message ?? "Update failed" }, { status: 500 })
    }

    // status が visited に変更された場合、visits テーブルにレコードを挿入
    if (body.status === "visited" && current.status !== "visited") {
      const { error: visitError } = await supabase
        .from("visits")
        .insert({
          salon_id: salonId,
          customer_id: current.customer_id,
          reservation_id: id,
          service_id: current.service_id,
          visited_at: current.start_at,
        })

      if (visitError) {
        console.error("Failed to insert visit record:", visitError.message)
      }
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

    const { data, error } = await supabase
      .from("reservations")
      .update({
        status: "cancelled",
        cancelled_at: new Date().toISOString(),
        cancel_reason: "admin_cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("salon_id", salonId)
      .select("id")
      .single()

    if (error || !data) {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}
