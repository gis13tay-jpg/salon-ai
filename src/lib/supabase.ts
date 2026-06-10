// 後方互換エクスポート（既存のクライアントコンポーネントが参照）
export { createSupabaseClient as createClient } from "./supabase/client"
import { createSupabaseClient } from "./supabase/client"
export const supabase = createSupabaseClient()

// MVP固定値（認証導入後は getStoreId() を使う）
export const SALON_ID = process.env.NEXT_PUBLIC_SALON_ID ?? "00000000-0000-0000-0000-000000000001"
