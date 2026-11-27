import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useToast } from '../../context/ToastContext'
import type { Announcement } from '../../lib/types'

export default function NoticePanel({ kind }: { kind: 'announcement' | 'message' }) {
  const toast = useToast()
  const [list, setList] = useState<Announcement[]>([])
  const [editing, setEditing] = useState<Announcement | null>(null)
  const [form, setForm] = useState({ title: '', content: '', status: 1 })

  const load = () => {
    const req = kind === 'announcement' ? api.adminAnnouncements() : api.adminMessages().then(r => r.messages)
    req.then(setList).catch(err => toast.error((err as Error).message))
  }
  useEffect(() => { load() }, [kind])

  const edit = (item: Announcement) => {
    setEditing(item)
    setForm({ title: item.title, content: item.content || '', status: item.status ?? 1 })
  }
  const reset = () => { setEditing(null); setForm({ title: '', content: '', status: 1 }) }

  const save = async () => {
    try {
      const res = kind === 'announcement'
        ? await api.adminSaveAnnouncement(editing?.id || null, form)
        : await api.adminSaveMessage(editing?.id || null, form)
      toast.success(res.message)
      reset()
      load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const remove = async (id: number) => {
    try {
      const res = kind === 'announcement' ? await api.adminDeleteAnnouncement(id) : await api.adminDeleteMessage(id)
      toast.success(res.message)
      load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <div className="space-y-4">
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <p className="font-semibold text-slate-700">{editing ? '编辑' : '发布'}{kind === 'announcement' ? '公告' : '系统消息'}</p>
          {editing && <button type="button" onClick={reset} className="text-xs text-brand-600">取消编辑</button>}
        </div>
        <div>
          <label className="label">标题</label>
          <input className="field" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
        </div>
        <div>
          <label className="label">内容</label>
          <textarea className="field min-h-40" value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} />
        </div>
        <div>
          <label className="label">状态</label>
          <div className="flex gap-4">
            {[['1', '发布'], ['0', '下架']].map(([v, label]) => (
              <label key={v} className="flex items-center gap-2 text-sm text-slate-600">
                <input type="radio" checked={form.status === Number(v)} onChange={() => setForm({ ...form, status: Number(v) })} />
                {label}
              </label>
            ))}
          </div>
        </div>
        <button type="button" onClick={save} className="btn-primary">{editing ? '保存修改' : '确认发布'}</button>
      </div>

      <div className="card">
        <p className="mb-3 font-semibold text-slate-700">已有{kind === 'announcement' ? '公告' : '消息'}</p>
        {list.length ? (
          <div className="space-y-2">
            {list.map(item => (
              <div key={item.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-700">{item.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {item.status === 1 ? '已发布' : '已下架'} · {new Date(item.created_at).toLocaleString('zh-CN')}
                  </p>
                </div>
                <button type="button" onClick={() => edit(item)} className="shrink-0 text-xs text-brand-600">编辑</button>
                <button type="button" onClick={() => remove(item.id)} className="shrink-0 text-xs text-rose-600">删除</button>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-slate-400">暂无内容</p>
        )}
      </div>
    </div>
  )
}
