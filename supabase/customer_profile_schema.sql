-- =============================================
-- Phase 3: Customer カルテ 拡張フィールド
-- =============================================

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS skin_type       TEXT,          -- 乾燥肌 / 敏感肌 / 脂性肌 / 混合肌 / 普通肌
  ADD COLUMN IF NOT EXISTS skin_concerns   TEXT,          -- 肌の悩み（自由記入）
  ADD COLUMN IF NOT EXISTS constitution    TEXT,          -- 体質（敏感・アレルギー等）
  ADD COLUMN IF NOT EXISTS allergies       TEXT,          -- アレルギー情報
  ADD COLUMN IF NOT EXISTS used_products   TEXT,          -- 使用中の商品・化粧品
  ADD COLUMN IF NOT EXISTS family_info     TEXT,          -- 家族構成・家族の話題
  ADD COLUMN IF NOT EXISTS hobbies         TEXT,          -- 趣味・興味
  ADD COLUMN IF NOT EXISTS likes           TEXT,          -- 好き・お気に入り
  ADD COLUMN IF NOT EXISTS dislikes        TEXT,          -- 苦手なこと・嫌いなもの
  ADD COLUMN IF NOT EXISTS conversation_notes TEXT,       -- 会話メモ（カルテ）
  ADD COLUMN IF NOT EXISTS caution_notes   TEXT;          -- 注意事項（スタッフ向け）

-- =============================================
-- Phase 3: mind_check_ins テーブル
-- AIパートナー月次マインドチェックイン
-- 完全プライベート（本人のみ閲覧可）
-- =============================================

CREATE TABLE IF NOT EXISTS mind_check_ins (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month       TEXT NOT NULL,               -- 'YYYY-MM' 形式
  answers     JSONB NOT NULL DEFAULT '{}', -- { q1: "...", q2: "...", ... }
  reflection  TEXT,                        -- Anthropic APIからの振り返りテキスト
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, month)
);

-- updated_at 自動更新
CREATE OR REPLACE FUNCTION update_mind_check_ins_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER mind_check_ins_updated_at
  BEFORE UPDATE ON mind_check_ins
  FOR EACH ROW EXECUTE FUNCTION update_mind_check_ins_updated_at();

-- RLS 設定（厳格：本人のみ）
ALTER TABLE mind_check_ins ENABLE ROW LEVEL SECURITY;

-- 本人のみ参照可
CREATE POLICY "mind_check_ins_select_own"
  ON mind_check_ins FOR SELECT
  USING (user_id = auth.uid());

-- 本人のみ挿入可
CREATE POLICY "mind_check_ins_insert_own"
  ON mind_check_ins FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- 本人のみ更新可
CREATE POLICY "mind_check_ins_update_own"
  ON mind_check_ins FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- 本人のみ削除可
CREATE POLICY "mind_check_ins_delete_own"
  ON mind_check_ins FOR DELETE
  USING (user_id = auth.uid());
