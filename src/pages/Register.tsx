import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import { RegionSelect, type RegionValue } from '../components/RegionSelect'
import type { User } from '../lib/types'

export default function Register() {
  const [form, setForm] = useState({
    phone: '', password: '', secondaryPassword: '',
    inviterNo: new URLSearchParams(window.location.search).get('invite') || '',
    province: '', city: '', county: '',
  })
  const [agreed, setAgreed] = useState(false)
  const [agreement, setAgreement] = useState('加载中…')
  const [showAgreement, setShowAgreement] = useState(false)
  const [busy, setBusy] = useState(false)
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  useEffect(() => {
    api.agreement()
      .then(res => setAgreement(res.content || '暂无协议内容'))
      .catch(() => setAgreement('协议加载失败，请稍后重试'))
  }, [])

  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value })

  const setRegion = (v: RegionValue) => setForm(f => ({ ...f, ...v }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.province || !form.city || !form.county) {
      toast.error('请选择省 / 市 / 县')
      return
    }
    if (!agreed) {
      toast.error('请先阅读并同意会员协议')
      return
    }
    setBusy(true)
    try {
      const res = await api.register({ ...form, agreed: true })
      login(res.token, res.user as User)
      toast.success('注册成功')
      navigate('/home')
    } catch (err) {
      toast.error((err as Error).message)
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

        <div className="card flex items-start gap-2">
          <input
            id="agreed"
            type="checkbox"
            className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
            checked={agreed}
            onChange={e => setAgreed(e.target.checked)}
          />
          <div className="text-sm leading-6 text-slate-600">
            <label htmlFor="agreed">我已阅读并同意</label>
            <button type="button" onClick={() => setShowAgreement(true)} className="font-medium text-brand-600 underline">
              《会员协议》
            </button>
          </div>
        </div>

        <button className="btn-primary" disabled={busy}>{busy ? '注册中…' : '提交注册'}</button>
        <p className="text-center text-sm text-slate-500">
          已有账号？<Link to="/login" className="font-medium text-brand-600">返回登录</Link>
        </p>
      </form>

      {showAgreement && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40" onClick={() => setShowAgreement(false)}>
          <div className="max-h-[85vh] w-full max-w-md rounded-t-2xl bg-white p-5" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-lg font-bold">会员协议</p>
              <button type="button" onClick={() => setShowAgreement(false)} className="px-2 text-slate-400">✕</button>
            </div>
            <div className="max-h-[65vh] overflow-y-auto whitespace-pre-wrap text-sm leading-7 text-slate-600">
              {agreement}
            </div>
            <button type="button" onClick={() => { setAgreed(true); setShowAgreement(false) }} className="btn-primary mt-4">
              我已阅读并同意
            </button>
          </div>
        </div>
      )}
    </Layout>
  )
}
