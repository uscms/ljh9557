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
