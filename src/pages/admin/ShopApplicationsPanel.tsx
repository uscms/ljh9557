import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useToast } from '../../context/ToastContext'
import type { ShopApplication } from '../../lib/types'

const statusText = ['待审核', '已通过', '已驳回']

export default function ShopApplicationsPanel() {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [list, setList] = useState<ShopApplication[]>([])

  const load = () => {
    api.adminShopApplications(q, status, page)
      .then(res => { setList(res.applications); setTotal(res.total) })
      .catch(err => toast.error((err as Error).message))
  }
  useEffect(() => { load() }, [q, status, page])

  const review = async (id: number, next: number) => {
    try {
      const res = await api.adminReviewShopApplication(id, next, '')
      toast.success(res.message)
      load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex flex-wrap gap-2">
          <input className="field flex-1" value={q} onChange={e => { setQ(e.target.value); setPage(1) }} placeholder="搜索会员编号 / 手机号 / 店铺名" />
          <select className="field w-28" value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
            <option value="">全部状态</option>
            <option value="0">待审核</option>
            <option value="1">已通过</option>
            <option value="2">已驳回</option>
          </select>
        </div>
      </div>

      {list.length ? list.map(a => (
        <div key={a.id} className="card space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-slate-800">{a.shop_name}</p>
            <span className={`rounded-lg px-2 py-0.5 text-xs ${a.status === 0 ? 'bg-amber-50 text-amber-600' : a.status === 1 ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
              {statusText[a.status] || '未知'}
            </span>
          </div>
          <p className="text-xs text-slate-500">{a.real_name} · {a.phone} · {a.user_no}</p>
          <p className="text-xs text-slate-400">申请时间 {new Date(a.created_at).toLocaleString('zh-CN')}</p>
          {a.category && <p className="text-sm text-slate-600">经营类目：{a.category}</p>}
          {a.reason && <p className="whitespace-pre-wrap break-words text-sm text-slate-600">说明：{a.reason}</p>}
          {a.remark && <p className="text-sm text-slate-500">备注：{a.remark}</p>}
          {a.status === 0 && (
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => review(a.id, 1)} className="rounded-lg bg-brand-600 px-4 py-2 text-sm text-white">通过</button>
              <button type="button" onClick={() => review(a.id, 2)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600">驳回</button>
            </div>
          )}
        </div>
      )) : (
        <div className="card py-12 text-center text-sm text-slate-400">暂无申请</div>
      )}

      {total > 20 && (
        <div className="flex items-center justify-center gap-4 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">上一页</button>
          <span className="text-slate-500">{page} / {Math.ceil(total / 20)}</span>
          <button type="button" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">下一页</button>
        </div>
      )}
    </div>
  )
}
