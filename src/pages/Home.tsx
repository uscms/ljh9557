import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { Layout } from '../components/Layout'
import type { Announcement } from '../lib/types'

export default function Home() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [notices, setNotices] = useState<Announcement[]>([])

  useEffect(() => {
    api.announcements(3).then(setNotices).catch(() => setNotices([]))
  }, [])

  if (!user) return null

  const assets: [string, string, string][] = [
    ['钱包', user.wallet, 'wallet'],
    ['共享额度', user.shared_quota, 'shared_quota'],
    ['积分', user.points, 'points'],
    ['抵用券', user.voucher, 'voucher'],
  ]

  const shortcuts = [
    { label: '充值', path: '/recharge', color: 'bg-orange-50 text-orange-600' },
    { label: '转账', path: '/transfer', color: 'bg-blue-50 text-blue-600' },
    { label: '明细', path: '/asset-logs', color: 'bg-emerald-50 text-emerald-600' },
    { label: '推广', path: '/promotion', color: 'bg-violet-50 text-violet-600' },
  ]

  return (
    <Layout title="首页">
      <div className="space-y-4">
        <div className="rounded-2xl bg-gradient-to-br from-brand-600 to-brand-400 p-5 text-white shadow-sm">
          <p className="text-sm text-brand-100">欢迎回来</p>
          <p className="mt-1 text-xl font-bold">{user.real_name || '会员'}</p>
          <p className="mt-2 text-xs text-brand-100">会员编号 {user.user_no}</p>
        </div>

        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-semibold text-slate-700">我的资产</p>
            <button className="text-xs font-medium text-brand-600" onClick={() => navigate('/asset-center')}>查看全部 ›</button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {assets.map(([label, value, key]) => (
              <button
                key={label}
                type="button"
                onClick={() => navigate(`/asset-logs?type=${key}`)}
                className="rounded-xl bg-slate-50 p-3 text-left active:bg-slate-100"
              >
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1 text-lg font-bold text-slate-900">¥{Number(value).toFixed(2)}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <p className="mb-3 font-semibold text-slate-700">快捷入口</p>
          <div className="grid grid-cols-4 gap-2">
            {shortcuts.map(s => (
              <button key={s.label} type="button" onClick={() => navigate(s.path)} className="flex flex-col items-center gap-2 py-2">
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-sm font-semibold ${s.color}`}>{s.label}</span>
                <span className="text-xs text-slate-600">{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-semibold text-slate-700">最新公告</p>
            <button className="text-xs font-medium text-brand-600" onClick={() => navigate('/announcements')}>更多 ›</button>
          </div>
          {notices.length ? (
            <div className="divide-y divide-slate-100">
              {notices.map(n => (
                <button key={n.id} type="button" onClick={() => navigate(`/announcements/${n.id}`)} className="flex w-full items-center justify-between gap-3 py-3 text-left">
                  <span className="truncate text-sm text-slate-700">{n.title}</span>
                  <span className="shrink-0 text-xs text-slate-400">{new Date(n.created_at).toLocaleDateString('zh-CN')}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="py-4 text-center text-sm text-slate-400">暂无公告</p>
          )}
        </div>
      </div>
    </Layout>
  )
}
