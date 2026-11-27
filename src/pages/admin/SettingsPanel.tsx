import { useEffect, useRef, useState } from 'react'
import { api } from '../../lib/api'
import { useToast } from '../../context/ToastContext'
import { readImage } from '../../lib/image'
import type { RechargeSettings } from '../../lib/types'

const emptySettings: RechargeSettings = {
  walletEnabled: true, bankName: '', bankAccount: '', qrCode: '',
}

export default function SettingsPanel() {
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [agreement, setAgreement] = useState('')
  const [agreementDraft, setAgreementDraft] = useState('')
  const [editingAgreement, setEditingAgreement] = useState(false)
  const [savingAgreement, setSavingAgreement] = useState(false)
  const [settings, setSettings] = useState<RechargeSettings | null>(null)
  const [draft, setDraft] = useState<RechargeSettings>(emptySettings)
  const [savingSettings, setSavingSettings] = useState(false)

  useEffect(() => {
    api.agreement()
      .then(r => { setAgreement(r.content); setAgreementDraft(r.content) })
      .catch(err => toast.error((err as Error).message))
    api.rechargeSettings()
      .then(r => { setSettings(r); setDraft(r) })
      .catch(err => toast.error((err as Error).message))
  }, [toast])

  const saveAgreement = async () => {
    setSavingAgreement(true)
    try {
      await api.saveAgreement(agreementDraft)
      setAgreement(agreementDraft)
      setEditingAgreement(false)
      toast.success('协议已保存')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSavingAgreement(false)
    }
  }

  const onQrFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await readImage(file)
      setDraft(d => ({ ...d, qrCode: dataUrl }))
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      e.target.value = ''
    }
  }

  const saveSettings = async () => {
    setSavingSettings(true)
    try {
      await api.saveRechargeSettings(draft)
      setSettings(draft)
      toast.success('充值设置已保存')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSavingSettings(false)
    }
  }

  const enabled = draft.walletEnabled

  return (
    <div className="space-y-4">
      <div className="card space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-slate-700">钱包功能</p>
            <p className="mt-1 text-xs text-slate-400">关闭后会员端不再显示充值入口提示</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-sm ${enabled ? 'font-medium text-brand-600' : 'text-slate-400'}`}>{enabled ? '已开启' : '已关闭'}</span>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label="钱包功能开关"
              onClick={() => setDraft(d => ({ ...d, walletEnabled: !d.walletEnabled }))}
              className={`relative h-7 w-12 rounded-full transition-colors ${enabled ? 'bg-brand-600' : 'bg-slate-300'}`}
            >
              <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${enabled ? 'left-[22px]' : 'left-0.5'}`} />
            </button>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <p className="mb-3 font-semibold text-slate-700">充值收款信息</p>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="label">收款银行</label>
              <input className="field" value={draft.bankName} onChange={e => setDraft(d => ({ ...d, bankName: e.target.value }))} placeholder="如：工商银行" />
            </div>
            <div>
              <label className="label">收款账号</label>
              <input className="field" value={draft.bankAccount} onChange={e => setDraft(d => ({ ...d, bankAccount: e.target.value }))} placeholder="请输入银行账号" />
            </div>
          </div>
          <div className="mt-3">
            <label className="label">收款码图片</label>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onQrFile} />
            <div className="flex gap-2">
              <button type="button" className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-medium text-brand-700" onClick={() => fileRef.current?.click()}>
                {draft.qrCode ? '更换图片' : '上传图片'}
              </button>
              {draft.qrCode && (
                <button type="button" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-600" onClick={() => setDraft(d => ({ ...d, qrCode: '' }))}>删除</button>
              )}
            </div>
            {draft.qrCode ? (
              <img src={draft.qrCode} alt="收款码预览" className="mt-3 h-40 w-40 rounded-lg border border-slate-200 object-contain" />
            ) : (
              <p className="mt-2 text-xs text-slate-400">支持 JPG / PNG，最大 5MB（自动压缩）</p>
            )}
          </div>
          <button className="btn-primary mt-4" onClick={saveSettings} disabled={savingSettings}>
            {savingSettings ? '保存中…' : '保存充值设置'}
          </button>
          {settings && !settings.walletEnabled && !enabled && (
            <p className="mt-2 text-xs text-amber-600">当前已关闭，保存后会员端充值页将提示暂未开放。</p>
          )}
        </div>
      </div>

      <div className="card space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold text-slate-700">会员协议</p>
            <p className="text-xs text-slate-400">注册时用户必须勾选同意</p>
          </div>
          <button
            type="button"
            onClick={() => { setAgreementDraft(agreement); setEditingAgreement(v => !v) }}
            className="rounded-lg bg-brand-50 px-3 py-1.5 text-sm text-brand-600"
          >
            {editingAgreement ? '收起' : '编辑'}
          </button>
        </div>
        {editingAgreement ? (
          <div className="space-y-3">
            <textarea
              className="field min-h-56 leading-7"
              value={agreementDraft}
              onChange={e => setAgreementDraft(e.target.value)}
              placeholder="请输入会员协议内容"
            />
            <button className="btn-primary" onClick={saveAgreement} disabled={savingAgreement}>
              {savingAgreement ? '保存中…' : '保存协议'}
            </button>
          </div>
        ) : (
          <p className="max-h-12 overflow-hidden whitespace-pre-wrap text-xs leading-6 text-slate-400">
            {agreement || '暂未设置协议'}
          </p>
        )}
      </div>
    </div>
  )
}
