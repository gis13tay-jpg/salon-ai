export type Customer = {
  id: string
  salon_id: string
  name: string
  name_kana: string | null
  phone: string | null
  birth_date: string | null
  visit_cycle_days: number | null
  memo: string | null
  first_visit_date: string | null
  created_at: string
}

export type Visit = {
  id: string
  salon_id: string
  customer_id: string
  staff_id: string | null
  visited_at: string
  treatment_menu: string
  treatment_price: number
  memo: string | null
  created_at: string
  staff?: Staff
}

export type Purchase = {
  id: string
  salon_id: string
  customer_id: string
  staff_id: string | null
  visit_id: string | null
  product_id: string | null
  product_name: string
  quantity: number
  unit_price: number
  purchased_at: string
  created_at: string
  staff?: Staff
}

export type Product = {
  id: string
  salon_id: string
  name: string
  default_price: number
  category: string | null
  is_active: boolean
  created_at: string
}

export type Staff = {
  id: string
  salon_id: string
  name: string
  is_active: boolean
  created_at: string
}

export type CustomerWithLastVisit = Customer & {
  last_visit_date: string | null
  next_visit_due: string | null
}
