import type {
  Announcement, AssetLog, CartItem, Feedback, Order, Product,
  RechargeOrder, RechargeSettings, ShopApplication, SystemMessage, TransferRecord,
} from './types'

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
  changeSecondaryPassword: (body: unknown) => request<{ message: string }>('/user/me/secondary-password', { method: 'PATCH', body: JSON.stringify(body) }),
  submitShopApplication: (body: unknown) => request<{ message: string }>('/user/shop-applications', { method: 'POST', body: JSON.stringify(body) }),
  shopApplications: (page: number) =>
    request<{ total: number; applications: ShopApplication[] }>(`/user/shop-applications?page=${page}`),

  announcements: (limit = 50) => request<Announcement[]>(`/content/announcements?limit=${limit}`),
  announcement: (id: number) => request<Announcement>(`/content/announcements/${id}`),
  messages: (page: number) =>
    request<{ total: number; unread: number; messages: SystemMessage[] }>(`/content/messages?page=${page}`),
  message: (id: number) => request<SystemMessage>(`/content/messages/${id}`),
  submitFeedback: (content: string) =>
    request<{ message: string }>('/content/feedbacks', { method: 'POST', body: JSON.stringify({ content }) }),
  feedbacks: (page: number) =>
    request<{ total: number; feedbacks: Feedback[] }>(`/content/feedbacks?page=${page}`),

  products: () => request<Product[]>('/shop/products'),
  cart: () => request<CartItem[]>('/shop/cart'),
  addCart: (productId: number, quantity: number) =>
    request<{ message: string }>('/shop/cart', { method: 'POST', body: JSON.stringify({ productId, quantity }) }),
  updateCart: (id: number, quantity: number) =>
    request<{ message: string }>(`/shop/cart/${id}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),
  removeCart: (id: number) => request<{ message: string }>(`/shop/cart/${id}`, { method: 'DELETE' }),
  submitOrder: () => request<{ message: string; id: number; orderNo: string }>('/shop/orders', { method: 'POST' }),
  orders: (status: string, page: number) =>
    request<{ total: number; orders: Order[] }>(`/shop/orders?status=${status}&page=${page}`),
  order: (id: number) => request<Order>(`/shop/orders/${id}`),

  adminAnnouncements: () => request<Announcement[]>('/admin/announcements'),
  adminSaveAnnouncement: (id: number | null, body: unknown) =>
    request<{ message: string }>(id ? `/admin/announcements/${id}` : '/admin/announcements', {
      method: id ? 'PUT' : 'POST', body: JSON.stringify(body),
    }),
  adminDeleteAnnouncement: (id: number) => request<{ message: string }>(`/admin/announcements/${id}`, { method: 'DELETE' }),
  adminMessages: () => request<{ messages: SystemMessage[]; readCount: number }>('/admin/messages'),
  adminSaveMessage: (id: number | null, body: unknown) =>
    request<{ message: string }>(id ? `/admin/messages/${id}` : '/admin/messages', {
      method: id ? 'PUT' : 'POST', body: JSON.stringify(body),
    }),
  adminDeleteMessage: (id: number) => request<{ message: string }>(`/admin/messages/${id}`, { method: 'DELETE' }),
  adminFeedbacks: (q: string, status: string, page: number) =>
    request<{ total: number; feedbacks: Feedback[] }>(`/admin/feedbacks?q=${encodeURIComponent(q)}&status=${status}&page=${page}`),
  adminReplyFeedback: (id: number, reply: string) =>
    request<{ message: string }>(`/admin/feedbacks/${id}`, { method: 'PATCH', body: JSON.stringify({ reply }) }),
  adminShopApplications: (q: string, status: string, page: number) =>
    request<{ total: number; applications: ShopApplication[] }>(`/admin/shop-applications?q=${encodeURIComponent(q)}&status=${status}&page=${page}`),
  adminReviewShopApplication: (id: number, status: number, remark: string) =>
    request<{ message: string }>(`/admin/shop-applications/${id}`, { method: 'PATCH', body: JSON.stringify({ status, remark }) }),
  adminProducts: () => request<Product[]>('/admin/products'),
  adminSaveProduct: (id: number | null, body: unknown) =>
    request<{ message: string }>(id ? `/admin/products/${id}` : '/admin/products', {
      method: id ? 'PUT' : 'POST', body: JSON.stringify(body),
    }),
  adminDeleteProduct: (id: number) => request<{ message: string }>(`/admin/products/${id}`, { method: 'DELETE' }),
  adminOrders: (q: string, status: string, page: number) =>
    request<{ total: number; orders: Order[] }>(`/admin/orders?q=${encodeURIComponent(q)}&status=${status}&page=${page}`),
  adminOrder: (id: number) => request<Order>(`/admin/orders/${id}`),
  adminUpdateOrder: (id: number, status: number, remark: string) =>
    request<{ message: string }>(`/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status, remark }) }),
}
