import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { Layout } from '../components/Layout'
import { RegionSelect, type RegionValue } from '../components/RegionSelect'
import type { User } from '../lib/types'

export default function Register() {
  const [form, setForm] = useState({
    phone: '', password: '', secondaryPassword: '', inviterNo: '',
    province: '', city: '', county: '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value })

  const setRegion = (v: RegionValue) => setForm(f => ({ ...f, ...v }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.province || !form.city || !form.county) {
      setError('请选择省 / 市 / 县')
      return
    }
    setError('')
    setBusy(true)
    try {
      const res = await api.register(form)
      login(res.token, res.user as User)
      navigate('/profile')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Layout title="会员注册">
      <form onSubmit={submit} className="space-y-4">
        <div className="card space-y-4">
          <p className="text-sm font-semibold text-slate-700">基础资料</p>
          <div>
            <label className="label">手机号</label>
            <input className="field" value={form.phone} onChange={set('phone')} inputMode="numeric" placeholder="11 位手机号" />
          </div>
          <div>
            <label className="label">一级密码</label>
            <input className="field" type="password" value={form.password} onChange={set('password')} placeholder="至少 6 位" />
          </div>
          <div>
            <label className="label">二级密码</label>
            <input className="field" type="password" value={form.secondaryPassword} onChange={set('secondaryPassword')} placeholder="用于修改资料的二次验证" />
          </div>
          <div>
            <label className="label">注册验证码（邀请人编号）</label>
            <input className="field" value={form.inviterNo} onChange={set('inviterNo')} placeholder="填写邀请人的会员编号" />
          </div>
          <div>
            <label className="label">省 / 市 / 县</label>
            <RegionSelect
              value={{ province: form.province, city: form.city, county: form.county }}
              onChange={setRegion}
            />
          </div>
        </div>
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        <button className="btn-primary" disabled={busy}>{busy ? '注册中…' : '提交注册'}</button>
        <p className="text-center text-sm text-slate-500">
          已有账号？<Link to="/login" className="font-medium text-brand-600">返回登录</Link>
        </p>
      </form>
    </Layout>
  )
}
