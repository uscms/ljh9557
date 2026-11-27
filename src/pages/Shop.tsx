import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import type { Product } from '../lib/types'

export default function Shop() {
  const navigate = useNavigate()
  const toast = useToast()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.products().then(setProducts).catch(err => toast.error((err as Error).message)).finally(() => setLoading(false))
  }, [])

  const add = async (p: Product) => {
    try {
      const res = await api.addCart(p.id, 1)
      toast.success(res.message)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <Layout title="商城">
      <div className="space-y-4">
        <button type="button" onClick={() => navigate('/cart')} className="flex w-full items-center justify-between rounded-2xl bg-brand-600 px-4 py-3 text-white">
          <span className="font-semibold">购物车</span>
          <span className="text-sm">去查看 ›</span>
        </button>
        {loading ? (
          <p className="py-10 text-center text-sm text-slate-400">加载中…</p>
        ) : products.length ? (
          <div className="grid grid-cols-2 gap-3">
            {products.map(p => (
              <div key={p.id} className="card overflow-hidden p-0">
                {p.image_url ? (
                  <img src={p.image_url} alt={p.name} className="h-32 w-full object-cover" />
                ) : (
                  <div className="flex h-32 items-center justify-center bg-slate-100 text-xs text-slate-400">暂无图片</div>
                )}
                <div className="p-3">
                  <p className="truncate text-sm font-semibold text-slate-800">{p.name}</p>
                  <p className="mt-1 text-lg font-bold text-rose-600">¥{Number(p.price).toFixed(2)}</p>
                  <p className="mt-0.5 text-xs text-slate-400">库存 {p.stock}</p>
                  <button
                    type="button"
                    onClick={() => add(p)}
                    disabled={p.stock <= 0}
                    className="mt-2 w-full rounded-lg bg-brand-600 py-2 text-xs font-medium text-white active:bg-brand-700 disabled:opacity-40"
                  >
                    {p.stock > 0 ? '加入购物车' : '已售罄'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card py-12 text-center text-sm text-slate-400">暂无上架商品</div>
        )}
      </div>
    </Layout>
  )
}
