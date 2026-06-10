-- ============================================================
-- AI店長アプリ v2 — Supabase スキーマ
-- ============================================================

-- ストア（サロン）
CREATE TABLE stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  owner_name text,
  phone text,
  address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ストアメンバー（ユーザーとストアの紐付け）
CREATE TABLE store_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'owner',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(store_id, user_id)
);

-- RLS: stores
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stores_member_select" ON stores FOR SELECT
  USING (id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()));
CREATE POLICY "stores_member_update" ON stores FOR UPDATE
  USING (id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid() AND role = 'owner'));
CREATE POLICY "stores_insert" ON stores FOR INSERT WITH CHECK (true);

-- RLS: store_members
ALTER TABLE store_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "store_members_select" ON store_members FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "store_members_insert" ON store_members FOR INSERT WITH CHECK (user_id = auth.uid());

-- スタッフ
CREATE TABLE staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL,
  name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 商品マスタ（原価・在庫追加）
CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL,
  name text NOT NULL,
  category text,
  default_price integer NOT NULL DEFAULT 0,
  cost integer NOT NULL DEFAULT 0,
  stock integer NOT NULL DEFAULT 0,
  memo text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 顧客（email・担当スタッフ追加）
CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL,
  name text NOT NULL,
  name_kana text,
  phone text,
  email text,
  birth_date date,
  assigned_staff_id uuid REFERENCES staff(id) ON DELETE SET NULL,
  visit_cycle_days integer DEFAULT 60,
  memo text,
  first_visit_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 来店・施術記録（次回来店予定追加）
CREATE TABLE visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  staff_id uuid REFERENCES staff(id) ON DELETE SET NULL,
  visited_at date NOT NULL,
  treatment_menu text NOT NULL,
  treatment_price integer NOT NULL DEFAULT 0,
  next_visit_date date,
  memo text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 物販購入記録
CREATE TABLE purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  staff_id uuid REFERENCES staff(id) ON DELETE SET NULL,
  visit_id uuid REFERENCES visits(id) ON DELETE SET NULL,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_price integer NOT NULL DEFAULT 0,
  purchased_at date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- メニュー別来店周期
CREATE TABLE visit_cycles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL,
  menu_name text NOT NULL,
  cycle_days integer NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- カスタム項目定義
CREATE TABLE custom_fields (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL,
  name text NOT NULL,
  field_type text NOT NULL DEFAULT 'text',  -- text/number/date/select/checkbox
  options jsonb,                              -- select用の選択肢配列
  is_required boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 顧客カスタム項目値
CREATE TABLE customer_custom_values (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  field_id uuid NOT NULL REFERENCES custom_fields(id) ON DELETE CASCADE,
  value text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(customer_id, field_id)
);

-- インデックス
CREATE INDEX idx_visits_customer_id ON visits(customer_id);
CREATE INDEX idx_visits_visited_at ON visits(visited_at);
CREATE INDEX idx_visits_salon_id ON visits(salon_id);
CREATE INDEX idx_purchases_customer_id ON purchases(customer_id);
CREATE INDEX idx_purchases_purchased_at ON purchases(purchased_at);
CREATE INDEX idx_purchases_salon_id ON purchases(salon_id);
CREATE INDEX idx_customers_salon_id ON customers(salon_id);
CREATE INDEX idx_custom_values_customer_id ON customer_custom_values(customer_id);

-- RLS
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE visit_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_custom_values ENABLE ROW LEVEL SECURITY;

-- 自分のstore_idのデータのみ操作可能なRLS
-- salon_id = store_id として利用
CREATE POLICY "staff_store_member" ON staff FOR ALL
  USING (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()))
  WITH CHECK (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()));

CREATE POLICY "products_store_member" ON products FOR ALL
  USING (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()))
  WITH CHECK (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()));

CREATE POLICY "customers_store_member" ON customers FOR ALL
  USING (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()))
  WITH CHECK (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()));

CREATE POLICY "visits_store_member" ON visits FOR ALL
  USING (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()))
  WITH CHECK (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()));

CREATE POLICY "purchases_store_member" ON purchases FOR ALL
  USING (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()))
  WITH CHECK (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()));

CREATE POLICY "visit_cycles_store_member" ON visit_cycles FOR ALL
  USING (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()))
  WITH CHECK (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()));

CREATE POLICY "custom_fields_store_member" ON custom_fields FOR ALL
  USING (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()))
  WITH CHECK (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()));

CREATE POLICY "custom_values_store_member" ON customer_custom_values FOR ALL
  USING (customer_id IN (SELECT id FROM customers WHERE salon_id IN (
    SELECT store_id FROM store_members WHERE user_id = auth.uid()
  )))
  WITH CHECK (customer_id IN (SELECT id FROM customers WHERE salon_id IN (
    SELECT store_id FROM store_members WHERE user_id = auth.uid()
  )));

-- オーナービジョン（サロンごとに1レコード）
CREATE TABLE owner_vision (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  vision_text text,
  goal_monthly_sales integer,
  goal_visit_count integer,
  priority_theme text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(salon_id)
);

ALTER TABLE owner_vision ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner_vision_store_member" ON owner_vision FOR ALL
  USING (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()))
  WITH CHECK (salon_id IN (SELECT store_id FROM store_members WHERE user_id = auth.uid()));

