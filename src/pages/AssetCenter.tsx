import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Layout } from '../components/Layout'

const assets: [string, 'wallet' | 'shared_quota' | 'points' | 'voucher', string][] = [
  ['钱包', 'wallet', 'bg-brand-50 text-brand-600'],
  ['共享额度', 'shared_quota', 'bg-sky-50 text-sky-600'],
  ['积分', 'points', 'bg-amber-50 text-amber-600'],
  ['抵用券', 'voucher', 'bg-rose-50 text-rose-600'],
]

export default function AssetCenter() {
  const { user } = useAuth()
  const navigate = useNavigate()
  if (!user) return null

  return (
    <Layout title="我的资产">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {assets.map(([label, key, color]) => (
            <button key={key} type="button" onClick={() => navigate(`/asset-logs?type=${key}`)} className="card text-left active:bg-slate-50">
              <span className={`inline-block rounded-lg px-2 py-0.5 text-xs font-semibold ${color}`}>{label}</span>
              <p className="mt-2 text-2xl font-bold text-slate-900">¥{Number(user[key]).toFixed(2)}</p>
              <p className="mt-2 text-xs text-brand-600">查看明细 ›</p>
            </button>
          ))}
        </div>

        <div className="card">
          <p className="mb-3 font-semibold text-slate-700">资产操作</p>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => navigate('/recharge')} className="rounded-xl bg-orange-50 py-3 text-sm font-medium text-orange-600">钱包充值</button>
            <button type="button" onClick={() => navigate('/transfer')} className="rounded-xl bg-blue-50 py-3 text-sm font-medium text-blue-600">内部转账</button>
            <button type="button" onClick={() => navigate('/rewards')} className="rounded-xl bg-rose-50 py-3 text-sm font-medium text-rose-600">奖励明细</button>
          </div>
        </div>

        <div className="card text-xs leading-6 text-slate-500">
          <p>钱包：可用于充值与内部转账。</p>
          <p>共享额度、积分、抵用券：可在内部转账中按规则流转，收支以明细为准。</p>
        </div>
      </div>
    </Layout>
  )
}
