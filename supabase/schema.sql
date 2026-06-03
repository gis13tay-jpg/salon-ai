-- ============================================================
-- AI店長アプリ — Supabase スキーマ
-- Supabase の SQL Editor に貼り付けて実行してください
-- ============================================================

-- スタッフ
CREATE TABLE staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL,
  name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 商品マスタ
CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL,
  name text NOT NULL,
  default_price integer NOT NULL DEFAULT 0,
  category text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 顧客
CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL,
  name text NOT NULL,
  name_kana text,
  phone text,
  birth_date date,
  visit_cycle_days integer DEFAULT 60,
  memo text,
  first_visit_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 来店・施術記録
CREATE TABLE visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  staff_id uuid REFERENCES staff(id) ON DELETE SET NULL,
  visited_at date NOT NULL,
  treatment_menu text NOT NULL,
  treatment_price integer NOT NULL DEFAULT 0,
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

-- インデックス
CREATE INDEX idx_visits_customer_id ON visits(customer_id);
CREATE INDEX idx_visits_visited_at ON visits(visited_at);
CREATE INDEX idx_visits_salon_id ON visits(salon_id);
CREATE INDEX idx_purchases_customer_id ON purchases(customer_id);
CREATE INDEX idx_purchases_purchased_at ON purchases(purchased_at);
CREATE INDEX idx_purchases_salon_id ON purchases(salon_id);
CREATE INDEX idx_customers_salon_id ON customers(salon_id);

-- RLS 有効化（SaaS化のため今から設定）
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;

-- MVP期間中は全アクセス許可（将来認証導入時にポリシーを入れ替える）
CREATE POLICY "allow_all_staff" ON staff FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_products" ON products FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_customers" ON customers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_visits" ON visits FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_purchases" ON purchases FOR ALL USING (true) WITH CHECK (true);

-- ============================================================
-- サンプルデータ（動作確認用）
-- ============================================================
DO $$
DECLARE
  salon_uuid uuid := '00000000-0000-0000-0000-000000000001';
  staff_a uuid := gen_random_uuid();
  staff_b uuid := gen_random_uuid();
  c1 uuid := gen_random_uuid();
  c2 uuid := gen_random_uuid();
  c3 uuid := gen_random_uuid();
  c4 uuid := gen_random_uuid();
  c5 uuid := gen_random_uuid();
  p1 uuid := gen_random_uuid();
  p2 uuid := gen_random_uuid();
  v1 uuid := gen_random_uuid();
  v2 uuid := gen_random_uuid();
  v3 uuid := gen_random_uuid();
BEGIN
  -- スタッフ
  INSERT INTO staff (id, salon_id, name) VALUES
    (staff_a, salon_uuid, '山田 あかり'),
    (staff_b, salon_uuid, '鈴木 みなみ');

  -- 商品
  INSERT INTO products (id, salon_id, name, default_price, category) VALUES
    (p1, salon_uuid, 'モイスチャーセラム', 8800, 'スキンケア'),
    (p2, salon_uuid, 'コラーゲンサプリ', 5500, 'サプリ');

  -- 顧客
  INSERT INTO customers (id, salon_id, name, name_kana, phone, visit_cycle_days, first_visit_date) VALUES
    (c1, salon_uuid, '佐藤 花子', 'サトウ ハナコ', '090-1111-2222', 30, '2024-01-15'),
    (c2, salon_uuid, '田中 美咲', 'タナカ ミサキ', '090-3333-4444', 60, '2024-03-10'),
    (c3, salon_uuid, '伊藤 さくら', 'イトウ サクラ', '090-5555-6666', 45, '2024-06-01'),
    (c4, salon_uuid, '渡辺 真由', 'ワタナベ マユ', '090-7777-8888', 60, '2024-09-20'),
    (c5, salon_uuid, '小林 えり', 'コバヤシ エリ', '090-9999-0000', 30, '2025-01-05');

  -- 来店記録
  INSERT INTO visits (id, salon_id, customer_id, staff_id, visited_at, treatment_menu, treatment_price) VALUES
    (v1, salon_uuid, c1, staff_a, '2026-05-10', 'フェイシャルコース', 12000),
    (v2, salon_uuid, c2, staff_b, '2026-04-05', 'ボディケアコース', 15000),
    (v3, salon_uuid, c3, staff_a, '2026-05-20', 'フェイシャル + 眉デザイン', 14000),
    (gen_random_uuid(), salon_uuid, c4, staff_b, '2026-03-15', 'フェイシャルコース', 12000),
    (gen_random_uuid(), salon_uuid, c5, staff_a, '2026-05-28', 'ボディケアコース', 15000);

  -- 物販購入記録
  INSERT INTO purchases (salon_id, customer_id, staff_id, visit_id, product_id, product_name, quantity, unit_price, purchased_at) VALUES
    (salon_uuid, c1, staff_a, v1, p1, 'モイスチャーセラム', 1, 8800, '2026-05-10'),
    (salon_uuid, c3, staff_a, v3, p2, 'コラーゲンサプリ', 2, 5500, '2026-05-20'),
    (salon_uuid, c5, staff_a, null, p1, 'モイスチャーセラム', 1, 8800, '2026-05-28');

  -- 先月データ（売上比較用）
  INSERT INTO visits (salon_id, customer_id, staff_id, visited_at, treatment_menu, treatment_price) VALUES
    (salon_uuid, c1, staff_a, '2026-04-12', 'フェイシャルコース', 12000),
    (salon_uuid, c2, staff_b, '2026-04-25', 'ボディケアコース', 15000);

  INSERT INTO purchases (salon_id, customer_id, staff_id, product_id, product_name, quantity, unit_price, purchased_at) VALUES
    (salon_uuid, c1, staff_a, p1, 'モイスチャーセラム', 1, 8800, '2026-04-12'),
    (salon_uuid, c2, staff_b, p2, 'コラーゲンサプリ', 1, 5500, '2026-04-25'),
    (salon_uuid, c3, staff_a, p1, 'モイスチャーセラム', 1, 8800, '2026-04-18');
END $$;
