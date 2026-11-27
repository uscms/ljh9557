import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import type { ShopApplication } from '../lib/types'

const statusText = ['待审核', '已通过', '已驳回']

export default function ShopApply() {
  const { user } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ realName: '', phone: '', shopName: '', category: '', reason: '' })
  const [list, setList] = useState<ShopApplication[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!user) return
    setForm(f => ({ ...f, realName: user.real_name || '', phone: user.phone }))
  }, [user])

  const load = () => {
    api.shopApplications(1).then(res => setList(res.applications)).catch(err => toast.error((err as Error).message))
  }
  useEffect(() => { load() }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await api.submitShopApplication(form)
      toast.success(res.message)
      setForm(f => ({ ...f, shopName: '', category: '', reason: '' }))
      load()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (!user) return null

  return (
    <Layout title="店铺申请">
      <div className="space-y-4">
        <form onSubmit={submit} className="card space-y-4">
          <p className="font-semibold text-slate-700">提交申请</p>
          <div>
            <label className="label">姓名</label>
            <input className="field" value={form.realName} onChange={e => setForm({ ...form, realName: e.target.value })} />
          </div>
          <div>
            <label className="label">联系电话</label>
            <input className="field" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="label">店铺名称</label>
            <input className="field" value={form.shopName} onChange={e => setForm({ ...form, shopName: e.target.value })} placeholder="请输入店铺名称" />
          </div>
          <div>
            <label className="label">经营类目</label>
            <input className="field" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="选填" />
          </div>
          <div>
            <label className="label">申请说明</label>
            <textarea className="field min-h-24" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="选填" />
          </div>
          <button className="btn-primary" disabled={busy}>提交申请</button>
        </form>

        <div className="card">
          <p className="mb-3 font-semibold text-slate-700">我的申请</p>
          {list.length ? (
            <div className="space-y-3">
              {list.map(a => (
                <div key={a.id} className="rounded-xl border border-slate-100 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-slate-700">{a.shop_name}</p>
                    <span className="shrink-0 rounded-lg bg-brand-50 px-2 py-0.5 text-xs text-brand-600">{statusText[a.status] || '未知'}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{new Date(a.created_at).toLocaleString('zh-CN')}</p>
                  {a.remark && <p className="mt-2 text-xs text-slate-500">审核备注：{a.remark}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-400">暂无申请记录</p>
          )}
        </div>
      </div>
    </Layout>
  )
}
