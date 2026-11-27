import { useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'

export default function PasswordSettings({ kind }: { kind: 'login' | 'secondary' }) {
  const toast = useToast()
  const [form, setForm] = useState({ oldPassword: '', newPassword: '', confirm: '' })
  const [busy, setBusy] = useState(false)
  const isLogin = kind === 'login'

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (form.newPassword !== form.confirm) {
      toast.error('两次输入的新密码不一致')
      return
    }
    setBusy(true)
    try {
      const res = isLogin
        ? await api.changePassword({ oldPassword: form.oldPassword, newPassword: form.newPassword, secondaryPassword: form.confirm })
        : await api.changeSecondaryPassword({ oldPassword: form.oldPassword, newPassword: form.newPassword })
      toast.success(res.message)
      setForm({ oldPassword: '', newPassword: '', confirm: '' })
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Layout title={isLogin ? '登录密码' : '二级密码'}>
      <form onSubmit={submit} className="card space-y-4">
        <div>
          <p className="font-semibold text-slate-700">{isLogin ? '修改登录密码' : '修改二级密码'}</p>
          <p className="mt-1 text-xs text-slate-400">二级密码用于资料修改、内部转账等敏感操作。</p>
        </div>
        <div>
          <label className="label">原{isLogin ? '一级' : '二级'}密码</label>
          <input className="field" type="password" value={form.oldPassword} onChange={e => setForm({ ...form, oldPassword: e.target.value })} />
        </div>
        <div>
          <label className="label">新{isLogin ? '一级' : '二级'}密码</label>
          <input className="field" type="password" value={form.newPassword} onChange={e => setForm({ ...form, newPassword: e.target.value })} />
        </div>
        <div>
          <label className="label">{isLogin ? '二级密码（确认修改）' : '确认新二级密码'}</label>
          <input className="field" type="password" value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })} />
        </div>
        <button className="btn-primary" disabled={busy}>确认修改</button>
      </form>
    </Layout>
  )
}
