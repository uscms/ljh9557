import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import type { AssetLog } from '../lib/types'

const tabs = [
  { key: 'wallet', label: '钱包' },
  { key: 'shared_quota', label: '共享额度' },
  { key: 'points', label: '积分' },
  { key: 'voucher', label: '抵用券' },
] as const

function formatTime(value: string) {
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('zh-CN')
}

export default function AssetLogs() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('type')
  const type = tabs.some(t => t.key === raw) ? raw! : 'wallet'
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [logs, setLogs] = useState<AssetLog[]>([])
  const toast = useToast()

  useEffect(() => {
    api.assetLogs(type, page)
      .then(res => { setLogs(res.logs); setTotal(res.total) })
      .catch(err => toast.error((err as Error).message))
  }, [type, page, toast])

  const money = (value: string) => `${type === 'wallet' ? '¥' : ''}${Number(value).toFixed(2)}`

  return (
    <Layout title="收支明细">
      <div className="space-y-4">
        <div className="card flex gap-2 overflow-x-auto p-2">
          {tabs.map(t => (
            <button
              key={t.key}
              type="button"
              onClick={() => { setParams({ type: t.key }); setPage(1) }}
              className={`shrink-0 rounded-lg px-4 py-2 text-sm ${type === t.key ? 'bg-brand-600 font-medium text-white' : 'text-slate-500'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {logs.map(log => (
            <div key={log.id} className="card flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className={`font-medium ${log.direction === 1 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {log.direction === 1 ? '收入' : '支出'}
                </p>
                <p className="mt-1 truncate text-xs text-slate-500">{log.remark || '—'}</p>
                <p className="mt-1 text-xs text-slate-400">{formatTime(log.created_at)}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className={`text-lg font-bold ${log.direction === 1 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {log.direction === 1 ? '+' : '-'}{money(log.amount)}
                </p>
                <p className="mt-1 text-xs text-slate-400">余额 {money(log.balance_after)}</p>
              </div>
            </div>
          ))}
          {!logs.length && <div className="card py-10 text-center text-sm text-slate-400">暂无明细记录</div>}
        </div>

        <div className="flex items-center justify-between py-2 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">上一页</button>
          <span className="text-slate-500">第 {page} 页 · 共 {total} 条</span>
          <button disabled={page * 20 >= total} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">下一页</button>
        </div>
      </div>
    </Layout>
  )
}
