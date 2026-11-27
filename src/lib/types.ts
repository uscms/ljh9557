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
