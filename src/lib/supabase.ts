import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://placeholder.supabase.co"
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "placeholder"

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export const SALON_ID = process.env.NEXT_PUBLIC_SALON_ID ?? "00000000-0000-0000-0000-000000000001"
