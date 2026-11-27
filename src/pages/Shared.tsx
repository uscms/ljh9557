import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import { copyText } from '../lib/clipboard'
import type { AssetLog } from '../lib/types'

export default function Shared() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [logs, setLogs] = useState<AssetLog[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)

  useEffect(() => {
    api.assetLogs('shared_quota', page)
      .then(res => { setLogs(res.logs); setTotal(res.total) })
      .catch(err => toast.error((err as Error).message))
  }, [page])

  if (!user) return null

  const copy = async (text: string) => {
    const ok = await copyText(text)
    toast[ok ? 'success' : 'error'](ok ? '邀请人编号已复制' : '复制失败，请长按手动复制')
  }

  return (
    <Layout title="共享查询">
      <div className="space-y-4">
        <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-sky-400 p-5 text-white shadow-sm">
          <p className="text-sm text-sky-100">当前共享额度</p>
          <p className="mt-2 text-3xl font-bold">¥{Number(user.shared_quota).toFixed(2)}</p>
          <div className="mt-4 flex items-center justify-between border-t border-white/20 pt-3">
            <div>
              <p className="text-xs text-sky-100">我的会员编号（邀请人编号）</p>
              <p className="mt-1 text-sm font-semibold tracking-wide">{user.user_no}</p>
            </div>
            <button type="button" onClick={() => copy(user.user_no)} className="rounded-lg bg-white/20 px-3 py-1.5 text-xs">复制</button>
          </div>
        </div>

        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-semibold text-slate-700">共享额度收支</p>
            <button type="button" onClick={() => navigate('/asset-logs?type=shared_quota')} className="text-xs font-medium text-brand-600">全部明细 ›</button>
          </div>
          {logs.length ? (
            <div className="divide-y divide-slate-100">
              {logs.map(log => (
                <div key={log.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-slate-700">{log.remark || '共享额度变动'}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{new Date(log.created_at).toLocaleString('zh-CN')}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`text-sm font-bold ${log.direction ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {log.direction ? '+' : '−'}¥{Number(log.amount).toFixed(2)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">余额 ¥{Number(log.balance_after).toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-400">暂无记录</p>
          )}
          {total > 20 && (
            <div className="mt-3 flex items-center justify-center gap-4 text-sm">
              <button type="button" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-slate-200 px-4 py-2 disabled:opacity-40">上一页</button>
              <span className="text-slate-500">{page} / {Math.ceil(total / 20)}</span>
              <button type="button" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-slate-200 px-4 py-2 disabled:opacity-40">下一页</button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
