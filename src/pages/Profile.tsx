import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import { RegionSelect, type RegionValue } from '../components/RegionSelect'
import { banks, splitBank } from '../lib/banks'

/** 数据库字段为 TEXT（约 64KB），base64 控制在 60000 字符内；小图原样保留保证二维码清晰。 */
const MAX_BASE64 = 60000

function readQrImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) return Promise.reject(new Error('请选择图片文件'))
  if (file.size > 5 * 1024 * 1024) return Promise.reject(new Error('图片不能超过 5MB'))
  if (file.size <= 40 * 1024) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        const data = String(reader.result)
        if (data.length > MAX_BASE64) reject(new Error('图片过大，请换一张'))
        else resolve(data)
      }
      reader.onerror = () => reject(new Error('读取图片失败'))
      reader.readAsDataURL(file)
    })
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, 800 / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      const ctx = canvas.getContext('2d')
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error('图片处理失败')); return }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      let data = canvas.toDataURL('image/png')
      if (data.length > MAX_BASE64) data = canvas.toDataURL('image/jpeg', 0.75)
      if (data.length > MAX_BASE64) { reject(new Error('图片压缩后仍过大，请换一张')); return }
      resolve(data)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读取失败')) }
    img.src = url
  })
}

export default function Profile() {
  const { user, refresh } = useAuth()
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
      const dataUrl = await readQrImage(file)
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
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const input = document.createElement('textarea')
        input.value = text
        input.style.position = 'fixed'
        input.style.opacity = '0'
        document.body.appendChild(input)
        input.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(input)
        if (!ok) throw new Error('copy failed')
      }
      toast.success(`${label}已复制`)
    } catch {
      toast.error('复制失败，请长按手动复制')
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
          {assets.map(([label, value]) => (
            <div key={label} className="card">
              <p className="text-xs text-slate-500">{label}</p>
              <p className="mt-1 text-xl font-bold text-slate-900">¥{Number(value).toFixed(2)}</p>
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
