import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import type { AssetLog } from '../lib/types'

const types = [
  { key: 'points', label: '积分' },
  { key: 'voucher', label: '抵用券' },
  { key: 'shared_quota', label: '共享额度' },
] as const

export default function Rewards() {
  const toast = useToast()
  const [type, setType] = useState<string>('points')
  const [logs, setLogs] = useState<AssetLog[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)

  useEffect(() => {
    api.assetLogs(type, page)
      .then(res => { setLogs(res.logs); setTotal(res.total) })
      .catch(err => toast.error((err as Error).message))
  }, [type, page])

  return (
    <Layout title="奖励明细">
      <div className="space-y-4">
        <div className="flex gap-2">
          {types.map(t => (
            <button
              key={t.key}
              type="button"
              onClick={() => { setType(t.key); setPage(1) }}
              className={`flex-1 rounded-xl py-2.5 text-sm font-medium ${type === t.key ? 'bg-brand-600 text-white' : 'bg-white text-slate-600'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {logs.length ? (
          <div className="space-y-3">
            {logs.map(log => (
              <div key={log.id} className="card flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-700">{log.remark || '资产变动'}</p>
                  <p className="mt-1 text-xs text-slate-400">{new Date(log.created_at).toLocaleString('zh-CN')}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={`text-sm font-bold ${log.direction ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {log.direction ? '+' : '−'}{Number(log.amount).toFixed(2)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">余额 {Number(log.balance_after).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card py-12 text-center text-sm text-slate-400">暂无记录</div>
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
