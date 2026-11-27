import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import { RegionSelect, type RegionValue } from '../components/RegionSelect'
import { banks, splitBank } from '../lib/banks'
import { readImage } from '../lib/image'
import { copyText } from '../lib/clipboard'

export default function Profile() {
  const { user, refresh } = useAuth()
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState({
    phone: '', province: '', city: '', county: '',
    bank: '', branch: '', realName: '', bankAccount: '', qrCodeUrl: '', secondaryPassword: '',
  })
  const [pwd, setPwd] = useState({ oldPassword: '', newPassword: '', secondaryPassword: '' })
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  useEffect(() => {
    if (!user) return
    const { bank, branch } = splitBank(user.bank_name || '')
    setForm({
      phone: user.phone,
      province: user.province || '', city: user.city || '', county: user.county || '',
      bank, branch, realName: user.real_name || '', bankAccount: user.bank_account || '',
      qrCodeUrl: user.qr_code_url || '', secondaryPassword: '',
    })
  }, [user])

  if (!user) return null

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm(f => ({ ...f, [key]: e.target.value }))

  const setRegion = (v: RegionValue) => setForm(f => ({ ...f, ...v }))

  const onQrFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await readImage(file)
      setForm(f => ({ ...f, qrCodeUrl: dataUrl }))
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      e.target.value = ''
    }
  }

  const submitProfile = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api.updateProfile({
        phone: form.phone,
        province: form.province, city: form.city, county: form.county,
        bankName: form.bank === '__other__'
          ? form.branch
          : form.bank ? (form.branch ? `${form.bank} ${form.branch}` : form.bank) : '',
        realName: form.realName, bankAccount: form.bankAccount,
        qrCodeUrl: form.qrCodeUrl,
        secondaryPassword: form.secondaryPassword,
      })
      await refresh()
      setForm(f => ({ ...f, secondaryPassword: '' }))
      toast.success('资料已保存')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const submitPassword = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await api.changePassword(pwd)
      setPwd({ oldPassword: '', newPassword: '', secondaryPassword: '' })
      toast.success(res.message)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const copy = async (text: string, label: string) => {
    if (!text) { toast.error(`暂无${label}`); return }
    const ok = await copyText(text)
    if (ok) toast.success(`${label}已复制`)
    else toast.error('复制失败，请长按手动复制')
  }

  const assets: [string, string, string][] = [
    ['钱包', user.wallet, 'wallet'], ['共享额度', user.shared_quota, 'shared_quota'],
    ['积分', user.points, 'points'], ['抵用券', user.voucher, 'voucher'],
  ]

  return (
    <Layout title="我的资料">
      <div className="space-y-4">
        <div className="card">
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <p className="text-xs text-slate-500">会员编号</p>
              <div className="mt-1 flex items-center gap-2">
                <p className="break-all text-xs font-bold text-brand-600 sm:text-sm">{user.user_no}</p>
                <button type="button" className="shrink-0 rounded-lg border border-brand-200 bg-brand-50 px-1.5 py-0.5 text-[11px] font-medium text-brand-700 sm:px-2 sm:py-1 sm:text-xs" onClick={() => copy(user.user_no, '会员编号')}>复制</button>
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">邀请人编号</p>
              <div className="mt-1 flex items-center gap-2">
                <p className="break-all text-xs font-bold text-slate-800 sm:text-sm">{user.inviter_no || '—'}</p>
                <button type="button" className="shrink-0 rounded-lg border border-brand-200 bg-brand-50 px-1.5 py-0.5 text-[11px] font-medium text-brand-700 sm:px-2 sm:py-1 sm:text-xs" onClick={() => copy(user.inviter_no || '', '邀请人编号')}>复制</button>
              </div>
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-400">注册于 {new Date(user.created_at).toLocaleString('zh-CN')}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {assets.map(([label, value, key]) => (
            <div key={label} className="card">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-500">{label}</p>
                {label === '钱包' && (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => navigate('/recharge')}
                      className="rounded-lg bg-brand-600 px-3 py-1 text-xs font-medium text-white active:bg-brand-700"
                    >
                      充值
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/transfer')}
                      className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700"
                    >
                      转账
                    </button>
                  </div>
                )}
              </div>
              <p className="mt-1 text-xl font-bold text-slate-900">¥{Number(value).toFixed(2)}</p>
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => navigate(`/asset-logs?type=${key}`)}
                  className="text-xs font-medium text-brand-600"
                >
                  明细
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={submitProfile} className="card space-y-4">
          <p className="font-semibold text-slate-700">基础资料</p>
          <div>
            <label className="label">手机号</label>
            <input className="field" value={form.phone} onChange={set('phone')} />
          </div>
          <div>
            <label className="label">省 / 市 / 县</label>
            <RegionSelect
              value={{ province: form.province, city: form.city, county: form.county }}
              onChange={setRegion}
            />
          </div>
          <p className="pt-2 font-semibold text-slate-700">收款资料</p>
          <div>
            <label className="label">开户行</label>
            <select className="field" value={form.bank} onChange={set('bank')}>
              <option value="">请选择银行</option>
              {banks.map(b => <option key={b} value={b}>{b}</option>)}
              <option value="__other__">其他（手填）</option>
            </select>
            {form.bank === '__other__' && (
              <input
                className="field mt-2"
                value={form.branch}
                onChange={set('branch')}
                placeholder="请输入开户行名称"
              />
            )}
            {form.bank && form.bank !== '__other__' && (
              <input
                className="field mt-2"
                value={form.branch}
                onChange={set('branch')}
                placeholder="支行名称（选填）"
              />
            )}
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
            <label className="label">收款码图片</label>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onQrFile} />
            <div className="flex gap-2">
              <button type="button" className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-medium text-brand-700" onClick={() => fileRef.current?.click()}>
                {form.qrCodeUrl ? '更换图片' : '上传图片'}
              </button>
              {form.qrCodeUrl && (
                <button type="button" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-600" onClick={() => setForm(f => ({ ...f, qrCodeUrl: '' }))}>
                  删除
                </button>
              )}
            </div>
            {form.qrCodeUrl ? (
              <img src={form.qrCodeUrl} alt="收款码预览" className="mt-3 h-40 w-40 rounded-lg border border-slate-200 object-contain" />
            ) : (
              <p className="mt-2 text-xs text-slate-400">支持 JPG / PNG，最大 5MB（自动压缩）</p>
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
