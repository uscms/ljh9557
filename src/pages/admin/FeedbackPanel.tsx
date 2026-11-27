import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useToast } from '../../context/ToastContext'
import type { Feedback } from '../../lib/types'

export default function FeedbackPanel() {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [list, setList] = useState<Feedback[]>([])
  const [replyTo, setReplyTo] = useState<Feedback | null>(null)
  const [reply, setReply] = useState('')

  const load = () => {
    api.adminFeedbacks(q, status, page)
      .then(res => { setList(res.feedbacks); setTotal(res.total) })
      .catch(err => toast.error((err as Error).message))
  }
  useEffect(() => { load() }, [q, status, page])

  const submitReply = async () => {
    if (!replyTo) return
    try {
      const res = await api.adminReplyFeedback(replyTo.id, reply)
      toast.success(res.message)
      setReplyTo(null); setReply(''); load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex flex-wrap gap-2">
          <input className="field flex-1" value={q} onChange={e => { setQ(e.target.value); setPage(1) }} placeholder="搜索会员编号 / 手机号" />
          <select className="field w-28" value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
            <option value="">全部状态</option>
            <option value="0">待处理</option>
            <option value="1">已回复</option>
          </select>
        </div>
      </div>

      {list.length ? list.map(f => (
        <div key={f.id} className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-400">{f.user_no} · {f.phone} · {new Date(f.created_at).toLocaleString('zh-CN')}</p>
            <span className={`rounded-lg px-2 py-0.5 text-xs ${f.status ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
              {f.status ? '已回复' : '待处理'}
            </span>
          </div>
          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{f.content}</p>
          {f.reply && (
            <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
              <p className="text-xs font-medium text-brand-600">我的回复</p>
              <p className="mt-1 whitespace-pre-wrap break-words">{f.reply}</p>
            </div>
          )}
          <button type="button" onClick={() => { setReplyTo(f); setReply(f.reply || '') }} className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700">
            {f.reply ? '修改回复' : '回复留言'}
          </button>
          {replyTo?.id === f.id && (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <textarea className="field min-h-24" value={reply} onChange={e => setReply(e.target.value)} placeholder="请输入回复内容" />
              <div className="flex gap-2">
                <button type="button" onClick={submitReply} className="rounded-lg bg-brand-600 px-4 py-2 text-sm text-white">保存回复</button>
                <button type="button" onClick={() => setReplyTo(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600">取消</button>
              </div>
            </div>
          )}
        </div>
      )) : (
        <div className="card py-12 text-center text-sm text-slate-400">暂无留言</div>
      )}

      {total > 20 && (
        <div className="flex items-center justify-center gap-4 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">上一页</button>
          <span className="text-slate-500">{page} / {Math.ceil(total / 20)}</span>
          <button type="button" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 disabled:opacity-40">下一页</button>
        </div>
      )}
    </div>
  )
}
