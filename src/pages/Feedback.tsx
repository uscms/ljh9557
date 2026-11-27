import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import type { Feedback } from '../lib/types'

export default function Feedback() {
  const toast = useToast()
  const [content, setContent] = useState('')
  const [list, setList] = useState<Feedback[]>([])
  const [busy, setBusy] = useState(false)

  const load = () => {
    api.feedbacks(1).then(res => setList(res.feedbacks)).catch(err => toast.error((err as Error).message))
  }
  useEffect(() => { load() }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await api.submitFeedback(content)
      toast.success(res.message)
      setContent('')
      load()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Layout title="留言反馈">
      <div className="space-y-4">
        <form onSubmit={submit} className="card space-y-4">
          <div>
            <p className="font-semibold text-slate-700">给后台留言</p>
            <p className="mt-1 text-xs text-slate-400">请描述遇到的问题或提出的建议，管理员会在后台回复。</p>
          </div>
          <textarea
            className="field min-h-32"
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="请输入留言内容（至少 5 个字）"
          />
          <button className="btn-primary" disabled={busy}>提交留言</button>
        </form>

        <div className="card">
          <p className="mb-3 font-semibold text-slate-700">我的留言</p>
          {list.length ? (
            <div className="space-y-3">
              {list.map(f => (
                <div key={f.id} className="rounded-xl border border-slate-100 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-400">{new Date(f.created_at).toLocaleString('zh-CN')}</span>
                    <span className={`shrink-0 rounded-lg px-2 py-0.5 text-xs ${f.status ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                      {f.status ? '已回复' : '待处理'}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">{f.content}</p>
                  {f.reply && (
                    <div className="mt-3 rounded-lg bg-slate-50 p-3">
                      <p className="text-xs font-medium text-brand-600">管理员回复</p>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-600">{f.reply}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-400">暂无留言</p>
          )}
        </div>
      </div>
    </Layout>
  )
}
