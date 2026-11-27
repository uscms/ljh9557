import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Layout } from '../components/Layout'
import { copyText } from '../lib/clipboard'

export default function Promotion() {
  const { user } = useAuth()
  const toast = useToast()
  if (!user) return null

  const link = `${window.location.origin}/register?invite=${encodeURIComponent(user.user_no)}`

  const copy = async (text: string, label: string) => {
    const ok = await copyText(text)
    toast[ok ? 'success' : 'error'](ok ? `${label}已复制` : '复制失败，请长按手动复制')
  }

  return (
    <Layout title="推广链接">
      <div className="space-y-4">
        <div className="rounded-2xl bg-gradient-to-br from-violet-500 to-violet-400 p-5 text-white shadow-sm">
          <p className="text-sm text-violet-100">邀请人编号</p>
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-2xl font-bold tracking-wide">{user.user_no}</p>
            <button type="button" onClick={() => copy(user.user_no, '邀请人编号')} className="rounded-lg bg-white/20 px-3 py-1.5 text-xs">复制</button>
          </div>
          <p className="mt-4 text-xs text-violet-100">新会员注册时填写此编号，即建立邀请关系。</p>
        </div>

        <div className="card">
          <p className="font-semibold text-slate-700">推广注册链接</p>
          <p className="mt-2 break-all rounded-xl bg-slate-50 p-3 text-xs text-slate-600">{link}</p>
          <button type="button" onClick={() => copy(link, '推广链接')} className="btn-primary mt-4">复制推广链接</button>
        </div>

        <div className="card text-xs leading-6 text-slate-500">
          <p>分享此链接给好友，好友注册时会自动填入你的邀请人编号。</p>
        </div>
      </div>
    </Layout>
  )
}
