import { useSearchParams } from 'react-router-dom'
import { Layout } from '../components/Layout'
import UsersPanel from './admin/UsersPanel'
import RechargesPanel from './admin/RechargesPanel'
import TransfersPanel from './admin/TransfersPanel'
import SettingsPanel from './admin/SettingsPanel'

const tabs = [
  { key: 'users', label: '会员管理' },
  { key: 'recharge', label: '汇款管理' },
  { key: 'transfer', label: '转账记录' },
  { key: 'settings', label: '系统设置' },
] as const

type TabKey = typeof tabs[number]['key']

export default function Admin() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('tab')
  const tab: TabKey = tabs.some(t => t.key === raw) ? raw as TabKey : 'users'
  const setTab = (key: TabKey) => setParams({ tab: key })

  const tabButton = (t: typeof tabs[number], mobile = false) => (
    <button
      key={t.key}
      type="button"
      onClick={() => setTab(t.key)}
      className={
        mobile
          ? `shrink-0 rounded-lg px-4 py-2 text-sm ${tab === t.key ? 'bg-brand-600 text-white' : 'text-slate-500'}`
          : `w-full rounded-lg px-3 py-2.5 text-left text-sm ${tab === t.key ? 'bg-brand-600 font-medium text-white' : 'text-slate-600 hover:bg-slate-50'}`
      }
    >
      {t.label}
    </button>
  )

  return (
    <Layout title="管理后台" wide>
      <div className="flex gap-4">
        <aside className="hidden w-44 shrink-0 md:block">
          <div className="card sticky top-20 space-y-1 p-2">
            <p className="px-3 py-2 text-xs text-slate-400">管理菜单</p>
            {tabs.map(t => tabButton(t))}
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <div className="card mb-4 flex gap-2 overflow-x-auto p-2 md:hidden">
            {tabs.map(t => tabButton(t, true))}
          </div>
          {tab === 'users' && <UsersPanel />}
          {tab === 'recharge' && <RechargesPanel />}
          {tab === 'transfer' && <TransfersPanel />}
          {tab === 'settings' && <SettingsPanel />}
        </div>
      </div>
    </Layout>
  )
}
