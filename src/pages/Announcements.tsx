import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import type { Announcement } from '../lib/types'

export default function Announcements() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [list, setList] = useState<Announcement[]>([])
  const [detail, setDetail] = useState<Announcement | null>(null)

  useEffect(() => {
    if (id) {
      api.announcement(Number(id)).then(setDetail).catch(err => toast.error((err as Error).message))
    } else {
      api.announcements().then(setList).catch(err => toast.error((err as Error).message))
    }
  }, [id])

  if (id) {
    if (!detail) return <Layout title="公告详情"><p className="py-10 text-center text-sm text-slate-400">加载中…</p></Layout>
    return (
      <Layout title="公告详情">
        <div className="card">
          <h2 className="text-lg font-bold text-slate-900">{detail.title}</h2>
          <p className="mt-1 text-xs text-slate-400">{new Date(detail.created_at).toLocaleString('zh-CN')}</p>
          <div className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{detail.content}</div>
          <button type="button" onClick={() => navigate('/announcements')} className="mt-6 w-full rounded-xl border border-slate-200 py-2.5 text-sm text-slate-600">返回公告列表</button>
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="公告">
      <div className="space-y-3">
        {list.length ? list.map(a => (
          <button key={a.id} type="button" onClick={() => navigate(`/announcements/${a.id}`)} className="card flex w-full items-center justify-between gap-3 text-left">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">{a.title}</p>
              <p className="mt-1 text-xs text-slate-400">{new Date(a.created_at).toLocaleString('zh-CN')}</p>
            </div>
            <span className="shrink-0 text-xs text-brand-600">查看 ›</span>
          </button>
        )) : (
          <div className="card py-12 text-center text-sm text-slate-400">暂无公告</div>
        )}
      </div>
    </Layout>
  )
}
