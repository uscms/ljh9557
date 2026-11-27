import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { Layout } from '../components/Layout'
import { useToast } from '../context/ToastContext'
import type { User } from '../lib/types'

export default function Admin() {
  const [users, setUsers] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<User | null>(null)
  const [form, setForm] = useState<Record<string, string>>({})
  const [resetTarget, setResetTarget] = useState<User | null>(null)
  const [resetPwd, setResetPwd] = useState('')
  const [agreement, setAgreement] = useState('')
  const [agreementDraft, setAgreementDraft] = useState('')
  const [editingAgreement, setEditingAgreement] = useState(false)
  const [savingAgreement, setSavingAgreement] = useState(false)
  const toast = useToast()

  const load = useCallback(async () => {
    try {
      const res = await api.adminUsers(q, page)
      setUsers(res.users as User[])
      setTotal(res.total)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }, [q, page, toast])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    api.agreement()
      .then(r => { setAgreement(r.content); setAgreementDraft(r.content) })
      .catch(err => toast.error((err as Error).message))
  }, [toast])

  const openEdit = (u: User) => {
    setEditing(u)
    setForm({
      phone: u.phone, province: u.province || '', city: u.city || '', county: u.county || '',
      bankName: u.bank_name || '', realName: u.real_name || '', bankAccount: u.bank_account || '',
      qrCodeUrl: u.qr_code_url || '', wallet: u.wallet, sharedQuota: u.shared_quota,
      points: u.points, voucher: u.voucher, status: String(u.status),
    })
  }

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    try {
      await api.adminUpdate(editing.id, {
        phone: form.phone, province: form.province, city: form.city, county: form.county,
        bankName: form.bankName, realName: form.realName, bankAccount: form.bankAccount,
        qrCodeUrl: form.qrCodeUrl,
        wallet: Number(form.wallet), sharedQuota: Number(form.sharedQuota),
        points: Number(form.points), voucher: Number(form.voucher), status: Number(form.status),
      })
      toast.success('已保存')
      setEditing(null)
      await load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const doReset = async (e: FormEvent) => {
    e.preventDefault()
    if (!resetTarget) return
    try {
      await api.adminResetPassword(resetTarget.id, { password: resetPwd, kind: 'primary' })
      setResetTarget(null); setResetPwd('')
      toast.success('密码已重置')
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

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

  return (
    <Layout title="用户管理" wide>
      <div className="space-y-4">
        <div className="card">
          <input
            className="field md:max-w-md"
            value={q}
            onChange={e => { setQ(e.target.value); setPage(1) }}
            placeholder="搜索手机号 / 会员编号 / 姓名"
          />
          <p className="mt-2 text-xs text-slate-400">共 {total} 位用户</p>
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

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {users.map(u => (
            <div key={u.id} className="card space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">{u.real_name || u.phone}</p>
                  <p className="text-xs text-slate-400">{u.user_no} · {u.phone}{u.status === 0 ? ' · 已禁用' : ''}</p>
                </div>
                <button onClick={() => openEdit(u)} className="rounded-lg bg-brand-50 px-3 py-1.5 text-sm text-brand-600">编辑</button>
              </div>
              <div className="grid grid-cols-4 gap-1 text-center text-xs">
                <div className="rounded-lg bg-slate-50 p-2"><p className="text-slate-400">钱包</p><p className="font-semibold">{Number(u.wallet).toFixed(0)}</p></div>
                <div className="rounded-lg bg-slate-50 p-2"><p className="text-slate-400">共享额度</p><p className="font-semibold">{Number(u.shared_quota).toFixed(0)}</p></div>
                <div className="rounded-lg bg-slate-50 p-2"><p className="text-slate-400">积分</p><p className="font-semibold">{Number(u.points).toFixed(0)}</p></div>
                <div className="rounded-lg bg-slate-50 p-2"><p className="text-slate-400">抵用券</p><p className="font-semibold">{Number(u.voucher).toFixed(0)}</p></div>
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={() => { setResetTarget(u); setResetPwd('') }} className="flex-1 rounded-lg border border-slate-200 py-2 text-sm text-slate-600">重置一级密码</button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between py-2 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">上一页</button>
          <span className="text-slate-500">第 {page} 页</span>
          <button disabled={page * 20 >= total} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">下一页</button>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/40" onClick={() => setEditing(null)}>
          <form onSubmit={saveEdit} onClick={e => e.stopPropagation()} className="max-h-[90vh] w-full max-w-2xl space-y-3 overflow-y-auto rounded-t-2xl bg-white p-5">
            <p className="text-lg font-bold">编辑用户 · {editing.user_no}</p>
            <div className="grid gap-3 md:grid-cols-2">
              {([
                ['phone', '手机号'], ['province', '省'], ['city', '市'], ['county', '县/区'],
                ['realName', '姓名'], ['bankName', '开户行'], ['bankAccount', '账号'], ['qrCodeUrl', '收款码地址'],
                ['wallet', '钱包'], ['sharedQuota', '共享额度'], ['points', '积分'], ['voucher', '抵用券'],
              ] as [string, string][]).map(([key, label]) => (
                <div key={key}>
                  <label className="label">{label}</label>
                  <input className="field" value={form[key] || ''} onChange={e => setForm({ ...form, [key]: e.target.value })} />
                </div>
              ))}
            </div>
            <div>
              <label className="label">状态</label>
              <select className="field" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                <option value="1">正常</option>
                <option value="0">禁用</option>
              </select>
            </div>
            <button className="btn-primary">保存</button>
            <button type="button" onClick={() => setEditing(null)} className="w-full py-2 text-sm text-slate-500">取消</button>
          </form>
        </div>
      )}

      {resetTarget && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40" onClick={() => setResetTarget(null)}>
          <form onSubmit={doReset} onClick={e => e.stopPropagation()} className="w-[85%] max-w-sm space-y-4 rounded-2xl bg-white p-5">
            <p className="font-bold">重置 {resetTarget.phone} 的一级密码</p>
            <input className="field" type="password" value={resetPwd} onChange={e => setResetPwd(e.target.value)} placeholder="新密码（至少 6 位）" />
            <button className="btn-primary">确认重置</button>
            <button type="button" onClick={() => setResetTarget(null)} className="w-full py-2 text-sm text-slate-500">取消</button>
          </form>
        </div>
      )}
    </Layout>
  )
}
