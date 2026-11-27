import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { Layout } from '../components/Layout'
import type { User } from '../lib/types'

export default function Profile() {
  const { user, refresh } = useAuth()
  const [form, setForm] = useState({
    phone: '', province: '', city: '', county: '',
    bankName: '', realName: '', bankAccount: '', qrCodeUrl: '', secondaryPassword: '',
  })
  const [pwd, setPwd] = useState({ oldPassword: '', newPassword: '', secondaryPassword: '' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!user) return
    setForm({
      phone: user.phone,
      province: user.province || '', city: user.city || '', county: user.county || '',
      bankName: user.bank_name || '', realName: user.real_name || '',
      bankAccount: user.bank_account || '', qrCodeUrl: user.qr_code_url || '', secondaryPassword: '',
    })
  }, [user])

  if (!user) return null

  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value })

  const submitProfile = async (e: FormEvent) => {
    e.preventDefault()
    setError(''); setMessage(''); setBusy(true)
    try {
      await api.updateProfile(form)
      await refresh()
      setMessage('资料已保存')
      setForm(f => ({ ...f, secondaryPassword: '' }))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const submitPassword = async (e: FormEvent) => {
    e.preventDefault()
    setError(''); setMessage(''); setBusy(true)
    try {
      const res = await api.changePassword(pwd)
      setMessage(res.message)
      setPwd({ oldPassword: '', newPassword: '', secondaryPassword: '' })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const assets: [string, string][] = [
    ['钱包', user.wallet], ['共享额度', user.shared_quota],
    ['积分', user.points], ['抵用券', user.voucher],
  ]

  return (
    <Layout title="我的资料">
      <div className="space-y-4">
        <div className="card">
          <p className="mb-3 text-xs text-slate-500">会员编号（邀请人编号）</p>
          <p className="text-xl font-bold tracking-wide text-brand-600">{user.user_no}</p>
          <p className="mt-1 text-xs text-slate-400">注册于 {new Date(user.created_at).toLocaleString('zh-CN')}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {assets.map(([label, value]) => (
            <div key={label} className="card">
              <p className="text-xs text-slate-500">{label}</p>
              <p className="mt-1 text-xl font-bold text-slate-900">¥{Number(value).toFixed(2)}</p>
            </div>
          ))}
        </div>

        {message && <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{message}</p>}
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

        <form onSubmit={submitProfile} className="card space-y-4">
          <p className="font-semibold text-slate-700">基础资料</p>
          <div>
            <label className="label">手机号</label>
            <input className="field" value={form.phone} onChange={set('phone')} />
          </div>
          <div>
            <label className="label">省 / 市 / 县</label>
            <div className="grid grid-cols-3 gap-2">
              <input className="field px-2" value={form.province} onChange={set('province')} placeholder="省" />
              <input className="field px-2" value={form.city} onChange={set('city')} placeholder="市" />
              <input className="field px-2" value={form.county} onChange={set('county')} placeholder="县/区" />
            </div>
          </div>
          <p className="pt-2 font-semibold text-slate-700">收款资料</p>
          <div>
            <label className="label">开户行</label>
            <input className="field" value={form.bankName} onChange={set('bankName')} placeholder="如：工商银行 XX 支行" />
          </div>
          <div>
            <label className="label">姓名</label>
            <input className="field" value={form.realName} onChange={set('realName')} />
          </div>
          <div>
            <label className="label">账号</label>
            <input className="field" value={form.bankAccount} onChange={set('bankAccount')} />
          </div>
          <div>
            <label className="label">收款码（图片地址）</label>
            <input className="field" value={form.qrCodeUrl} onChange={set('qrCodeUrl')} placeholder="https://… 或 data:image/…" />
            {form.qrCodeUrl && (
              <img src={form.qrCodeUrl} alt="收款码预览" className="mt-2 h-32 w-32 rounded-lg border border-slate-200 object-contain" />
            )}
          </div>
          <div>
            <label className="label">二级密码（确认修改）</label>
            <input className="field" type="password" value={form.secondaryPassword} onChange={set('secondaryPassword')} />
          </div>
          <button className="btn-primary" disabled={busy}>保存资料</button>
        </form>

        <form onSubmit={submitPassword} className="card space-y-4">
          <p className="font-semibold text-slate-700">修改一级密码</p>
          <div>
            <label className="label">原一级密码</label>
            <input className="field" type="password" value={pwd.oldPassword} onChange={e => setPwd({ ...pwd, oldPassword: e.target.value })} />
          </div>
          <div>
            <label className="label">新一级密码</label>
            <input className="field" type="password" value={pwd.newPassword} onChange={e => setPwd({ ...pwd, newPassword: e.target.value })} />
          </div>
          <div>
            <label className="label">二级密码</label>
            <input className="field" type="password" value={pwd.secondaryPassword} onChange={e => setPwd({ ...pwd, secondaryPassword: e.target.value })} />
          </div>
          <button className="btn-primary" disabled={busy}>修改密码</button>
        </form>
      </div>
    </Layout>
  )
}
