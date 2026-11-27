import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import type { SystemMessage } from '../lib/types'

export default function Messages() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [list, setList] = useState<SystemMessage[]>([])
  const [detail, setDetail] = useState<SystemMessage | null>(null)
  const [unread, setUnread] = useState(0)

  const load = () => {
    api.messages(1).then(res => { setList(res.messages); setUnread(res.unread) }).catch(err => toast.error((err as Error).message))
  }

  useEffect(() => {
    if (id) {
      api.message(Number(id)).then(msg => { setDetail(msg); load() }).catch(err => toast.error((err as Error).message))
    } else {
      load()
    }
  }, [id])

  if (id) {
    if (!detail) return <Layout title="系统消息"><p className="py-10 text-center text-sm text-slate-400">加载中…</p></Layout>
    return (
      <Layout title="系统消息">
        <div className="card">
          <h2 className="text-lg font-bold text-slate-900">{detail.title}</h2>
          <p className="mt-1 text-xs text-slate-400">{new Date(detail.created_at).toLocaleString('zh-CN')}</p>
          <div className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{detail.content}</div>
          <button type="button" onClick={() => navigate('/messages')} className="mt-6 w-full rounded-xl border border-slate-200 py-2.5 text-sm text-slate-600">返回消息列表</button>
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="系统消息">
      <div className="space-y-3">
        <div className="card py-3 text-sm text-slate-600">未读消息 <span className="font-bold text-rose-600">{unread}</span> 条</div>
        {list.length ? list.map(m => (
          <button key={m.id} type="button" onClick={() => navigate(`/messages/${m.id}`)} className="card flex w-full items-center justify-between gap-3 text-left">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">
                {m.is_read ? '' : <span className="mr-1 inline-block h-2 w-2 rounded-full bg-rose-500 align-middle" />}
                {m.title}
              </p>
              <p className="mt-1 text-xs text-slate-400">{new Date(m.created_at).toLocaleString('zh-CN')}</p>
            </div>
            <span className="shrink-0 text-xs text-brand-600">查看 ›</span>
          </button>
        )) : (
          <div className="card py-12 text-center text-sm text-slate-400">暂无系统消息</div>
        )}
      </div>
    </Layout>
  )
}
