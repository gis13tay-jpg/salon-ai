import { NextRequest, NextResponse } from "next/server"
import { createSupabaseServer } from "@/lib/supabase/server"

type RouteContext = { params: Promise<{ token: string }> }

export async function POST(_req: NextRequest, { params }: RouteContext) {
  try {
    const { token } = await params
    const supabase = await createSupabaseServer()

    // cancel_token で予約を検索
    const { data: reservation, error: fetchError } = await supabase
      .from("reservations")
      .select("id, status")
      .eq("cancel_token", token)
      .single()

    if (fetchError || !reservation) {
      return NextResponse.json({ error: "Reservation not found" }, { status: 404 })
    }

    if (reservation.status !== "reserved") {
      return NextResponse.json(
        { error: "This reservation cannot be cancelled" },
        { status: 400 }
      )
    }

    const { error: updateError } = await supabase
      .from("reservations")
      .update({
        status: "cancelled",
        cancelled_at: new Date().toISOString(),
        cancel_reason: "customer_requested",
        updated_at: new Date().toISOString(),
      })
      .eq("id", reservation.id)

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
