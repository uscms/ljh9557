import { useCallback, useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useToast } from '../../context/ToastContext'
import type { TransferRecord } from '../../lib/types'

function formatTime(value: string) {
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('zh-CN')
}

export default function TransfersPanel() {
  const toast = useToast()
  const [transfers, setTransfers] = useState<TransferRecord[]>([])
  const [total, setTotal] = useState(0)
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)

  const load = useCallback(async () => {
    try {
      const res = await api.adminTransfers(q, type, page)
      setTransfers(res.transfers)
      setTotal(res.total)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }, [q, type, page, toast])

  useEffect(() => { load() }, [load])

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 md:flex-row">
        <input
          className="field md:max-w-sm"
          value={q}
          onChange={e => { setQ(e.target.value); setPage(1) }}
          placeholder="搜索会员编号 / 手机号"
        />
        <select className="field md:w-40" value={type} onChange={e => { setType(e.target.value); setPage(1) }}>
          <option value="">全部类型</option>
          <option value="wallet">钱包</option>
          <option value="points">积分</option>
        </select>
        <p className="self-center text-xs text-slate-400">共 {total} 条转账记录</p>
      </div>

      <div className="card hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500">
              <th className="py-2">转出会员</th>
              <th>转入会员</th>
              <th>类型</th>
              <th>金额</th>
              <th>时间</th>
            </tr>
          </thead>
          <tbody>
            {transfers.map(t => (
              <tr key={t.id} className="border-b border-slate-100 last:border-0">
                <td className="py-3">
                  <p className="font-medium">{t.from_user_no}</p>
                  <p className="text-xs text-slate-400">{t.from_phone || '—'}</p>
                </td>
                <td>
                  <p className="font-medium">{t.to_user_no}</p>
                  <p className="text-xs text-slate-400">{t.to_phone || '—'}</p>
                </td>
                <td>
                  <span className={`rounded-full px-2 py-1 text-xs ${t.type === 'wallet' ? 'bg-brand-50 text-brand-700' : 'bg-violet-50 text-violet-700'}`}>
                    {t.type === 'wallet' ? '钱包' : '积分'}
                  </span>
                </td>
                <td className="font-semibold">{Number(t.amount).toFixed(2)}</td>
                <td className="text-xs text-slate-500">{formatTime(t.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!transfers.length && <p className="py-8 text-center text-sm text-slate-400">暂无转账记录</p>}
      </div>

      <div className="space-y-3 md:hidden">
        {transfers.map(t => (
          <div key={t.id} className="card space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{t.from_user_no} → {t.to_user_no}</p>
              <span className={`rounded-full px-2 py-1 text-xs ${t.type === 'wallet' ? 'bg-brand-50 text-brand-700' : 'bg-violet-50 text-violet-700'}`}>
                {t.type === 'wallet' ? '钱包' : '积分'}
              </span>
            </div>
            <p className="text-xs text-slate-400">{t.from_phone || '—'} → {t.to_phone || '—'}</p>
            <div className="flex justify-between">
              <p>金额：<span className="font-semibold">{Number(t.amount).toFixed(2)}</span></p>
              <p className="text-xs text-slate-400">{formatTime(t.created_at)}</p>
            </div>
          </div>
        ))}
        {!transfers.length && <div className="card py-8 text-center text-sm text-slate-400">暂无转账记录</div>}
      </div>

      <div className="flex items-center justify-between py-2 text-sm">
        <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">上一页</button>
        <span className="text-slate-500">第 {page} 页</span>
        <button disabled={page * 20 >= total} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">下一页</button>
      </div>
    </div>
  )
}
