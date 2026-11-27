import { NavLink, useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'

export function Layout({ children, title, wide = false }: { children: ReactNode; title: string; wide?: boolean }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const onLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className={`mx-auto min-h-screen w-full bg-slate-100 pb-20 ${wide ? 'max-w-5xl' : 'max-w-md'}`}>
      <header className="sticky top-0 z-10 flex items-center justify-between bg-brand-600 px-4 py-3 text-white">
        <div>
          <h1 className="text-lg font-bold">{title}</h1>
          {user && <p className="text-xs text-brand-100">{user.user_no} · {user.phone}</p>}
        </div>
        {user && (
          <button onClick={onLogout} className="rounded-lg bg-white/15 px-3 py-1.5 text-sm">退出</button>
        )}
      </header>
      <main className="p-4">{children}</main>
      {user && (
        <nav className={`fixed bottom-0 left-1/2 z-10 flex w-full -translate-x-1/2 border-t border-slate-200 bg-white ${wide ? 'max-w-5xl' : 'max-w-md'}`}>
          <NavLink to="/profile" className={({ isActive }) => `flex-1 py-3 text-center text-sm ${isActive ? 'font-bold text-brand-600' : 'text-slate-500'}`}>
            我的
          </NavLink>
          {user.role === 'admin' && (
            <NavLink to="/admin" className={({ isActive }) => `flex-1 py-3 text-center text-sm ${isActive ? 'font-bold text-brand-600' : 'text-slate-500'}`}>
              管理
            </NavLink>
          )}
        </nav>
      )}
    </div>
  )
}
