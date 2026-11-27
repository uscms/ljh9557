import type { AssetLog, RechargeOrder, RechargeSettings, TransferRecord } from './types'

const API_BASE = '/api'

function getToken() {
  return localStorage.getItem('token')
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.message || '请求失败')
  return data as T
}

export const api = {
  register: (body: unknown) => request<{ token: string; user: unknown }>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: unknown) => request<{ token: string; user: unknown }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request<unknown>('/user/me'),
  updateProfile: (body: unknown) => request<unknown>('/user/me', { method: 'PATCH', body: JSON.stringify(body) }),
  changePassword: (body: unknown) => request<{ message: string }>('/user/me/password', { method: 'PATCH', body: JSON.stringify(body) }),
  adminUsers: (q: string, page: number) => request<{ total: number; users: unknown[] }>(`/admin/users?q=${encodeURIComponent(q)}&page=${page}`),
  adminUpdate: (id: number, body: unknown) => request<unknown>(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  adminResetPassword: (id: number, body: unknown) => request<{ message: string }>(`/admin/users/${id}/reset-password`, { method: 'POST', body: JSON.stringify(body) }),
  adminLogs: () => request<unknown[]>('/admin/logs'),
  agreement: () => request<{ content: string }>('/settings/agreement'),
  saveAgreement: (content: string) => request<{ message: string }>('/settings/agreement', { method: 'PUT', body: JSON.stringify({ content }) }),
  rechargeSettings: () => request<RechargeSettings>('/settings/recharge'),
  saveRechargeSettings: (body: RechargeSettings) => request<{ message: string }>('/settings/recharge', { method: 'PUT', body: JSON.stringify(body) }),
  submitRecharge: (body: unknown) => request<{ message: string; id: number }>('/recharge', { method: 'POST', body: JSON.stringify(body) }),
  adminRecharges: (q: string, status: string, page: number) =>
    request<{ total: number; orders: RechargeOrder[] }>(`/admin/recharges?q=${encodeURIComponent(q)}&status=${status}&page=${page}`),
  adminRechargeDetail: (id: number) => request<RechargeOrder>(`/admin/recharges/${id}`),
  adminHandleRecharge: (id: number, status: number) =>
    request<{ message: string }>(`/admin/recharges/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  submitTransfer: (body: unknown) => request<{ message: string; balance: string }>('/transfer', { method: 'POST', body: JSON.stringify(body) }),
  adminTransfers: (q: string, type: string, page: number) =>
    request<{ total: number; transfers: TransferRecord[] }>(`/admin/transfers?q=${encodeURIComponent(q)}&type=${type}&page=${page}`),
  assetLogs: (type: string, page: number) =>
    request<{ total: number; logs: AssetLog[] }>(`/user/asset-logs?type=${type}&page=${page}`),
}
