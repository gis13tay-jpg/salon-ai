export type Customer = {
  id: string
  salon_id: string
  name: string
  name_kana: string | null
  phone: string | null
  email: string | null
  birth_date: string | null
  assigned_staff_id: string | null
  visit_cycle_days: number | null
  memo: string | null
  first_visit_date: string | null
  created_at: string
  staff?: Staff
}

export type Visit = {
  id: string
  salon_id: string
  customer_id: string
  staff_id: string | null
  visited_at: string
  treatment_menu: string
  treatment_price: number
  next_visit_date: string | null
  memo: string | null
  created_at: string
  staff?: Staff
  purchases?: Purchase[]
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
  category: string | null
  default_price: number
  cost: number
  stock: number
  memo: string | null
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

export type VisitCycle = {
  id: string
  salon_id: string
  menu_name: string
  cycle_days: number
  description: string | null
  sort_order: number
  created_at: string
}

export type CustomField = {
  id: string
  salon_id: string
  name: string
  field_type: "text" | "number" | "date" | "select" | "checkbox"
  options: string[] | null
  is_required: boolean
  sort_order: number
  created_at: string
}

export type CustomerCustomValue = {
  id: string
  customer_id: string
  field_id: string
  value: string | null
}
