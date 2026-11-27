import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import Recharge from './pages/Recharge'
import Transfer from './pages/Transfer'
import AssetLogs from './pages/AssetLogs'
import Admin from './pages/Admin'

export default function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-slate-400">加载中…</div>
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route path="/profile" element={<Profile />} />
      <Route path="/recharge" element={<Recharge />} />
      <Route path="/transfer" element={<Transfer />} />
      <Route path="/asset-logs" element={<AssetLogs />} />
      <Route path="/admin" element={user.role === 'admin' ? <Admin /> : <Navigate to="/profile" replace />} />
      <Route path="*" element={<Navigate to={user.role === 'admin' ? '/admin' : '/profile'} replace />} />
    </Routes>
  )
}
