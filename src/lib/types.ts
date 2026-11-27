export interface User {
  id: number
  user_no: string
  phone: string
  inviter_no: string | null
  province: string | null
  city: string | null
  county: string | null
  bank_name: string | null
  real_name: string | null
  bank_account: string | null
  qr_code_url: string | null
  wallet: string
  shared_quota: string
  points: string
  voucher: string
  role: 'user' | 'admin'
  status: number
  created_at: string
}

export interface AuthResult {
  token: string
  user: User
}

export interface RechargeSettings {
  walletEnabled: boolean
  bankName: string
  bankAccount: string
  qrCode: string
}

export interface AssetLog {
  id: number
  asset_type: 'wallet' | 'shared_quota' | 'points' | 'voucher'
  direction: number
  amount: string
  balance_after: string
  remark: string | null
  created_at: string
}

export interface TransferRecord {
  id: number
  from_user_id: number
  from_user_no: string
  to_user_id: number
  to_user_no: string
  type: 'wallet' | 'points'
  amount: string
  created_at: string
  from_phone?: string
  to_phone?: string
}

export interface Announcement {
  id: number
  title: string
  content?: string
  created_at: string
  status?: number
}

export interface SystemMessage {
  id: number
  title: string
  content?: string
  created_at: string
  is_read?: number
  status?: number
}

export interface Feedback {
  id: number
  user_id?: number
  user_no?: string
  phone?: string
  content: string
  reply: string | null
  status: number
  created_at: string
  replied_at: string | null
}

export interface ShopApplication {
  id: number
  user_id?: number
  user_no?: string
  real_name?: string | null
  phone?: string | null
  shop_name?: string | null
  category?: string | null
  reason?: string | null
  status: number
  remark: string | null
  created_at: string
  reviewed_at: string | null
}

export interface Product {
  id: number
  name: string
  description?: string | null
  image_url: string | null
  price: string
  stock: number
  status?: number
}

export interface CartItem {
  id: number
  product_id: number
  quantity: number
  name: string
  price: string
  image_url: string | null
  stock: number
  status: number
}

export interface OrderItem {
  product_name: string
  price: string
  quantity: number
}

export interface Order {
  id: number
  order_no: string
  user_id?: number
  user_no?: string
  total_amount: string
  status: number
  remark: string | null
  created_at: string
  updated_at: string | null
  items?: OrderItem[]
}

export interface RechargeOrder {
  id: number
  user_id: number
  user_no: string
  real_name: string | null
  amount: string
  phone: string
  proof_url?: string
  status: number
  submitted_at: string
  processed_at: string | null
}
