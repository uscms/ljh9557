import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import type { User } from '../lib/types'

export default function Login() {
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await api.login({ phone, password })
      login(res.token, res.user as User)
      toast.success('登录成功')
      navigate((res.user as User).role === 'admin' ? '/admin' : '/profile')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Layout title="会员登录">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">手机号</label>
          <input className="field" value={phone} onChange={e => setPhone(e.target.value)} inputMode="numeric" placeholder="请输入手机号" />
        </div>
        <div>
          <label className="label">一级密码</label>
          <input className="field" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="请输入一级密码" />
        </div>
        <button className="btn-primary" disabled={busy}>{busy ? '登录中…' : '登录'}</button>
        <p className="text-center text-sm text-slate-500">
          还没有账号？<Link to="/register" className="font-medium text-brand-600">立即注册</Link>
        </p>
      </form>
    </Layout>
  )
}
