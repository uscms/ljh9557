import { useCallback, useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useToast } from '../../context/ToastContext'
import type { RechargeOrder } from '../../lib/types'

const statusText: Record<number, string> = { 0: '待处理', 1: '已确认', 2: '已驳回' }
const statusClass: Record<number, string> = {
  0: 'bg-amber-50 text-amber-700',
  1: 'bg-emerald-50 text-emerald-700',
  2: 'bg-red-50 text-red-600',
}

function formatTime(value: string | null) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('zh-CN')
}

export default function RechargesPanel() {
  const toast = useToast()
  const [orders, setOrders] = useState<RechargeOrder[]>([])
  const [total, setTotal] = useState(0)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState<RechargeOrder | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await api.adminRecharges(q, status, page)
      setOrders(res.orders)
      setTotal(res.total)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }, [q, status, page, toast])

  useEffect(() => { load() }, [load])

  const openDetail = async (id: number) => {
    try {
      setDetail(await api.adminRechargeDetail(id))
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const handle = async (id: number, nextStatus: number) => {
    setBusy(true)
    try {
      const res = await api.adminHandleRecharge(id, nextStatus)
      toast.success(res.message)
      setDetail(null)
      await load()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 md:flex-row">
        <input
          className="field md:max-w-sm"
          value={q}
          onChange={e => { setQ(e.target.value); setPage(1) }}
          placeholder="搜索会员编号 / 姓名 / 电话"
        />
        <select className="field md:w-40" value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="">全部状态</option>
          <option value="0">待处理</option>
          <option value="1">已确认</option>
          <option value="2">已驳回</option>
        </select>
        <p className="self-center text-xs text-slate-400">共 {total} 条汇款记录</p>
      </div>

      <div className="card hidden overflow-x-auto md:block">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500">
              <th className="py-2">凭证</th>
              <th>会员编号</th>
              <th>会员姓名</th>
              <th>汇款金额</th>
              <th>联系电话</th>
              <th>提交时间</th>
              <th>处理时间</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {orders.map(o => (
              <tr key={o.id} className="border-b border-slate-100 last:border-0">
                <td className="py-3">
                  <button onClick={() => openDetail(o.id)} className="rounded-lg bg-brand-50 px-2 py-1 text-xs text-brand-700">查看</button>
                </td>
                <td className="font-medium">{o.user_no}</td>
                <td>{o.real_name || '—'}</td>
                <td className="font-semibold">¥{Number(o.amount).toFixed(2)}</td>
                <td>{o.phone}</td>
                <td className="text-xs text-slate-500">{formatTime(o.submitted_at)}</td>
                <td className="text-xs text-slate-500">{formatTime(o.processed_at)}</td>
                <td><span className={`rounded-full px-2 py-1 text-xs ${statusClass[o.status] || ''}`}>{statusText[o.status] || '未知'}</span></td>
                <td>
                  {o.status === 0 ? (
                    <div className="flex gap-2">
                      <button disabled={busy} onClick={() => handle(o.id, 1)} className="rounded-lg bg-emerald-600 px-2 py-1 text-xs text-white disabled:opacity-40">确认</button>
                      <button disabled={busy} onClick={() => handle(o.id, 2)} className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 disabled:opacity-40">驳回</button>
                    </div>
                  ) : <span className="text-xs text-slate-400">已处理</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders.length && <p className="py-8 text-center text-sm text-slate-400">暂无汇款记录</p>}
      </div>

      <div className="space-y-3 md:hidden">
        {orders.map(o => (
          <div key={o.id} className="card space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{o.user_no}</p>
              <span className={`rounded-full px-2 py-1 text-xs ${statusClass[o.status] || ''}`}>{statusText[o.status] || '未知'}</span>
            </div>
            <div className="grid grid-cols-2 gap-1 text-xs text-slate-500">
              <p>姓名：{o.real_name || '—'}</p>
              <p>金额：¥{Number(o.amount).toFixed(2)}</p>
              <p>电话：{o.phone}</p>
              <p>提交：{formatTime(o.submitted_at)}</p>
              <p className="col-span-2">处理：{formatTime(o.processed_at)}</p>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => openDetail(o.id)} className="flex-1 rounded-lg border border-slate-200 py-2 text-xs text-slate-600">查看凭证</button>
              {o.status === 0 && (
                <>
                  <button disabled={busy} onClick={() => handle(o.id, 1)} className="flex-1 rounded-lg bg-emerald-600 py-2 text-xs text-white disabled:opacity-40">确认</button>
                  <button disabled={busy} onClick={() => handle(o.id, 2)} className="flex-1 rounded-lg border border-slate-200 py-2 text-xs text-slate-600 disabled:opacity-40">驳回</button>
                </>
              )}
            </div>
          </div>
        ))}
        {!orders.length && <div className="card py-8 text-center text-sm text-slate-400">暂无汇款记录</div>}
      </div>

      <div className="flex items-center justify-between py-2 text-sm">
        <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">上一页</button>
        <span className="text-slate-500">第 {page} 页</span>
        <button disabled={page * 20 >= total} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">下一页</button>
      </div>

      {detail && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40" onClick={() => setDetail(null)}>
          <div onClick={e => e.stopPropagation()} className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-2xl bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-lg font-bold">汇款单 #{detail.id}</p>
              <span className={`rounded-full px-2 py-1 text-xs ${statusClass[detail.status] || ''}`}>{statusText[detail.status] || '未知'}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <p>会员编号：<span className="font-medium">{detail.user_no}</span></p>
              <p>会员姓名：{detail.real_name || '—'}</p>
              <p>汇款金额：<span className="font-semibold">¥{Number(detail.amount).toFixed(2)}</span></p>
              <p>联系电话：{detail.phone}</p>
              <p>提交时间：{formatTime(detail.submitted_at)}</p>
              <p>处理时间：{formatTime(detail.processed_at)}</p>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">汇款凭证</p>
              {detail.proof_url ? (
                <img src={detail.proof_url} alt="汇款凭证" className="w-full rounded-lg border border-slate-200 object-contain" />
              ) : <p className="text-sm text-slate-400">未上传凭证</p>}
            </div>
            {detail.status === 0 && (
              <div className="flex gap-2 pt-2">
                <button disabled={busy} onClick={() => handle(detail.id, 1)} className="flex-1 rounded-xl bg-emerald-600 py-3 text-sm font-medium text-white disabled:opacity-40">确认汇款</button>
                <button disabled={busy} onClick={() => handle(detail.id, 2)} className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-medium text-slate-600 disabled:opacity-40">驳回</button>
              </div>
            )}
            <button type="button" onClick={() => setDetail(null)} className="w-full py-2 text-sm text-slate-500">关闭</button>
          </div>
        </div>
      )}
    </div>
  )
}
