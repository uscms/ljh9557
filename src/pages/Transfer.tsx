import { useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'

export default function Transfer() {
  const { user, refresh } = useAuth()
  const toast = useToast()
  const [type, setType] = useState<'wallet' | 'points'>('wallet')
  const [target, setTarget] = useState('')
  const [amount, setAmount] = useState('')
  const [secondaryPassword, setSecondaryPassword] = useState('')
  const [busy, setBusy] = useState(false)

  if (!user) return null

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const value = Number(amount)
    if (!value || value % 100 !== 0) {
      toast.error('转账数额只能是 100 的倍数')
      return
    }
    setBusy(true)
    try {
      const res = await api.submitTransfer({ type, target, amount: value, secondaryPassword })
      toast.success(res.message)
      setTarget(''); setAmount(''); setSecondaryPassword('')
      await refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Layout title="会员转账">
      <div className="space-y-4">
        <div className="card space-y-3">
          <div>
            <p className="text-xs text-slate-500">会员编号（固定不可改）</p>
            <p className="mt-1 text-lg font-bold text-brand-600">{user.user_no}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
            <div>
              <p className="text-xs text-slate-500">当前积分（不可改）</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{Number(user.points).toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">当前钱包（不可改）</p>
              <p className="mt-1 text-xl font-bold text-slate-900">¥{Number(user.wallet).toFixed(2)}</p>
            </div>
          </div>
        </div>

        <form onSubmit={submit} className="card space-y-4">
          <div>
            <p className="label">转账类型</p>
            <div className="grid grid-cols-2 gap-3">
              {([['wallet', '钱包'], ['points', '积分']] as const).map(([key, label]) => (
                <label
                  key={key}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-3 text-sm ${type === key ? 'border-brand-500 bg-brand-50 font-medium text-brand-700' : 'border-slate-300 text-slate-600'}`}
                >
                  <input
                    type="radio"
                    name="type"
                    value={key}
                    checked={type === key}
                    onChange={() => setType(key)}
                    className="accent-brand-600"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="label">目标账号</label>
            <input className="field" value={target} onChange={e => setTarget(e.target.value)} placeholder="填写手机号或会员编号" />
          </div>
          <div>
            <label className="label">转账数额</label>
            <input className="field" type="number" step="100" min="100" value={amount} onChange={e => setAmount(e.target.value)} placeholder="请输入 100 的倍数" />
          </div>
          <div>
            <label className="label">二级密码</label>
            <input className="field" type="password" value={secondaryPassword} onChange={e => setSecondaryPassword(e.target.value)} placeholder="请输入二级密码" />
          </div>
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-700">温馨提示：只能100的倍数，实时到账</p>
          <button className="btn-primary" disabled={busy}>{busy ? '转账中…' : '确认转账'}</button>
        </form>
      </div>
    </Layout>
  )
}
