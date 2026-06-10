import { NextRequest, NextResponse } from "next/server"
import { createSupabaseServer } from "@/lib/supabase/server"
import { requireStoreId } from "@/lib/auth"

export async function GET(_req: NextRequest) {
  try {
    const salonId = await requireStoreId()
    const supabase = await createSupabaseServer()

    const { data, error } = await supabase
      .from("reservations")
      .select(`
        *,
        service:services(id, name, duration_minutes, price),
        customer:customers(id, name),
        staff:staff(id, name)
      `)
      .eq("salon_id", salonId)
      .order("start_at", { ascending: false })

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
    const body = await req.json()
    const {
      salon_id,
      service_id,
      customer_name,
      customer_phone,
      customer_email,
      start_at,
      end_at,
      note,
    } = body as {
      salon_id: string
      service_id: string
      customer_name: string
      customer_phone: string
      customer_email: string
      start_at: string
      end_at: string
      note?: string
    }

    if (!salon_id || !service_id || !customer_name || !customer_phone || !customer_email || !start_at || !end_at) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const supabase = await createSupabaseServer()

    // 予約設定の確認
    const { data: settings, error: settingsError } = await supabase
      .from("salon_booking_settings")
      .select("is_public_booking_enabled")
      .eq("salon_id", salon_id)
      .single()

    if (settingsError || !settings) {
      return NextResponse.json({ error: "Salon not found" }, { status: 404 })
    }

    if (!settings.is_public_booking_enabled) {
      return NextResponse.json({ error: "Public booking is not enabled for this salon" }, { status: 403 })
    }

    // 重複チェック
    const { data: overlapping, error: overlapError } = await supabase
      .from("reservations")
      .select("id")
      .eq("salon_id", salon_id)
      .not("status", "in", '("cancelled","no_show")')
      .lt("start_at", end_at)
      .gt("end_at", start_at)
      .limit(1)

    if (overlapError) {
      return NextResponse.json({ error: overlapError.message }, { status: 500 })
    }

    if (overlapping && overlapping.length > 0) {
      return NextResponse.json({ error: "Time slot is already taken" }, { status: 409 })
    }

    // 予約INSERT
    const { data: reservation, error: insertError } = await supabase
      .from("reservations")
      .insert({
        salon_id,
        service_id,
        customer_name,
        customer_phone,
        customer_email,
        start_at,
        end_at,
        note: note ?? null,
        status: "reserved",
      })
      .select("id, cancel_token, start_at, end_at, customer_name")
      .single()

    if (insertError || !reservation) {
      if (insertError?.message?.includes("time_slot_already_taken")) {
        return NextResponse.json({ error: "Time slot is already taken" }, { status: 409 })
      }
      return NextResponse.json({ error: insertError?.message ?? "Insert failed" }, { status: 500 })
    }

    // 既存顧客検索
    const { data: existingCustomer } = await supabase
      .from("customers")
      .select("id")
      .eq("salon_id", salon_id)
      .eq("phone", customer_phone)
      .single()

    let customerId: string

    if (existingCustomer) {
      customerId = existingCustomer.id
    } else {
      // 新規顧客作成
      const { data: newCustomer, error: customerError } = await supabase
        .from("customers")
        .insert({
          salon_id,
          name: customer_name,
          phone: customer_phone,
          email: customer_email,
        })
        .select("id")
        .single()

      if (customerError || !newCustomer) {
        // 顧客作成失敗は致命的ではないため、ログのみ
        console.error("Failed to create customer:", customerError?.message)
        customerId = ""
      } else {
        customerId = newCustomer.id
      }
    }

    // 予約に customer_id をセット
    if (customerId) {
      await supabase
        .from("reservations")
        .update({ customer_id: customerId })
        .eq("id", reservation.id)
    }

    // サービス情報取得
    const { data: service } = await supabase
      .from("services")
      .select("name, price")
      .eq("id", service_id)
      .single()

    return NextResponse.json(
      {
        id: reservation.id,
        cancel_token: reservation.cancel_token,
        start_at: reservation.start_at,
        end_at: reservation.end_at,
        customer_name: reservation.customer_name,
        service: service ? { name: service.name, price: service.price } : null,
      },
      { status: 201 }
    )
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
