import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Layout } from '../components/Layout'

const groups = [
  {
    title: '业务',
    items: [
      { label: '共享查询', path: '/shared', color: 'bg-sky-50 text-sky-600' },
      { label: '内部转账', path: '/transfer', color: 'bg-blue-50 text-blue-600' },
      { label: '店铺申请', path: '/shop-apply', color: 'bg-amber-50 text-amber-600' },
      { label: '钱包中心', path: '/recharge', color: 'bg-orange-50 text-orange-600' },
    ],
  },
  {
    title: '明细',
    items: [
      { label: '奖励明细', path: '/rewards', color: 'bg-rose-50 text-rose-600' },
      { label: '账户明细', path: '/asset-logs', color: 'bg-emerald-50 text-emerald-600' },
      { label: '我的订单', path: '/orders', color: 'bg-teal-50 text-teal-600' },
      { label: '我的资产', path: '/asset-center', color: 'bg-indigo-50 text-indigo-600' },
    ],
  },
  {
    title: '账户',
    items: [
      { label: '登录密码', path: '/login-password', color: 'bg-slate-100 text-slate-600' },
      { label: '二级密码', path: '/secondary-password', color: 'bg-slate-100 text-slate-600' },
      { label: '个人资料', path: '/profile', color: 'bg-brand-50 text-brand-600' },
      { label: '推广链接', path: '/promotion', color: 'bg-violet-50 text-violet-600' },
    ],
  },
  {
    title: '信息',
    items: [
      { label: '公告', path: '/announcements', color: 'bg-cyan-50 text-cyan-600' },
      { label: '系统消息', path: '/messages', color: 'bg-blue-50 text-blue-600' },
      { label: '留言反馈', path: '/feedback', color: 'bg-pink-50 text-pink-600' },
    ],
  },
] as const

export default function Me() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  if (!user) return null

  return (
    <Layout title="我的">
      <div className="space-y-4">
        <div className="card flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-lg font-bold text-white">
            {(user.real_name || user.phone).slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold text-slate-900">{user.real_name || '会员'}</p>
            <p className="mt-0.5 truncate text-xs text-slate-500">{user.user_no}</p>
            <p className="mt-0.5 text-xs text-slate-400">注册于 {new Date(user.created_at).toLocaleDateString('zh-CN')}</p>
          </div>
        </div>

        {groups.map(group => (
          <div key={group.title} className="card">
            <p className="mb-3 font-semibold text-slate-700">{group.title}</p>
            <div className="grid grid-cols-4 gap-y-4">
              {group.items.map(item => (
                <button key={item.label} type="button" onClick={() => navigate(item.path)} className="flex flex-col items-center gap-2">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-xs font-semibold ${item.color}`}>
                    {item.label.slice(0, 2)}
                  </span>
                  <span className="text-xs text-slate-600">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => { logout(); navigate('/login') }}
          className="w-full rounded-2xl bg-white py-3.5 text-center text-base font-semibold text-rose-600 shadow-sm active:bg-rose-50"
        >
          退出登录
        </button>
      </div>
    </Layout>
  )
}
