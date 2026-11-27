import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import type { Order } from '../lib/types'

const statusText = ['待付款', '已付款', '已发货', '已完成', '已取消']

export default function Orders() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [orders, setOrders] = useState<Order[]>([])
  const [detail, setDetail] = useState<Order | null>(null)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    if (id) {
      api.order(Number(id)).then(setDetail).catch(err => toast.error((err as Error).message))
      return
    }
    api.orders(status, page).then(res => { setOrders(res.orders); setTotal(res.total) }).catch(err => toast.error((err as Error).message))
  }, [id, status, page])

  if (id) {
    if (!detail) return <Layout title="订单详情"><p className="py-10 text-center text-sm text-slate-400">加载中…</p></Layout>
    return (
      <Layout title="订单详情">
        <div className="space-y-4">
          <div className="card">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">订单号</p>
              <p className="break-all text-right text-xs font-medium text-slate-700">{detail.order_no}</p>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <p className="text-sm text-slate-500">状态</p>
              <p className="text-sm font-semibold text-brand-600">{statusText[detail.status] || '未知'}</p>
            </div>
            <p className="mt-3 text-xs text-slate-400">提交时间 {new Date(detail.created_at).toLocaleString('zh-CN')}</p>
          </div>
          <div className="card">
            <p className="mb-3 font-semibold text-slate-700">商品明细</p>
            <div className="space-y-3">
              {(detail.items || []).map((item, i) => (
                <div key={i} className="flex items-center justify-between gap-3">
                  <p className="min-w-0 flex-1 truncate text-sm text-slate-700">{item.product_name} × {item.quantity}</p>
                  <p className="shrink-0 text-sm font-semibold text-slate-800">¥{(Number(item.price) * item.quantity).toFixed(2)}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-sm text-slate-500">合计</span>
              <span className="text-lg font-bold text-rose-600">¥{Number(detail.total_amount).toFixed(2)}</span>
            </div>
          </div>
          {detail.remark && <div className="card text-sm text-slate-600">备注：{detail.remark}</div>}
          <button type="button" onClick={() => navigate('/orders')} className="w-full rounded-xl border border-slate-200 bg-white py-3 text-sm text-slate-600">返回订单列表</button>
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="我的订单">
      <div className="space-y-4">
        <div className="flex gap-2 overflow-x-auto">
          {[['', '全部'], ['0', '待付款'], ['1', '已付款'], ['2', '已发货'], ['3', '已完成'], ['4', '已取消']].map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => { setStatus(v); setPage(1) }}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-sm ${status === v ? 'bg-brand-600 text-white' : 'bg-white text-slate-600'}`}
            >
              {label}
            </button>
          ))}
        </div>
        {orders.length ? (
          <div className="space-y-3">
            {orders.map(o => (
              <button key={o.id} type="button" onClick={() => navigate(`/orders/${o.id}`)} className="card w-full text-left">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs text-slate-400">{o.order_no}</p>
                  <p className="shrink-0 text-xs font-semibold text-brand-600">{statusText[o.status] || '未知'}</p>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <p className="text-xs text-slate-400">{new Date(o.created_at).toLocaleString('zh-CN')}</p>
                  <p className="text-lg font-bold text-rose-600">¥{Number(o.total_amount).toFixed(2)}</p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="card py-12 text-center text-sm text-slate-400">暂无订单</div>
        )}
        {total > 20 && (
          <div className="flex items-center justify-center gap-4 text-sm">
            <button type="button" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">上一页</button>
            <span className="text-slate-500">{page} / {Math.ceil(total / 20)}</span>
            <button type="button" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">下一页</button>
          </div>
        )}
      </div>
    </Layout>
  )
}
