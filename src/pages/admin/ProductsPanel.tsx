import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useToast } from '../../context/ToastContext'
import { readImage } from '../../lib/image'
import type { Product } from '../../lib/types'

export default function ProductsPanel() {
  const toast = useToast()
  const [list, setList] = useState<Product[]>([])
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState({ name: '', description: '', imageUrl: '', price: '', stock: '0', status: 1 })

  const load = () => {
    api.adminProducts().then(setList).catch(err => toast.error((err as Error).message))
  }
  useEffect(() => { load() }, [])

  const edit = (p: Product) => {
    setEditing(p)
    setForm({ name: p.name, description: p.description || '', imageUrl: p.image_url || '', price: String(p.price), stock: String(p.stock), status: p.status ?? 1 })
  }
  const reset = () => { setEditing(null); setForm({ name: '', description: '', imageUrl: '', price: '', stock: '0', status: 1 }) }

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await readImage(file)
      setForm(f => ({ ...f, imageUrl: dataUrl }))
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      e.target.value = ''
    }
  }

  const save = async () => {
    const price = Number(form.price), stock = Number(form.stock)
    if (!form.name.trim()) { toast.error('请填写商品名称'); return }
    if (!Number.isFinite(price) || price < 0) { toast.error('价格不正确'); return }
    if (!Number.isInteger(stock) || stock < 0) { toast.error('库存不正确'); return }
    try {
      const res = await api.adminSaveProduct(editing?.id || null, {
        name: form.name, description: form.description, imageUrl: form.imageUrl,
        price, stock, status: form.status,
      })
      toast.success(res.message)
      reset(); load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const remove = async (id: number) => {
    try {
      const res = await api.adminDeleteProduct(id)
      toast.success(res.message); load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <div className="space-y-4">
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <p className="font-semibold text-slate-700">{editing ? '编辑商品' : '新增商品'}</p>
          {editing && <button type="button" onClick={reset} className="text-xs text-brand-600">取消编辑</button>}
        </div>
        <div>
          <label className="label">商品名称</label>
          <input className="field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <label className="label">商品描述</label>
          <textarea className="field min-h-20" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        </div>
        <div>
          <label className="label">商品图片</label>
          <input type="file" accept="image/*" className="hidden" id="product-image" onChange={onFile} />
          <label htmlFor="product-image" className="inline-block cursor-pointer rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-sm text-brand-700">上传图片</label>
          {form.imageUrl && <img src={form.imageUrl} alt="商品预览" className="mt-3 h-32 w-32 rounded-lg object-cover" />}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">价格</label>
            <input className="field" inputMode="decimal" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
          </div>
          <div>
            <label className="label">库存</label>
            <input className="field" inputMode="numeric" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label">状态</label>
          <select className="field" value={form.status} onChange={e => setForm({ ...form, status: Number(e.target.value) })}>
            <option value={1}>上架</option>
            <option value={0}>下架</option>
          </select>
        </div>
        <button type="button" onClick={save} className="btn-primary">{editing ? '保存修改' : '新增商品'}</button>
      </div>

      <div className="card">
        <p className="mb-3 font-semibold text-slate-700">商品列表</p>
        {list.length ? (
          <div className="space-y-2">
            {list.map(p => (
              <div key={p.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
                {p.image_url ? (
                  <img src={p.image_url} alt={p.name} className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                ) : (
                  <div className="h-14 w-14 shrink-0 rounded-lg bg-slate-100" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-700">{p.name}</p>
                  <p className="mt-0.5 text-xs text-slate-400">¥{Number(p.price).toFixed(2)} · 库存 {p.stock} · {p.status === 1 ? '上架' : '下架'}</p>
                </div>
                <button type="button" onClick={() => edit(p)} className="shrink-0 text-xs text-brand-600">编辑</button>
                <button type="button" onClick={() => remove(p.id)} className="shrink-0 text-xs text-rose-600">删除</button>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-slate-400">暂无商品</p>
        )}
      </div>
    </div>
  )
}
