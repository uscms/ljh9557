import { NavLink, useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'

const tabs = [
  { to: '/home', label: '首页', path: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
  { to: '/shop', label: '商城', path: 'M4 8h16l-1.2 12H5.2zM9 9V6a3 3 0 0 1 6 0v3' },
  { to: '/cart', label: '购物车', path: 'M3 4h2l2.5 10h9.8l2.2-7H7M10 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2m7 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2' },
  { to: '/me', label: '我的', path: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-8 8a8 8 0 0 1 16 0' },
] as const

export function Layout({ children, title, wide = false, hideNav = false }: { children: ReactNode; title: string; wide?: boolean; hideNav?: boolean }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const onLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className={`mx-auto min-h-screen w-full bg-slate-100 pb-24 ${wide ? 'max-w-5xl' : 'max-w-md'}`}>
      <header className="sticky top-0 z-20 flex items-center justify-between bg-brand-600 px-4 py-3 text-white">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold">{title}</h1>
          {user && <p className="truncate text-xs text-brand-100">{user.user_no} · {user.phone}</p>}
        </div>
        {user && (
          <div className="flex shrink-0 gap-2 pl-3">
            {user.role === 'admin' && (
              <button onClick={() => navigate('/admin')} className="rounded-lg bg-white/15 px-3 py-1.5 text-sm">管理</button>
            )}
            <button onClick={onLogout} className="rounded-lg bg-white/15 px-3 py-1.5 text-sm">退出</button>
          </div>
        )}
      </header>
      <main className="p-4">{children}</main>
      {user && !hideNav && (
        <nav className={`fixed bottom-0 left-1/2 z-20 flex w-full -translate-x-1/2 border-t border-slate-200 bg-white ${wide ? 'max-w-5xl' : 'max-w-md'}`}>
          {tabs.map(t => (
            <NavLink
              key={t.to}
              to={t.to}
              className={({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${isActive ? 'font-semibold text-brand-600' : 'text-slate-500'}`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={t.path} />
              </svg>
              {t.label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}
