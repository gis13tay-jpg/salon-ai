import { NextRequest, NextResponse } from "next/server"
import { createSupabaseServer } from "@/lib/supabase/server"
import { calcAvailableSlots } from "@/lib/reservations"

type RouteContext = { params: Promise<{ slug: string }> }

export async function GET(req: NextRequest, { params }: RouteContext) {
  try {
    const { slug } = await params
    const { searchParams } = new URL(req.url)
    const date = searchParams.get("date")
    const serviceId = searchParams.get("service_id")

    if (!date || !serviceId) {
      return NextResponse.json({ error: "Missing required query params: date, service_id" }, { status: 400 })
    }

    // YYYY-MM-DD の簡易バリデーション
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: "Invalid date format. Use YYYY-MM-DD" }, { status: 400 })
    }

    const supabase = await createSupabaseServer()

    // slug で予約設定を検索
    const { data: settings, error: settingsError } = await supabase
      .from("salon_booking_settings")
      .select("*")
      .eq("booking_slug", slug)
      .single()

    if (settingsError || !settings) {
      return NextResponse.json({ error: "Salon not found" }, { status: 404 })
    }

    if (!settings.is_public_booking_enabled) {
      return NextResponse.json({ error: "Public booking is not enabled" }, { status: 403 })
    }

    // 曜日チェック
    const dayOfWeek = new Date(date).getDay()
    const closedDays: number[] = settings.closed_days ?? []
    if (closedDays.includes(dayOfWeek)) {
      return NextResponse.json({ closed: true, slots: [] })
    }

    // サービスの duration_minutes を取得
    const { data: service, error: serviceError } = await supabase
      .from("services")
      .select("duration_minutes")
      .eq("id", serviceId)
      .eq("salon_id", settings.salon_id)
      .single()

    if (serviceError || !service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 })
    }

    // その日の予約を取得
    const dayStart = `${date}T00:00:00.000Z`
    const dayEnd = `${date}T23:59:59.999Z`

    const { data: existingReservations, error: resError } = await supabase
      .from("reservations")
      .select("start_at, end_at, status")
      .eq("salon_id", settings.salon_id)
      .gte("start_at", dayStart)
      .lte("start_at", dayEnd)

    if (resError) {
      return NextResponse.json({ error: resError.message }, { status: 500 })
    }

    const slots = calcAvailableSlots({
      dateStr: date,
      openTime: settings.open_time,
      closeTime: settings.close_time,
      slotMinutes: settings.slot_minutes,
      durationMinutes: service.duration_minutes,
      existingReservations: existingReservations ?? [],
      deadlineHours: settings.booking_deadline_hours,
    })

    return NextResponse.json({ closed: false, slots })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
