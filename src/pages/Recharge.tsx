import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import { readImage } from '../lib/image'
import { copyText } from '../lib/clipboard'
import type { RechargeSettings } from '../lib/types'

export default function Recharge() {
  const { user } = useAuth()
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [settings, setSettings] = useState<RechargeSettings | null>(null)
  const [amount, setAmount] = useState('')
  const [phone, setPhone] = useState('')
  const [proof, setProof] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.rechargeSettings()
      .then(setSettings)
      .catch(err => toast.error((err as Error).message))
  }, [toast])

  if (!user) return null

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      setProof(await readImage(file))
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      e.target.value = ''
    }
  }

  const copy = async (text: string, label: string) => {
    if (!text) { toast.error(`暂无${label}`); return }
    const ok = await copyText(text)
    if (ok) toast.success(`${label}已复制`)
    else toast.error('复制失败，请长按手动复制')
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await api.submitRecharge({ amount: Number(amount), phone, proofUrl: proof })
      toast.success(res.message)
      setAmount(''); setPhone(''); setProof('')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (settings && !settings.walletEnabled) {
    return (
      <Layout title="钱包充值">
        <div className="card text-center">
          <p className="text-base font-semibold text-slate-700">钱包充值功能暂未开放</p>
          <p className="mt-2 text-sm text-slate-400">请联系管理员开启后再提交汇款信息</p>
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="钱包充值">
      <div className="space-y-4">
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">当前会员编号</p>
              <p className="mt-1 text-lg font-bold text-brand-600">{user.user_no}</p>
            </div>
            <button type="button" onClick={() => copy(user.user_no, '会员编号')} className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-sm text-brand-700">复制</button>
          </div>
          <div className="border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-500">收款银行</p>
            <p className="mt-1 font-semibold text-slate-800">{settings?.bankName || '管理员尚未设置'}</p>
            <p className="mt-3 text-xs text-slate-500">收款账号</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="break-all font-semibold text-slate-800">{settings?.bankAccount || '管理员尚未设置'}</p>
              {settings?.bankAccount && (
                <button type="button" onClick={() => copy(settings.bankAccount, '收款账号')} className="shrink-0 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-sm text-brand-700">复制</button>
              )}
            </div>
          </div>
          <div className="border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-500">收款码</p>
            {settings?.qrCode ? (
              <img src={settings.qrCode} alt="管理员收款码" className="mx-auto mt-2 h-56 w-56 rounded-lg border border-slate-200 object-contain" />
            ) : (
              <p className="mt-2 text-sm text-slate-400">管理员尚未上传收款码</p>
            )}
          </div>
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-700">温馨提示：请准确填写您的汇款信息</p>
        </div>

        <form onSubmit={submit} className="card space-y-4">
          <p className="font-semibold text-slate-700">填写汇款信息</p>
          <div>
            <label className="label">汇款金额</label>
            <input className="field" type="number" step="0.01" min="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="请输入汇款金额" />
          </div>
          <div>
            <label className="label">联系电话</label>
            <input className="field" value={phone} onChange={e => setPhone(e.target.value)} inputMode="numeric" placeholder="请输入联系电话" />
          </div>
          <div>
            <label className="label">汇款凭证（截图上传）</label>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
            <button type="button" className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-medium text-brand-700" onClick={() => fileRef.current?.click()}>
              {proof ? '更换截图' : '上传截图'}
            </button>
            {proof ? (
              <img src={proof} alt="汇款凭证预览" className="mt-3 h-48 w-full rounded-lg border border-slate-200 object-contain" />
            ) : (
              <p className="mt-2 text-xs text-slate-400">支持 JPG / PNG，最大 5MB（自动压缩）</p>
            )}
          </div>
          <button className="btn-primary" disabled={busy}>{busy ? '提交中…' : '提交汇款信息'}</button>
        </form>
      </div>
    </Layout>
  )
}
