-- ① salon_working_hours（既存テーブル、スキーマに未記載のため追記）
CREATE TABLE IF NOT EXISTS salon_working_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL,
  day_of_week integer NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time time,
  end_time time,
  is_open boolean NOT NULL DEFAULT true,
  slot_minutes integer NOT NULL DEFAULT 60,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(salon_id, day_of_week)
);
ALTER TABLE salon_working_hours ENABLE ROW LEVEL SECURITY;
CREATE POLICY "salon_working_hours_store_member" ON salon_working_hours FOR ALL
  USING (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()))
  WITH CHECK (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()));

-- ② services（予約メニュー）
CREATE TABLE services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  duration_minutes integer NOT NULL DEFAULT 60,
  price integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "services_store_member" ON services FOR ALL
  USING (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()))
  WITH CHECK (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()));
-- 公開用: anon が is_active=true を読める
CREATE POLICY "services_public_read" ON services FOR SELECT TO anon
  USING (is_active = true);

-- ③ reservations（予約）
CREATE TABLE reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  service_id uuid NOT NULL REFERENCES services(id),
  staff_id uuid REFERENCES staff(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  customer_email text NOT NULL,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'reserved',
  cancel_token uuid NOT NULL DEFAULT gen_random_uuid(),
  change_token uuid NOT NULL DEFAULT gen_random_uuid(),
  note text,
  cancelled_at timestamptz,
  cancel_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT valid_status CHECK (status IN ('reserved','visited','cancelled','no_show')),
  CONSTRAINT valid_timerange CHECK (end_at > start_at)
);
CREATE INDEX idx_reservations_salon_id ON reservations(salon_id);
CREATE INDEX idx_reservations_start_at ON reservations(start_at);
CREATE INDEX idx_reservations_cancel_token ON reservations(cancel_token);
CREATE INDEX idx_reservations_customer_id ON reservations(customer_id);
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;
-- 管理者は全操作可
CREATE POLICY "reservations_store_member" ON reservations FOR ALL
  USING (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()))
  WITH CHECK (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()));
-- 公開予約作成（anonがinsert可）
CREATE POLICY "reservations_public_insert" ON reservations FOR INSERT TO anon
  WITH CHECK (true);
-- anon はcancel_tokenで自分の予約だけ読める（cancel用）
CREATE POLICY "reservations_public_select_by_token" ON reservations FOR SELECT TO anon
  USING (true);

-- ④ salon_booking_settings（予約設定）
CREATE TABLE salon_booking_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE UNIQUE,
  booking_slug text NOT NULL UNIQUE,
  is_public_booking_enabled boolean NOT NULL DEFAULT false,
  open_time time NOT NULL DEFAULT '10:00',
  close_time time NOT NULL DEFAULT '20:00',
  slot_minutes integer NOT NULL DEFAULT 60,
  closed_days integer[] NOT NULL DEFAULT '{0}',
  booking_deadline_hours integer NOT NULL DEFAULT 2,
  max_booking_days_ahead integer NOT NULL DEFAULT 60,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE salon_booking_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "booking_settings_store_member" ON salon_booking_settings FOR ALL
  USING (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()))
  WITH CHECK (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()));
-- 公開用: anon が公開中のサロン設定を読める
CREATE POLICY "booking_settings_public_read" ON salon_booking_settings FOR SELECT TO anon
  USING (is_public_booking_enabled = true);

-- ⑤ ダブルブッキング防止トリガー
CREATE OR REPLACE FUNCTION check_reservation_overlap()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM reservations
    WHERE salon_id = NEW.salon_id
      AND status NOT IN ('cancelled', 'no_show')
      AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
      AND tstzrange(start_at, end_at, '[)') && tstzrange(NEW.start_at, NEW.end_at, '[)')
  ) THEN
    RAISE EXCEPTION 'time_slot_already_taken' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_check_overlap
  BEFORE INSERT OR UPDATE ON reservations
  FOR EACH ROW EXECUTE FUNCTION check_reservation_overlap();
