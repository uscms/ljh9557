import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useToast } from '../../context/ToastContext'
import type { Order } from '../../lib/types'

const statusText = ['待付款', '已付款', '已发货', '已完成', '已取消']

export default function AdminOrdersPanel() {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [list, setList] = useState<Order[]>([])
  const [detail, setDetail] = useState<Order | null>(null)

  const load = () => {
    api.adminOrders(q, status, page)
      .then(res => { setList(res.orders); setTotal(res.total) })
      .catch(err => toast.error((err as Error).message))
  }
  useEffect(() => { load() }, [q, status, page])

  const open = async (id: number) => {
    try { setDetail(await api.adminOrder(id)) } catch (err) { toast.error((err as Error).message) }
  }

  const update = async (id: number, next: number) => {
    try {
      const res = await api.adminUpdateOrder(id, next, '')
      toast.success(res.message)
      setDetail(null); load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex flex-wrap gap-2">
          <input className="field flex-1" value={q} onChange={e => { setQ(e.target.value); setPage(1) }} placeholder="搜索订单号 / 会员编号" />
          <select className="field w-28" value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
            <option value="">全部状态</option>
            {statusText.map((label, i) => <option key={i} value={i}>{label}</option>)}
          </select>
        </div>
      </div>

      {list.length ? list.map(o => (
        <div key={o.id} className="card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="break-all text-xs text-slate-400">{o.order_no}</p>
            <span className="rounded-lg bg-brand-50 px-2 py-0.5 text-xs text-brand-600">{statusText[o.status] || '未知'}</span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500">{o.user_no} · {new Date(o.created_at).toLocaleString('zh-CN')}</p>
              <p className="mt-1 text-lg font-bold text-rose-600">¥{Number(o.total_amount).toFixed(2)}</p>
            </div>
            <button type="button" onClick={() => open(o.id)} className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs text-brand-700">查看详情</button>
          </div>
        </div>
      )) : (
        <div className="card py-12 text-center text-sm text-slate-400">暂无订单</div>
      )}

      {total > 20 && (
        <div className="flex items-center justify-center gap-4 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">上一页</button>
          <span className="text-slate-500">{page} / {Math.ceil(total / 20)}</span>
          <button type="button" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">下一页</button>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setDetail(null)}>
          <div className="max-h-[80vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="font-semibold text-slate-800">订单详情</p>
              <button type="button" onClick={() => setDetail(null)} className="text-slate-400">关闭</button>
            </div>
            <p className="mt-3 break-all text-xs text-slate-400">{detail.order_no}</p>
            <p className="mt-2 text-xs text-slate-500">{detail.user_no} · {new Date(detail.created_at).toLocaleString('zh-CN')}</p>
            <div className="mt-3 space-y-2 border-y border-slate-100 py-3">
              {(detail.items || []).map((item, i) => (
                <div key={i} className="flex justify-between gap-2 text-sm">
                  <span className="truncate text-slate-700">{item.product_name} × {item.quantity}</span>
                  <span className="shrink-0 text-slate-600">¥{(Number(item.price) * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-right text-lg font-bold text-rose-600">¥{Number(detail.total_amount).toFixed(2)}</p>
            <p className="mt-4 text-sm text-slate-600">更新状态</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {statusText.map((label, i) => (
                <button key={i} type="button" onClick={() => update(detail.id, i)} className={`rounded-lg px-3 py-1.5 text-xs ${detail.status === i ? 'bg-brand-600 text-white' : 'border border-slate-200 text-slate-600'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
