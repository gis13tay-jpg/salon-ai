import { cache } from "react"
import { createSupabaseServer } from "./supabase/server"
import { redirect } from "next/navigation"

export type Store = {
  id: string
  name: string
  owner_name: string | null
  phone: string | null
  address: string | null
  created_at: string
}

/** 現在ログイン中のユーザーを返す（なければnull） */
export const getCurrentUser = cache(async () => {
  const supabase = await createSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  return user
})

/** ログイン中ユーザーのstore_idを返す（なければnull） */
export const getStoreId = cache(async (): Promise<string | null> => {
  const supabase = await createSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from("store_members")
    .select("store_id")
    .eq("user_id", user.id)
    .single()

  return data?.store_id ?? null
})

/** 認証 + store_id が必要なページで使う。なければリダイレクト */
export async function requireStoreId(): Promise<string> {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const storeId = await getStoreId()
  if (!storeId) redirect("/setup")

  return storeId
}

/** 現在のストア情報を取得 */
export const getStore = cache(async (): Promise<Store | null> => {
  const storeId = await getStoreId()
  if (!storeId) return null

  const supabase = await createSupabaseServer()
  const { data } = await supabase
    .from("stores")
    .select("*")
    .eq("id", storeId)
    .single()

  return data
})