-- ============================================================
-- サンプルデータ
-- ============================================================
DO $$
DECLARE
  sid uuid := '00000000-0000-0000-0000-000000000001';
  staff_a uuid := gen_random_uuid();
  staff_b uuid := gen_random_uuid();
  c1 uuid := gen_random_uuid();
  c2 uuid := gen_random_uuid();
  c3 uuid := gen_random_uuid();
  c4 uuid := gen_random_uuid();
  c5 uuid := gen_random_uuid();
  p1 uuid := gen_random_uuid();
  p2 uuid := gen_random_uuid();
  p3 uuid := gen_random_uuid();
  v1 uuid := gen_random_uuid();
  v2 uuid := gen_random_uuid();
  v3 uuid := gen_random_uuid();
  cf1 uuid := gen_random_uuid();
  cf2 uuid := gen_random_uuid();
  cf3 uuid := gen_random_uuid();
BEGIN
  INSERT INTO staff (id, salon_id, name) VALUES
    (staff_a, sid, '山田 あかり'),
    (staff_b, sid, '鈴木 みなみ');

  INSERT INTO products (id, salon_id, name, category, default_price, cost, stock) VALUES
    (p1, sid, 'モイスチャーセラム', 'スキンケア', 8800, 3200, 12),
    (p2, sid, 'コラーゲンサプリ', 'サプリ', 5500, 1800, 8),
    (p3, sid, 'UVプロテクトクリーム', 'スキンケア', 6600, 2100, 15);

  INSERT INTO customers (id, salon_id, name, name_kana, phone, email, visit_cycle_days, first_visit_date, assigned_staff_id) VALUES
    (c1, sid, '佐藤 花子', 'サトウ ハナコ', '090-1111-2222', 'hanako@example.com', 30, '2024-01-15', staff_a),
    (c2, sid, '田中 美咲', 'タナカ ミサキ', '090-3333-4444', 'misaki@example.com', 60, '2024-03-10', staff_b),
    (c3, sid, '伊藤 さくら', 'イトウ サクラ', '090-5555-6666', null, 45, '2024-06-01', staff_a),
    (c4, sid, '渡辺 真由', 'ワタナベ マユ', '090-7777-8888', null, 60, '2024-09-20', staff_b),
    (c5, sid, '小林 えり', 'コバヤシ エリ', '090-9999-0000', null, 30, '2025-01-05', staff_a);

  INSERT INTO visits (id, salon_id, customer_id, staff_id, visited_at, treatment_menu, treatment_price, next_visit_date) VALUES
    (v1, sid, c1, staff_a, '2026-05-10', 'フェイシャルコース', 12000, '2026-06-10'),
    (v2, sid, c2, staff_b, '2026-04-05', 'ボディケアコース', 15000, '2026-06-05'),
    (v3, sid, c3, staff_a, '2026-05-20', 'フェイシャル + 眉デザイン', 14000, '2026-07-04'),
    (gen_random_uuid(), sid, c4, staff_b, '2026-03-15', 'フェイシャルコース', 12000, '2026-05-14'),
    (gen_random_uuid(), sid, c5, staff_a, '2026-05-28', 'ボディケアコース', 15000, '2026-06-27');

  INSERT INTO purchases (salon_id, customer_id, staff_id, visit_id, product_id, product_name, quantity, unit_price, purchased_at) VALUES
    (sid, c1, staff_a, v1, p1, 'モイスチャーセラム', 1, 8800, '2026-05-10'),
    (sid, c3, staff_a, v3, p2, 'コラーゲンサプリ', 2, 5500, '2026-05-20'),
    (sid, c5, staff_a, null, p1, 'モイスチャーセラム', 1, 8800, '2026-05-28');

  -- 先月データ
  INSERT INTO visits (salon_id, customer_id, staff_id, visited_at, treatment_menu, treatment_price) VALUES
    (sid, c1, staff_a, '2026-04-12', 'フェイシャルコース', 12000),
    (sid, c2, staff_b, '2026-04-25', 'ボディケアコース', 15000);

  INSERT INTO purchases (salon_id, customer_id, staff_id, product_id, product_name, quantity, unit_price, purchased_at) VALUES
    (sid, c1, staff_a, p1, 'モイスチャーセラム', 1, 8800, '2026-04-12'),
    (sid, c2, staff_b, p2, 'コラーゲンサプリ', 1, 5500, '2026-04-25'),
    (sid, c3, staff_a, p1, 'モイスチャーセラム', 1, 8800, '2026-04-18');

  -- 来店周期マスタ
  INSERT INTO visit_cycles (salon_id, menu_name, cycle_days, description, sort_order) VALUES
    (sid, 'フェイシャルコース', 30, '月1回が理想', 1),
    (sid, 'ボディケアコース', 45, '1.5ヶ月に1回', 2),
    (sid, '脱毛コース', 60, '2ヶ月に1回', 3),
    (sid, 'ホワイトニング', 21, '3週間に1回', 4);

  -- カスタム項目
  INSERT INTO custom_fields (id, salon_id, name, field_type, options, is_required, sort_order) VALUES
    (cf1, sid, '肌質', 'select', '["乾燥肌","普通肌","混合肌","脂性肌","敏感肌"]', false, 1),
    (cf2, sid, 'アレルギー', 'text', null, false, 2),
    (cf3, sid, 'NG施術', 'text', null, false, 3);

  -- カスタム項目値
  INSERT INTO customer_custom_values (customer_id, field_id, value) VALUES
    (c1, cf1, '乾燥肌'),
    (c1, cf2, 'ラテックスアレルギーあり'),
    (c2, cf1, '混合肌');
END $$;
