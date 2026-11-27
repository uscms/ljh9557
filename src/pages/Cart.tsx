import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import type { CartItem } from '../lib/types'

export default function Cart() {
  const navigate = useNavigate()
  const toast = useToast()
  const [items, setItems] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api.cart().then(setItems).catch(err => toast.error((err as Error).message)).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const changeQty = async (item: CartItem, delta: number) => {
    const qty = item.quantity + delta
    if (qty < 1) return
    try {
      await api.updateCart(item.id, qty)
      setItems(list => list.map(i => i.id === item.id ? { ...i, quantity: qty } : i))
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const remove = async (id: number) => {
    try {
      await api.removeCart(id)
      setItems(list => list.filter(i => i.id !== id))
      toast.success('已移除')
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const checkout = async () => {
    try {
      const res = await api.submitOrder()
      toast.success(res.message)
      navigate(`/orders/${res.id}`)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const total = items.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0)

  return (
    <Layout title="购物车">
      <div className="space-y-4">
        {loading ? (
          <p className="py-10 text-center text-sm text-slate-400">加载中…</p>
        ) : items.length ? (
          <>
            <div className="space-y-3">
              {items.map(item => (
                <div key={item.id} className="card flex gap-3">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.name} className="h-20 w-20 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">无图</div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-800">{item.name}</p>
                      <button type="button" onClick={() => remove(item.id)} className="shrink-0 text-xs text-slate-400">删除</button>
                    </div>
                    <p className="mt-1 text-sm font-bold text-rose-600">¥{Number(item.price).toFixed(2)}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-3 rounded-lg border border-slate-200 px-2">
                        <button type="button" onClick={() => changeQty(item, -1)} className="px-1 text-lg text-slate-500">−</button>
                        <span className="min-w-5 text-center text-sm">{item.quantity}</span>
                        <button type="button" onClick={() => changeQty(item, 1)} className="px-1 text-lg text-slate-500">+</button>
                      </div>
                      <p className="text-sm font-semibold text-slate-700">¥{(Number(item.price) * item.quantity).toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="card">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">合计</span>
                <span className="text-xl font-bold text-rose-600">¥{total.toFixed(2)}</span>
              </div>
              <p className="mt-2 text-xs text-slate-400">提交后订单状态为待付款，请联系管理员处理。</p>
              <button type="button" onClick={checkout} className="btn-primary mt-4">提交订单</button>
            </div>
          </>
        ) : (
          <div className="card py-12 text-center">
            <p className="text-sm text-slate-400">购物车是空的</p>
            <button type="button" onClick={() => navigate('/shop')} className="mt-4 rounded-xl bg-brand-600 px-6 py-2 text-sm text-white">去商城看看</button>
          </div>
        )}
      </div>
    </Layout>
  )
}
